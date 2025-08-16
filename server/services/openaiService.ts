import OpenAI from "openai";
import { TokenCostService } from "./tokenCostService.js";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "",
});

export interface StreamingChatOptions {
  messages: Array<{ role: "user" | "assistant" | "system"; content: string }>;
  model: string;
  temperature?: number;
  abortController?: AbortController;
}

export interface StreamingResponse {
  stream: AsyncIterable<any>;
  totalTokens?: number;
  promptTokens?: number;
  completionTokens?: number;
}

export class OpenAIService {
  static async streamChat(options: StreamingChatOptions): Promise<StreamingResponse> {
    const { messages, model, temperature = 0.7, abortController } = options;

    try {
      const stream = await openai.chat.completions.create({
        model,
        messages,
        temperature,
        stream: true,
      }, {
        signal: abortController?.signal,
      });

      let totalTokens = 0;
      let promptTokens = 0;
      let completionTokens = 0;

      const wrappedStream = async function* () {
        let isStreamCompleted = false;
        
        try {
          for await (const chunk of stream) {
            // Check if aborted
            if (abortController?.signal.aborted) {
              yield { type: 'aborted' };
              return;
            }

            const delta = chunk.choices[0]?.delta;
            
            if (delta?.content) {
              yield {
                type: 'token',
                content: delta.content,
              };
            }

            // Handle usage information if available
            if (chunk.usage) {
              totalTokens = chunk.usage.total_tokens || 0;
              promptTokens = chunk.usage.prompt_tokens || 0;
              completionTokens = chunk.usage.completion_tokens || 0;
            }

            // Check if this is the final chunk
            if (chunk.choices[0]?.finish_reason) {
              isStreamCompleted = true;
              break;
            }
          }

          // If no usage info from API, estimate tokens
          if (!totalTokens) {
            promptTokens = TokenCostService.estimateMessageTokens(messages);
          }

          // Only yield done if stream completed successfully
          if (isStreamCompleted) {
            yield {
              type: 'done',
              usage: {
                total_tokens: totalTokens,
                prompt_tokens: promptTokens,
                completion_tokens: completionTokens,
              },
            };
          }
        } catch (error: any) {
          console.error('OpenAI streaming error:', error);
          
          if (error.name === 'AbortError' || abortController?.signal.aborted) {
            yield { type: 'aborted' };
          } else {
            // Don't re-throw, yield error instead
            yield { 
              type: 'error', 
              error: error.message || 'Streaming error occurred' 
            };
          }
        }
      };

      return {
        stream: wrappedStream(),
        totalTokens,
        promptTokens,
        completionTokens,
      };
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('Request was aborted');
      }
      
      // Handle specific OpenAI errors
      if (error.status === 401) {
        throw new Error('Invalid OpenAI API key');
      } else if (error.status === 429) {
        throw new Error('Rate limit exceeded');
      } else if (error.status >= 500) {
        throw new Error('OpenAI service temporarily unavailable');
      }
      
      throw error;
    }
  }

  static async checkModelAvailability(model: string): Promise<boolean> {
    try {
      const models = await openai.models.list();
      return models.data.some(m => m.id === model);
    } catch (error) {
      console.error('Error checking model availability:', error);
      return false;
    }
  }

  static async generateImage(prompt: string, size: "1024x1024" | "512x512" = "1024x1024"): Promise<{ url: string }> {
    try {
      const response = await openai.images.generate({
        model: "dall-e-3",
        prompt,
        n: 1,
        size,
        quality: "standard",
      });

      return { url: response.data[0].url };
    } catch (error) {
      throw new Error(`Image generation failed: ${error.message}`);
    }
  }
}
