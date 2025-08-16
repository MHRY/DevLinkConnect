// Model pricing configuration (costs per 1M tokens in USD)
export interface ModelPricing {
  inputCostPer1M: number;
  outputCostPer1M: number;
  category: 'reasoning' | 'gpt4' | 'audio' | 'vision' | 'images' | 'embeddings' | 'legacy';
  supports_chat: boolean;
  supports_vision: boolean;
  supports_tts: boolean;
}

export const MODEL_PRICING: Record<string, ModelPricing> = {
  // Reasoning models
  'o1-preview': {
    inputCostPer1M: 15.00,
    outputCostPer1M: 60.00,
    category: 'reasoning',
    supports_chat: true,
    supports_vision: false,
    supports_tts: false,
  },
  'o1-mini': {
    inputCostPer1M: 3.00,
    outputCostPer1M: 12.00,
    category: 'reasoning',
    supports_chat: true,
    supports_vision: false,
    supports_tts: false,
  },
  'o3-mini': {
    inputCostPer1M: 1.10,
    outputCostPer1M: 4.40,
    category: 'reasoning',
    supports_chat: true,
    supports_vision: false,
    supports_tts: false,
  },

  // GPT-4o family
  'gpt-4o': {
    inputCostPer1M: 2.50,
    outputCostPer1M: 10.00,
    category: 'gpt4',
    supports_chat: true,
    supports_vision: true,
    supports_tts: false,
  },
  'gpt-4o-mini': {
    inputCostPer1M: 0.15,
    outputCostPer1M: 0.60,
    category: 'gpt4',
    supports_chat: true,
    supports_vision: true,
    supports_tts: false,
  },
  'gpt-4o-audio-preview': {
    inputCostPer1M: 2.50,
    outputCostPer1M: 10.00,
    category: 'audio',
    supports_chat: true,
    supports_vision: false,
    supports_tts: true,
  },

  // TTS models
  'tts-1': {
    inputCostPer1M: 15.00, // Per 1M characters
    outputCostPer1M: 0,
    category: 'audio',
    supports_chat: false,
    supports_vision: false,
    supports_tts: true,
  },
  'tts-1-hd': {
    inputCostPer1M: 30.00, // Per 1M characters
    outputCostPer1M: 0,
    category: 'audio',
    supports_chat: false,
    supports_vision: false,
    supports_tts: true,
  },

  // Image generation
  'dall-e-3': {
    inputCostPer1M: 0, // Priced per image
    outputCostPer1M: 0,
    category: 'images',
    supports_chat: false,
    supports_vision: false,
    supports_tts: false,
  },

  // Embeddings
  'text-embedding-3-small': {
    inputCostPer1M: 0.02,
    outputCostPer1M: 0,
    category: 'embeddings',
    supports_chat: false,
    supports_vision: false,
    supports_tts: false,
  },
  'text-embedding-3-large': {
    inputCostPer1M: 0.13,
    outputCostPer1M: 0,
    category: 'embeddings',
    supports_chat: false,
    supports_vision: false,
    supports_tts: false,
  },
};

export function calculateTokenCost(tokens: number, model: string, isOutput: boolean = false): number {
  const pricing = MODEL_PRICING[model];
  if (!pricing) {
    return 0;
  }

  const costPer1M = isOutput ? pricing.outputCostPer1M : pricing.inputCostPer1M;
  return (tokens / 1_000_000) * costPer1M;
}

export function formatCost(costUSD: number): string {
  if (costUSD < 0.01) {
    return `≈$${costUSD.toFixed(4)}`;
  }
  return `$${costUSD.toFixed(2)}`;
}

export function getChatModels(): string[] {
  return Object.entries(MODEL_PRICING)
    .filter(([_, pricing]) => pricing.supports_chat)
    .map(([model]) => model);
}

export function getTTSModels(): string[] {
  return Object.entries(MODEL_PRICING)
    .filter(([_, pricing]) => pricing.supports_tts)
    .map(([model]) => model);
}