export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  tokens?: number;
  cost_usd?: number;
  created_at: number;
}

export interface Conversation {
  id: string;
  user_id: string;
  title: string;
  system_prompt?: string;
  model: string;
  temperature: number;
  created_at: number;
  updated_at: number;
  messages?: ChatMessage[];
}

export interface StreamChunk {
  type: 'token' | 'done' | 'error' | 'aborted';
  content?: string;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    prompt_cost: number;
    completion_cost: number;
    total_cost: number;
  };
  error?: string;
  conversationId?: string;
}

export interface ModelInfo {
  id: string;
  name: string;
  category: 'reasoning' | 'gpt4' | 'audio' | 'vision' | 'images' | 'embeddings' | 'legacy';
  supports_chat: boolean;
  supports_vision: boolean;
  supports_tts: boolean;
  available: boolean;
  pricing?: {
    input_cost_per_1m: number;
    output_cost_per_1m: number;
  };
}

export interface User {
  id: string;
  email: string;
}

export interface UsageSummary {
  period: {
    start: number;
    end: number;
  };
  byModel: Array<{
    model: string;
    total_prompt_tokens: number;
    total_completion_tokens: number;
    total_tokens: number;
    total_cost_usd: number;
    request_count: number;
  }>;
  total: {
    total_tokens: number;
    total_cost_usd: number;
    total_requests: number;
  };
  formatted: {
    totalCost: string;
    totalTokens: string;
  };
}

export interface TTSRequest {
  text: string;
  voice?: 'alloy' | 'echo' | 'fable' | 'onyx' | 'nova' | 'shimmer';
  model?: 'tts-1' | 'tts-1-hd';
}

export interface TTSResponse {
  audioUrl: string;
  filename: string;
  size: number;
}

// Legacy types for backward compatibility
export const AVAILABLE_MODELS: ModelInfo[] = [
  { 
    id: 'gpt-4o-mini', 
    name: 'GPT-4o Mini', 
    category: 'gpt4',
    supports_chat: true,
    supports_vision: true,
    supports_tts: false,
    available: true,
    pricing: { input_cost_per_1m: 0.15, output_cost_per_1m: 0.60 }
  },
  { 
    id: 'gpt-4o', 
    name: 'GPT-4o', 
    category: 'gpt4',
    supports_chat: true,
    supports_vision: true,
    supports_tts: false,
    available: true,
    pricing: { input_cost_per_1m: 2.50, output_cost_per_1m: 10.00 }
  },
  { 
    id: 'o3-mini', 
    name: 'o3-mini', 
    category: 'reasoning',
    supports_chat: true,
    supports_vision: false,
    supports_tts: false,
    available: false 
  },
  { 
    id: 'o1-mini', 
    name: 'o1-mini', 
    category: 'reasoning',
    supports_chat: true,
    supports_vision: false,
    supports_tts: false,
    available: true,
    pricing: { input_cost_per_1m: 3.00, output_cost_per_1m: 12.00 }
  },
];
