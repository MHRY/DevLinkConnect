export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  tokens?: number;
  cost?: number;
  createdAt: Date;
}

export interface Conversation {
  id: string;
  title: string;
  systemPrompt?: string;
  model: string;
  temperature: number;
  createdAt: Date;
  updatedAt: Date;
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
}

export interface ModelInfo {
  id: string;
  name: string;
  available: boolean;
  disabled?: boolean;
}

export const AVAILABLE_MODELS: ModelInfo[] = [
  { id: 'gpt-4o-mini', name: 'GPT-4o Mini', available: true },
  { id: 'gpt-4o', name: 'GPT-4o', available: true },
  { id: 'o3-mini', name: 'o3-mini', available: false, disabled: true },
  { id: 'o1-mini', name: 'o1-mini', available: true },
];
