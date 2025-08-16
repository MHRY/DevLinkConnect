import OpenAI from 'openai';
import { MODEL_PRICING, type ModelPricing } from './pricing.js';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || '',
});

export interface ModelCapability {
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

export class ModelsService {
  private static modelCache: ModelCapability[] | null = null;
  private static lastFetch: number = 0;
  private static readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  static async getAvailableModels(): Promise<ModelCapability[]> {
    const now = Date.now();
    
    // Return cached data if it's fresh
    if (this.modelCache && (now - this.lastFetch) < this.CACHE_DURATION) {
      return this.modelCache;
    }

    try {
      const modelsResponse = await openai.models.list();
      const availableModelIds = new Set(modelsResponse.data.map(model => model.id));

      // Create model capabilities from our pricing configuration
      const models: ModelCapability[] = Object.entries(MODEL_PRICING).map(([modelId, pricing]) => {
        return {
          id: modelId,
          name: this.formatModelName(modelId),
          category: pricing.category,
          supports_chat: pricing.supports_chat,
          supports_vision: pricing.supports_vision,
          supports_tts: pricing.supports_tts,
          available: availableModelIds.has(modelId),
          pricing: {
            input_cost_per_1m: pricing.inputCostPer1M,
            output_cost_per_1m: pricing.outputCostPer1M,
          },
        };
      });

      // Add any new models from OpenAI that we don't have pricing for
      modelsResponse.data.forEach(model => {
        if (!MODEL_PRICING[model.id]) {
          // Try to categorize unknown models
          const category = this.categorizeModel(model.id);
          
          models.push({
            id: model.id,
            name: this.formatModelName(model.id),
            category,
            supports_chat: category === 'gpt4' || category === 'reasoning' || category === 'legacy',
            supports_vision: model.id.includes('vision') || model.id.includes('gpt-4o'),
            supports_tts: model.id.includes('tts') || model.id.includes('audio'),
            available: true,
            pricing: {
              input_cost_per_1m: 0,
              output_cost_per_1m: 0,
            },
          });
        }
      });

      // Sort models: available first, then by category priority
      const categoryPriority = {
        'gpt4': 1,
        'reasoning': 2,
        'audio': 3,
        'vision': 4,
        'images': 5,
        'embeddings': 6,
        'legacy': 7,
      };

      models.sort((a, b) => {
        if (a.available !== b.available) {
          return a.available ? -1 : 1;
        }
        return (categoryPriority[a.category] || 8) - (categoryPriority[b.category] || 8);
      });

      this.modelCache = models;
      this.lastFetch = now;
      
      return models;
    } catch (error) {
      console.error('Failed to fetch models from OpenAI:', error);
      
      // Return cached data if available, otherwise return default models
      if (this.modelCache) {
        return this.modelCache;
      }
      
      // Fallback to predefined models
      return this.getDefaultModels();
    }
  }

  static getChatModels(): string[] {
    return Object.entries(MODEL_PRICING)
      .filter(([_, pricing]) => pricing.supports_chat)
      .map(([modelId]) => modelId);
  }

  static getTTSModels(): string[] {
    return Object.entries(MODEL_PRICING)
      .filter(([_, pricing]) => pricing.supports_tts)
      .map(([modelId]) => modelId);
  }

  private static formatModelName(modelId: string): string {
    // Convert model IDs to readable names
    const nameMap: Record<string, string> = {
      'gpt-4o': 'GPT-4o',
      'gpt-4o-mini': 'GPT-4o Mini',
      'gpt-4o-audio-preview': 'GPT-4o Audio',
      'o1-preview': 'o1 Preview',
      'o1-mini': 'o1 Mini',
      'o3-mini': 'o3 Mini',
      'tts-1': 'TTS Standard',
      'tts-1-hd': 'TTS HD',
      'dall-e-3': 'DALL-E 3',
      'text-embedding-3-small': 'Embedding Small',
      'text-embedding-3-large': 'Embedding Large',
    };

    return nameMap[modelId] || modelId.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  }

  private static categorizeModel(modelId: string): ModelCapability['category'] {
    if (modelId.includes('o1') || modelId.includes('o3')) return 'reasoning';
    if (modelId.includes('gpt-4o')) return 'gpt4';
    if (modelId.includes('tts') || modelId.includes('audio')) return 'audio';
    if (modelId.includes('vision')) return 'vision';
    if (modelId.includes('dall-e') || modelId.includes('image')) return 'images';
    if (modelId.includes('embedding')) return 'embeddings';
    return 'legacy';
  }

  private static getDefaultModels(): ModelCapability[] {
    return [
      {
        id: 'gpt-4o-mini',
        name: 'GPT-4o Mini',
        category: 'gpt4',
        supports_chat: true,
        supports_vision: true,
        supports_tts: false,
        available: true,
        pricing: { input_cost_per_1m: 0.15, output_cost_per_1m: 0.60 },
      },
      {
        id: 'gpt-4o',
        name: 'GPT-4o',
        category: 'gpt4',
        supports_chat: true,
        supports_vision: true,
        supports_tts: false,
        available: true,
        pricing: { input_cost_per_1m: 2.50, output_cost_per_1m: 10.00 },
      },
    ];
  }
}