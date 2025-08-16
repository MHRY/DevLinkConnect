import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Square } from "lucide-react";

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  onStopGeneration: () => void;
  isStreaming: boolean;
  disabled?: boolean;
  placeholder?: string;
}

export function ChatInput({
  onSendMessage,
  onStopGeneration,
  isStreaming,
  disabled = false,
  placeholder = "Type your message... (Shift+Enter for new line)",
}: ChatInputProps) {
  const [message, setMessage] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = () => {
    if (message.trim() && !disabled && !isStreaming) {
      onSendMessage(message);
      setMessage("");
      // Reset textarea height
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${Math.min(textarea.scrollHeight, 128)}px`;
    }
  }, [message]);

  // Estimate tokens (rough approximation: 4 characters per token)
  const estimatedTokens = Math.ceil(message.length / 4);

  return (
    <div className="border-t border-gray-700 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="relative">
          <Textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            className="w-full bg-gray-800 border-gray-600 text-white resize-none focus:ring-blue-500 focus:border-blue-500 pr-12 py-3 max-h-32 auto-resize"
            rows={1}
            data-testid="textarea-message-input"
          />
          
          {isStreaming ? (
            <Button
              onClick={onStopGeneration}
              className="absolute right-2 bottom-2 bg-red-600 hover:bg-red-700 text-white p-2 transition-colors duration-200"
              data-testid="button-stop-generation"
            >
              <Square className="w-4 h-4" />
            </Button>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={!message.trim() || disabled}
              className="absolute right-2 bottom-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white p-2 transition-colors duration-200"
              data-testid="button-send-message"
            >
              <Send className="w-4 h-4" />
            </Button>
          )}
        </div>
        
        <div className="flex items-center justify-between mt-2 text-xs text-gray-400">
          <div>Press Shift+Enter for new line, Enter to send</div>
          <div data-testid="text-token-estimate">~{estimatedTokens} tokens</div>
        </div>
      </div>
    </div>
  );
}
