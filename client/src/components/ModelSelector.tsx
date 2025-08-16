import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { ModelInfo } from "@/types/chat";

interface ModelSelectorProps {
  models: ModelInfo[];
  selectedModel: string;
  onModelChange: (model: string) => void;
  className?: string;
}

export function ModelSelector({ models, selectedModel, onModelChange, className }: ModelSelectorProps) {
  return (
    <Select value={selectedModel} onValueChange={onModelChange}>
      <SelectTrigger className={`bg-gray-700 border-gray-600 text-white ${className}`} data-testid="select-model">
        <SelectValue placeholder="Select model" />
      </SelectTrigger>
      <SelectContent className="bg-gray-800 border-gray-600">
        {models.map((model) => (
          <SelectItem
            key={model.id}
            value={model.id}
            disabled={model.disabled || !model.available}
            className={`text-white hover:bg-gray-700 ${
              model.disabled || !model.available ? 'text-gray-500' : ''
            }`}
            data-testid={`model-option-${model.id}`}
          >
            {model.name}
            {model.disabled && " (unavailable)"}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
