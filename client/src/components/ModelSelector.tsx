import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import type { ModelInfo } from "@/types/chat";

interface ModelSelectorProps {
  models: ModelInfo[];
  selectedModel: string;
  onModelChange: (model: string) => void;
  className?: string;
}

const categoryLabels: Record<string, string> = {
  'gpt4': 'GPT-4o Family',
  'reasoning': 'Reasoning',
  'audio': 'Audio/TTS',
  'vision': 'Vision',
  'images': 'Image Generation',
  'embeddings': 'Embeddings',
  'legacy': 'Legacy',
};

export function ModelSelector({ models, selectedModel, onModelChange, className }: ModelSelectorProps) {
  // Group models by category
  const modelsByCategory = models.reduce((acc, model) => {
    if (!acc[model.category]) {
      acc[model.category] = [];
    }
    acc[model.category].push(model);
    return acc;
  }, {} as Record<string, ModelInfo[]>);

  return (
    <Select value={selectedModel} onValueChange={onModelChange}>
      <SelectTrigger className={`bg-gray-700 border-gray-600 text-white ${className}`} data-testid="select-model">
        <SelectValue placeholder="Select model" />
      </SelectTrigger>
      <SelectContent className="bg-gray-800 border-gray-600 max-h-96">
        {Object.entries(modelsByCategory).map(([category, categoryModels]) => (
          <div key={category}>
            <div className="px-2 py-1.5 text-xs font-semibold text-gray-400 uppercase tracking-wide">
              {categoryLabels[category] || category}
            </div>
            {categoryModels.map((model) => (
              <SelectItem
                key={model.id}
                value={model.id}
                disabled={!model.available || !model.supports_chat}
                className={`text-white hover:bg-gray-700 ${
                  !model.available || !model.supports_chat ? 'text-gray-500' : ''
                }`}
                data-testid={`model-option-${model.id}`}
              >
                <div className="flex items-center justify-between w-full">
                  <span>{model.name}</span>
                  <div className="flex items-center gap-1 ml-2">
                    {model.supports_vision && (
                      <Badge variant="secondary" className="text-xs px-1 py-0">👁️</Badge>
                    )}
                    {model.supports_tts && (
                      <Badge variant="secondary" className="text-xs px-1 py-0">🔊</Badge>
                    )}
                    {!model.available && (
                      <Badge variant="destructive" className="text-xs px-1 py-0">Unavailable</Badge>
                    )}
                  </div>
                </div>
              </SelectItem>
            ))}
          </div>
        ))}
      </SelectContent>
    </Select>
  );
}
