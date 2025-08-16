import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage.js";
import { OpenAIService } from "./services/openaiService.js";
import { ConversationService } from "./services/conversationService.js";
import { TokenCostService } from "./services/tokenCostService.js";
import { chatRequestSchema, insertConversationSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Middleware to check API key
  const checkApiKey = (req: any, res: any, next: any) => {
    const apiKey = process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR;
    
    if (!apiKey) {
      console.error('OpenAI API key not configured');
      return res.status(401).json({ error: "OpenAI API key not configured" });
    }
    
    if (!apiKey.startsWith('sk-')) {
      console.error('Invalid OpenAI API key format');
      return res.status(401).json({ error: "Invalid OpenAI API key format" });
    }
    
    console.log('API key configured correctly');
    next();
  };

  // Chat streaming endpoint
  app.post('/api/chat', checkApiKey, async (req, res) => {
    try {
      const body = chatRequestSchema.parse(req.body);
      const { conversationId, messages, model, temperature, systemPrompt, stream } = body;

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

        // Handle client disconnect
        const abortController = new AbortController();
        req.on('close', () => {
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

          try {
            for await (const chunk of streamResponse.stream) {
              // Check if connection is still active
              if (req.destroyed || res.destroyed) {
                console.log('Client disconnected, stopping stream');
                abortController.abort();
                break;
              }

              if (chunk.type === 'token') {
                fullContent += chunk.content;
                res.write(`data: ${JSON.stringify({ delta: chunk.content })}\n\n`);
                res.flush?.(); // Ensure data is sent immediately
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

                res.write(`data: ${JSON.stringify({
                  usage: {
                    prompt_tokens: promptTokens,
                    completion_tokens: completionTokens,
                    total_tokens: totalTokens,
                    prompt_cost: promptCost,
                    completion_cost: completionCost,
                    total_cost: promptCost + completionCost,
                  }
                })}\n\n`);

                // Save messages to conversation if conversationId provided
                if (conversationId && fullContent.trim()) {
                  try {
                    await ConversationService.addMessage({
                      conversationId,
                      role: "user",
                      content: messages[messages.length - 1].content,
                      tokens: promptTokens,
                      cost: promptCost,
                    });

                    await ConversationService.addMessage({
                      conversationId,
                      role: "assistant",
                      content: fullContent,
                      tokens: completionTokens,
                      cost: completionCost,
                    });
                  } catch (dbError) {
                    console.error('Error saving messages to conversation:', dbError);
                  }
                }

                res.write(`data: [DONE]\n\n`);
                res.end();
                return;
              } else if (chunk.type === 'aborted') {
                console.log('Stream aborted');
                res.write(`data: ${JSON.stringify({ error: 'Stream aborted' })}\n\n`);
                res.end();
                return;
              }
            }
          } catch (streamError) {
            console.error('Stream processing error:', streamError);
            if (!res.destroyed) {
              res.write(`data: ${JSON.stringify({ error: streamError.message })}\n\n`);
              res.end();
            }
          }
        } catch (error: any) {
          if (error.name === 'AbortError' || error.constructor.name === 'APIUserAbortError') {
            console.info('Stream aborted by client');
            if (!res.destroyed) {
              res.end();
            }
          } else {
            console.error('Streaming error:', error);
            if (!res.destroyed) {
              res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
              res.end();
            }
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

  // Get all conversations
  app.get('/api/conversations', async (req, res) => {
    try {
      const conversations = await ConversationService.getAllConversations();
      res.json(conversations);
    } catch (error: any) {
      console.error('Get conversations error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Create new conversation
  app.post('/api/conversations', async (req, res) => {
    try {
      const data = insertConversationSchema.parse(req.body);
      const conversation = await ConversationService.createConversation(data);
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
  app.get('/api/conversations/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const conversation = await ConversationService.getConversation(id);
      
      if (!conversation) {
        return res.status(404).json({ error: "Conversation not found" });
      }

      const messages = await ConversationService.getMessages(id);
      res.json({ ...conversation, messages });
    } catch (error: any) {
      console.error('Get conversation error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Update conversation
  app.patch('/api/conversations/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const updates = insertConversationSchema.partial().parse(req.body);
      const conversation = await ConversationService.updateConversation(id, updates);
      
      if (!conversation) {
        return res.status(404).json({ error: "Conversation not found" });
      }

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
  app.delete('/api/conversations/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await ConversationService.deleteConversation(id);
      
      if (!deleted) {
        return res.status(404).json({ error: "Conversation not found" });
      }

      res.status(204).send();
    } catch (error: any) {
      console.error('Delete conversation error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Delete message
  app.delete('/api/messages/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await ConversationService.deleteMessage(id);
      
      if (!deleted) {
        return res.status(404).json({ error: "Message not found" });
      }

      res.status(204).send();
    } catch (error: any) {
      console.error('Delete message error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Check model availability
  app.get('/api/models/check/:model', checkApiKey, async (req, res) => {
    try {
      const { model } = req.params;
      const available = await OpenAIService.checkModelAvailability(model);
      res.json({ model, available });
    } catch (error: any) {
      console.error('Model check error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Test OpenAI API connection
  app.get('/api/test-openai', checkApiKey, async (req, res) => {
    try {
      console.log('Testing OpenAI API connection...');
      
      // Test with a simple non-streaming request first
      const testMessages = [
        { role: "user" as const, content: "Say 'Hello, OpenAI API is working!' and nothing else." }
      ];

      const streamResponse = await OpenAIService.streamChat({
        messages: testMessages,
        model: 'gpt-4o-mini',
        temperature: 0.1,
      });

      let responseContent = '';
      let tokenCount = 0;

      for await (const chunk of streamResponse.stream) {
        if (chunk.type === 'token' && chunk.content) {
          responseContent += chunk.content;
        } else if (chunk.type === 'done') {
          tokenCount = chunk.usage?.total_tokens || 0;
          break;
        } else if (chunk.type === 'error') {
          throw new Error(chunk.error);
        }
      }

      console.log('OpenAI API test successful:', { responseContent, tokenCount });

      res.json({
        success: true,
        message: 'OpenAI API is working correctly',
        testResponse: responseContent,
        tokens: tokenCount,
        apiKeyStatus: 'valid',
        model: 'gpt-4o-mini'
      });

    } catch (error: any) {
      console.error('OpenAI API test failed:', error);
      
      let errorDetails = {
        success: false,
        message: 'OpenAI API test failed',
        error: error.message,
        apiKeyStatus: 'unknown'
      };

      // Provide more specific error information
      if (error.status === 401) {
        errorDetails.apiKeyStatus = 'invalid';
        errorDetails.message = 'Invalid OpenAI API key';
      } else if (error.status === 429) {
        errorDetails.apiKeyStatus = 'valid';
        errorDetails.message = 'Rate limit exceeded - API key is valid but quota reached';
      } else if (error.status >= 500) {
        errorDetails.apiKeyStatus = 'valid';
        errorDetails.message = 'OpenAI service temporarily unavailable';
      }

      res.status(error.status || 500).json(errorDetails);
    }
  });

  // Generate image (optional feature)
  app.post('/api/images', checkApiKey, async (req, res) => {
    try {
      const { prompt, size = "1024x1024" } = req.body;
      
      if (!prompt) {
        return res.status(400).json({ error: "Prompt is required" });
      }

      const result = await OpenAIService.generateImage(prompt, size as any);
      res.json(result);
    } catch (error: any) {
      console.error('Image generation error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
