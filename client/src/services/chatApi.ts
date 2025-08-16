import { apiRequest } from "@/lib/queryClient";
import type { ChatMessage, Conversation, StreamChunk } from "@/types/chat";

export interface ChatApiRequest {
  conversationId?: string;
  messages: Array<{ role: string; content: string }>;
  model: string;
  temperature?: number;
  systemPrompt?: string;
  stream?: boolean;
}

export class ChatApi {
  static async streamChat(
    request: ChatApiRequest,
    onChunk: (chunk: StreamChunk) => void,
    abortController?: AbortController
  ): Promise<void> {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
      signal: abortController?.signal,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('Response body is not readable');
    }

    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        
        // Process complete lines
        const lines = buffer.split('\n');
        buffer = lines.pop() || ''; // Keep incomplete line in buffer

        for (const line of lines) {
          if (line.startsWith('event: ')) {
            const event = line.substring(7);
            continue;
          }
          
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.substring(6));
              
              if (data.delta) {
                onChunk({ type: 'token', content: data.delta });
              } else if (data.usage) {
                onChunk({ type: 'done', usage: data.usage });
              } else if (data.error) {
                onChunk({ type: 'error', error: data.error });
              }
            } catch (e) {
              console.error('Failed to parse SSE data:', line);
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  static async getConversations(): Promise<Conversation[]> {
    const response = await apiRequest('GET', '/api/conversations');
    return response.json();
  }

  static async createConversation(data: {
    title: string;
    systemPrompt?: string;
    model: string;
    temperature: number;
  }): Promise<Conversation> {
    const response = await apiRequest('POST', '/api/conversations', data);
    return response.json();
  }

  static async getConversation(id: string): Promise<Conversation> {
    const response = await apiRequest('GET', `/api/conversations/${id}`);
    return response.json();
  }

  static async updateConversation(id: string, data: Partial<{
    title: string;
    systemPrompt: string;
    model: string;
    temperature: number;
  }>): Promise<Conversation> {
    const response = await apiRequest('PATCH', `/api/conversations/${id}`, data);
    return response.json();
  }

  static async deleteConversation(id: string): Promise<void> {
    await apiRequest('DELETE', `/api/conversations/${id}`);
  }

  static async deleteMessage(id: string): Promise<void> {
    await apiRequest('DELETE', `/api/messages/${id}`);
  }

  static async checkModelAvailability(model: string): Promise<{ model: string; available: boolean }> {
    const response = await apiRequest('GET', `/api/models/check/${model}`);
    return response.json();
  }

  static async generateImage(prompt: string, size?: string): Promise<{ url: string }> {
    const response = await apiRequest('POST', '/api/images', { prompt, size });
    return response.json();
  }
}
