import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Settings, ChevronDown, ChevronUp } from "lucide-react";

interface SystemPromptEditorProps {
  systemPrompt: string;
  onSystemPromptChange: (prompt: string) => void;
  className?: string;
}

export function SystemPromptEditor({
  systemPrompt,
  onSystemPromptChange,
  className,
}: SystemPromptEditorProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className={className}>
      <Button
        variant="outline"
        className="bg-gray-700 hover:bg-gray-600 border-gray-600 text-white"
        onClick={() => setIsOpen(!isOpen)}
        data-testid="button-toggle-system-prompt"
      >
        <Settings className="w-4 h-4 mr-2" />
        System Prompt
        {isOpen ? (
          <ChevronUp className="w-4 h-4 ml-2" />
        ) : (
          <ChevronDown className="w-4 h-4 ml-2" />
        )}
      </Button>

      {isOpen && (
        <Card className="mt-3 bg-gray-700 border-gray-600">
          <CardContent className="p-3">
            <div className="text-sm font-medium text-gray-300 mb-2">
              System Prompt
            </div>
            <Textarea
              value={systemPrompt}
              onChange={(e) => onSystemPromptChange(e.target.value)}
              placeholder="You are a helpful assistant..."
              className="bg-gray-800 border-gray-600 text-white resize-none"
              rows={3}
              data-testid="textarea-system-prompt"
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
