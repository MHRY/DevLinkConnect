import { Button } from "@/components/ui/button";
import { Copy, Trash2 } from "lucide-react";
import { TTSControls } from "./TTSControls";
import type { ChatMessage as ChatMessageType } from "@/types/chat";

interface ChatMessageProps {
  message: ChatMessageType;
  onCopy: (content: string) => void;
  onDelete: (id: string) => void;
}

export function ChatMessage({ message, onCopy, onDelete }: ChatMessageProps) {
  const formatCost = (costUSD?: number) => {
    if (!costUSD) return null;
    if (costUSD < 0.01) {
      return `≈$${costUSD.toFixed(4)}`;
    }
    return `$${costUSD.toFixed(2)}`;
  };

  return (
    <div className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
      <div 
        className={`group max-w-3xl rounded-lg p-4 relative ${
          message.role === 'user' 
            ? 'chat-message-user' 
            : 'chat-message-assistant'
        }`}
        data-testid={`message-${message.role}-${message.id}`}
      >
        <div className="prose-chat">
          <div className="whitespace-pre-wrap">{message.content}</div>
        </div>

        {message.role === 'assistant' && (message.tokens || message.cost_usd) && (
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-600">
            <div className="text-xs text-gray-400">
              {message.tokens && (
                <>
                  <span data-testid={`text-tokens-${message.id}`}>{message.tokens} tokens</span>
                  {message.cost_usd && " • "}
                </>
              )}
              {message.cost_usd && (
                <span data-testid={`text-cost-${message.id}`}>{formatCost(message.cost_usd)}</span>
              )}
            </div>
            <div className="opacity-0 group-hover:opacity-100 flex space-x-1">
              {/* TTS Controls for assistant messages */}
              <TTSControls text={message.content} messageId={message.id} />
              
              <Button
                size="sm"
                variant="ghost"
                className="p-1 h-6 w-6 hover:bg-gray-600"
                onClick={() => onCopy(message.content)}
                data-testid={`button-copy-${message.id}`}
              >
                <Copy className="w-3 h-3" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="p-1 h-6 w-6 hover:bg-gray-600"
                onClick={() => onDelete(message.id)}
                data-testid={`button-delete-message-${message.id}`}
              >
                <Trash2 className="w-3 h-3" />
              </Button>
            </div>
          </div>
        )}

        {message.role === 'user' && (
          <div className="opacity-0 group-hover:opacity-100 absolute top-2 right-2 flex space-x-1">
            <Button
              size="sm"
              variant="ghost"
              className="p-1 h-6 w-6 hover:bg-blue-600"
              onClick={() => onCopy(message.content)}
              data-testid={`button-copy-${message.id}`}
            >
              <Copy className="w-3 h-3" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="p-1 h-6 w-6 hover:bg-blue-600"
              onClick={() => onDelete(message.id)}
              data-testid={`button-delete-message-${message.id}`}
            >
              <Trash2 className="w-3 h-3" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
