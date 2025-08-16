import { get_encoding } from "@dqbd/tiktoken";

const encoding = get_encoding("cl100k_base");

export interface ModelPricing {
  inputCostPer1M: number;
  outputCostPer1M: number;
}

export const MODEL_PRICING: Record<string, ModelPricing> = {
  "gpt-4o": {
    inputCostPer1M: 2.50,
    outputCostPer1M: 10.00,
  },
  "gpt-4o-mini": {
    inputCostPer1M: 0.15,
    outputCostPer1M: 0.60,
  },
  "o3-mini": {
    inputCostPer1M: 1.10,
    outputCostPer1M: 4.40,
  },
  "o1-mini": {
    inputCostPer1M: 3.00,
    outputCostPer1M: 12.00,
  },
};

export class TokenCostService {
  static estimateTokens(text: string): number {
    try {
      return encoding.encode(text).length;
    } catch (error) {
      // Fallback estimation: roughly 4 characters per token
      return Math.ceil(text.length / 4);
    }
  }

  static calculateCost(tokens: number, model: string, isOutput: boolean = false): number {
    const pricing = MODEL_PRICING[model];
    if (!pricing) {
      return 0;
    }

    const costPer1M = isOutput ? pricing.outputCostPer1M : pricing.inputCostPer1M;
    return (tokens / 1_000_000) * costPer1M;
  }

  static calculateCostInMicroDollars(tokens: number, model: string, isOutput: boolean = false): number {
    return Math.round(this.calculateCost(tokens, model, isOutput) * 1_000_000);
  }

  static formatCost(microDollars: number): string {
    const dollars = microDollars / 1_000_000;
    if (dollars < 0.01) {
      return `≈$${dollars.toFixed(4)}`;
    }
    return `$${dollars.toFixed(2)}`;
  }

  static estimateMessageTokens(messages: Array<{ role: string; content: string }>): number {
    let totalTokens = 0;
    
    for (const message of messages) {
      // Base tokens per message
      totalTokens += 4; // <|start|>{role}<|message|>content<|end|>
      totalTokens += this.estimateTokens(message.content);
      totalTokens += this.estimateTokens(message.role);
    }
    
    totalTokens += 2; // <|start|>assistant<|message|>
    return totalTokens;
  }
}
