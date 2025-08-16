import type { Express } from "express";
import { createServer, type Server } from "http";
import express from "express";
import path from "path";
import { authenticateRequest, type AuthRequest } from "./auth.js";
import { OpenAIService } from "./services/openaiService.js";
import { TokenCostService } from "./services/tokenCostService.js";
import { ModelsService } from "./modelsService.js";
import { TTSService, type TTSRequest } from "./ttsService.js";
import { queries, generateId, getCurrentTimestamp, getMonthRange } from "./database.js";
import { calculateTokenCost, formatCost } from "./pricing.js";
import { z } from "zod";

const chatRequestSchema = z.object({
  conversationId: z.string().optional(),
  messages: z.array(z.object({
    role: z.enum(["user", "assistant", "system"]),
    content: z.string().max(32000), // Reasonable limit
  })),
  model: z.string().default("gpt-4o-mini"),
  temperature: z.number().min(0).max(2).default(0.7),
  systemPrompt: z.string().optional(),
  stream: z.boolean().default(true),
});

const conversationSchema = z.object({
  title: z.string().max(255),
  systemPrompt: z.string().max(8000).optional(),
  model: z.string().default("gpt-4o-mini"),
  temperature: z.number().min(0).max(2).default(0.7),
});

const ttsRequestSchema = z.object({
  text: z.string().min(1).max(4096),
  voice: z.enum(['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer']).optional(),
  model: z.enum(['tts-1', 'tts-1-hd']).optional(),
});

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Serve TTS files
  app.use('/tts', express.static(path.join(process.cwd(), 'public', 'tts')));
  
  // Middleware to check API key
  const checkApiKey = (req: any, res: any, next: any) => {
    if (!process.env.OPENAI_API_KEY) {
      console.error('OpenAI API key not configured');
      return res.status(401).json({ error: "OpenAI API key not configured" });
    }
    next();
  };

  // Chat streaming endpoint (requires authentication)
  app.post('/api/chat', authenticateRequest, checkApiKey, async (req: AuthRequest, res) => {
    try {
      const body = chatRequestSchema.parse(req.body);
      const { conversationId, messages, model, temperature, systemPrompt, stream } = body;
      const userId = req.user!.id;

      // Prepare messages for OpenAI
      const openaiMessages: Array<{ role: "user" | "assistant" | "system"; content: string }> = [];
      
      if (systemPrompt) {
        openaiMessages.push({ role: "system", content: systemPrompt });
      }
      
      openaiMessages.push(...messages);

      if (stream) {
        // Set SSE headers
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
        res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering
        
        // Send initial connection confirmation
        res.write(': connected\n\n');

        // Handle client disconnect
        const abortController = new AbortController();
        let heartbeatInterval: NodeJS.Timeout;
        
        // Set up heartbeat every 15 seconds
        heartbeatInterval = setInterval(() => {
          if (!res.destroyed) {
            res.write(': heartbeat\n\n');
          }
        }, 15000);
        
        req.on('close', () => {
          clearInterval(heartbeatInterval);
          abortController.abort();
        });
        
        req.on('aborted', () => {
          clearInterval(heartbeatInterval);
          abortController.abort();
        });

        try {
          const streamResponse = await OpenAIService.streamChat({
            messages: openaiMessages,
            model,
            temperature,
            abortController,
          });

          let fullContent = '';
          let completionTokens = 0;

          for await (const chunk of streamResponse.stream) {
            if (chunk.type === 'token') {
              fullContent += chunk.content;
              res.write(`event: token\ndata: ${JSON.stringify({ delta: chunk.content })}\n\n`);
            } else if (chunk.type === 'done') {
              // Estimate completion tokens if not provided
              if (!chunk.usage?.completion_tokens) {
                completionTokens = TokenCostService.estimateTokens(fullContent);
              } else {
                completionTokens = chunk.usage.completion_tokens;
              }

              const promptTokens = chunk.usage?.prompt_tokens || TokenCostService.estimateMessageTokens(openaiMessages);
              const totalTokens = promptTokens + completionTokens;

              // Calculate costs
              const promptCost = TokenCostService.calculateCostInMicroDollars(promptTokens, model, false);
              const completionCost = TokenCostService.calculateCostInMicroDollars(completionTokens, model, true);

              // Save messages and usage to database
              let finalConversationId = conversationId;
              
              if (!finalConversationId && fullContent.trim()) {
                // Create new conversation
                const conversationTitle = messages[messages.length - 1].content.slice(0, 50);
                finalConversationId = generateId();
                const now = getCurrentTimestamp();
                
                queries.createConversation.run(
                  finalConversationId, userId, conversationTitle, systemPrompt || 'You are a helpful assistant.',
                  model, Math.round(temperature * 10), now, now
                );
              }
              
              if (finalConversationId && fullContent.trim()) {
                const now = getCurrentTimestamp();
                
                // Save user message
                queries.createMessage.run(
                  generateId(), finalConversationId, 'user',
                  messages[messages.length - 1].content, promptTokens,
                  promptCost / 1_000_000, now
                );
                
                // Save assistant message
                queries.createMessage.run(
                  generateId(), finalConversationId, 'assistant',
                  fullContent, completionTokens,
                  completionCost / 1_000_000, now
                );
                
                // Record usage
                queries.createUsageEntry.run(
                  generateId(), userId, model, promptTokens,
                  completionTokens, totalTokens,
                  (promptCost + completionCost) / 1_000_000, now
                );
                
                // Update conversation timestamp
                queries.updateConversation.run(
                  null, null, null, null, now, finalConversationId, userId
                );
              }
              
              res.write(`event: done\ndata: ${JSON.stringify({
                usage: {
                  prompt_tokens: promptTokens,
                  completion_tokens: completionTokens,
                  total_tokens: totalTokens,
                  prompt_cost: promptCost,
                  completion_cost: completionCost,
                  total_cost: promptCost + completionCost,
                },
                conversationId: finalConversationId
              })}\n\n`);

              clearInterval(heartbeatInterval);
              res.end();
              return;
            } else if (chunk.type === 'aborted') {
              clearInterval(heartbeatInterval);
              res.write(`event: aborted\\ndata: {}\\n\\n`);
              res.end();
              return;
            }
          }
        } catch (error: any) {
          clearInterval(heartbeatInterval);
          
          if (error.name === 'AbortError' || error.constructor.name === 'APIUserAbortError') {
            console.info('Stream aborted by client');
            res.write(`event: aborted\ndata: {}\n\n`);
            res.end();
          } else {
            console.error('Streaming error:', error);
            res.write(`event: error\ndata: ${JSON.stringify({ error: error.message })}\n\n`);
            res.end();
          }
        }
      } else {
        // Non-streaming response (fallback)
        res.status(400).json({ error: "Non-streaming responses not implemented" });
      }
    } catch (error: any) {
      console.error('Chat API error:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid request data", details: error.errors });
      }
      res.status(500).json({ error: error.message });
    }
  });

  // Get all conversations for user
  app.get('/api/conversations', authenticateRequest, async (req: AuthRequest, res) => {
    try {
      const conversations = queries.getConversationsByUserId.all(req.user!.id);
      res.json(conversations);
    } catch (error: any) {
      console.error('Get conversations error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Create new conversation
  app.post('/api/conversations', authenticateRequest, async (req: AuthRequest, res) => {
    try {
      const data = conversationSchema.parse(req.body);
      const conversationId = generateId();
      const now = getCurrentTimestamp();
      
      queries.createConversation.run(
        conversationId, req.user!.id, data.title,
        data.systemPrompt || 'You are a helpful assistant.',
        data.model, Math.round(data.temperature * 10), now, now
      );
      
      const conversation = queries.getConversationById.get(conversationId, req.user!.id);
      res.status(201).json(conversation);
    } catch (error: any) {
      console.error('Create conversation error:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid request data", details: error.errors });
      }
      res.status(500).json({ error: error.message });
    }
  });

  // Get conversation with messages
  app.get('/api/conversations/:id', authenticateRequest, async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;
      const conversation = queries.getConversationById.get(id, req.user!.id);
      
      if (!conversation) {
        return res.status(404).json({ error: "Conversation not found" });
      }

      const messages = queries.getMessagesByConversationId.all(id);
      res.json({ ...conversation, messages });
    } catch (error: any) {
      console.error('Get conversation error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Update conversation
  app.patch('/api/conversations/:id', authenticateRequest, async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;
      const updates = conversationSchema.partial().parse(req.body);
      const now = getCurrentTimestamp();
      
      const result = queries.updateConversation.run(
        updates.title, updates.systemPrompt, updates.model,
        updates.temperature ? Math.round(updates.temperature * 10) : null,
        now, id, req.user!.id
      );
      
      if (result.changes === 0) {
        return res.status(404).json({ error: "Conversation not found" });
      }

      const conversation = queries.getConversationById.get(id, req.user!.id);
      res.json(conversation);
    } catch (error: any) {
      console.error('Update conversation error:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid request data", details: error.errors });
      }
      res.status(500).json({ error: error.message });
    }
  });

  // Delete conversation
  app.delete('/api/conversations/:id', authenticateRequest, async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;
      const result = queries.deleteConversation.run(id, req.user!.id);
      
      if (result.changes === 0) {
        return res.status(404).json({ error: "Conversation not found" });
      }

      res.status(204).send();
    } catch (error: any) {
      console.error('Delete conversation error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Delete message
  app.delete('/api/messages/:id', authenticateRequest, async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;
      const result = queries.deleteMessage.run(id);
      
      if (result.changes === 0) {
        return res.status(404).json({ error: "Message not found" });
      }

      res.status(204).send();
    } catch (error: any) {
      console.error('Delete message error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get available models with capabilities
  app.get('/api/capabilities/models', checkApiKey, async (req, res) => {
    try {
      const models = await ModelsService.getAvailableModels();
      res.json({ models });
    } catch (error: any) {
      console.error('Models fetch error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Generate TTS audio
  app.post('/api/tts', authenticateRequest, checkApiKey, async (req: AuthRequest, res) => {
    try {
      const ttsRequest = ttsRequestSchema.parse(req.body);
      const result = await TTSService.generateSpeech(ttsRequest);
      
      // Record TTS usage
      const cost = TTSService.estimateCost(ttsRequest.text, ttsRequest.model || 'tts-1');
      const now = getCurrentTimestamp();
      
      queries.createUsageEntry.run(
        generateId(), req.user!.id, ttsRequest.model || 'tts-1',
        ttsRequest.text.length, 0, ttsRequest.text.length,
        cost, now
      );
      
      res.json(result);
    } catch (error: any) {
      console.error('TTS error:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid request data", details: error.errors });
      }
      res.status(500).json({ error: error.message });
    }
  });
  
  // Get TTS voices
  app.get('/api/tts/voices', (req, res) => {
    res.json({ voices: TTSService.getAvailableVoices() });
  });
  
  // Preview TTS voice
  app.post('/api/tts/preview/:voice', authenticateRequest, checkApiKey, async (req: AuthRequest, res) => {
    try {
      const { voice } = req.params as { voice: any };
      const result = await TTSService.previewVoice(voice);
      res.json(result);
    } catch (error: any) {
      console.error('TTS preview error:', error);
      res.status(500).json({ error: error.message });
    }
  });
  
  // Get user usage summary
  app.get('/api/usage/summary', authenticateRequest, async (req: AuthRequest, res) => {
    try {
      const { start, end } = getMonthRange();
      const userId = req.user!.id;
      
      const byModel = queries.getUserUsageSummary.all(userId, start, end);
      const total = queries.getUserUsageTotal.get(userId, start, end);
      
      res.json({
        period: {
          start: start * 1000, // Convert to milliseconds
          end: end * 1000,
        },
        byModel,
        total,
        formatted: {
          totalCost: formatCost(total.total_cost_usd || 0),
          totalTokens: (total.total_tokens || 0).toLocaleString(),
        }
      });
    } catch (error: any) {
      console.error('Usage summary error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ 
      status: 'ok', 
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    });
  });
  
  const httpServer = createServer(app);
  return httpServer;
}