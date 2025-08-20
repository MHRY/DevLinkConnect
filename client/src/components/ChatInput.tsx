import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Square, Paperclip, Mic } from "lucide-react";
import { cn } from "@/lib/utils";

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  onStopGeneration: () => void;
  isStreaming: boolean;
  disabled?: boolean;
  placeholder?: string;
  isDarkTheme?: boolean;
}

export function ChatInput({
  onSendMessage,
  onStopGeneration,
  isStreaming,
  disabled = false,
  placeholder = "Type your message... (Shift+Enter for new line)",
  isDarkTheme = false,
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
    <div className={cn(
      "border-t transition-colors duration-200",
      isDarkTheme ? "border-gray-700 bg-gray-900" : "border-gray-200 bg-white"
    )}>
      <div className="max-w-4xl mx-auto p-6">
        <div className="relative">
          <Textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            className={cn(
              "w-full resize-none focus:ring-orange-500 focus:border-orange-500 pr-24 py-4 max-h-32 auto-resize transition-colors duration-200 text-base",
              isDarkTheme 
                ? "bg-gray-800 border-gray-600 text-white placeholder-gray-400" 
                : "bg-white border-gray-300 text-gray-900 placeholder-gray-500"
            )}
            rows={1}
            data-testid="textarea-message-input"
          />
          
          {/* Action Buttons */}
          <div className="absolute right-2 bottom-2 flex items-center space-x-2">
            {/* Attachment Button */}
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                "p-2 h-8 w-8 transition-colors duration-200",
                isDarkTheme 
                  ? "text-gray-400 hover:text-gray-300 hover:bg-gray-700" 
                  : "text-gray-500 hover:text-gray-700 hover:bg-gray-100"
              )}
              title="Attach file"
            >
              <Paperclip className="w-4 h-4" />
            </Button>
            
            {/* Voice Button */}
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                "p-2 h-8 w-8 transition-colors duration-200",
                isDarkTheme 
                  ? "text-gray-400 hover:text-gray-300 hover:bg-gray-700" 
                  : "text-gray-500 hover:text-gray-700 hover:bg-gray-100"
              )}
              title="Voice message"
            >
              <Mic className="w-4 h-4" />
            </Button>
            
            {/* Send/Stop Button */}
            {isStreaming ? (
              <Button
                onClick={onStopGeneration}
                className="bg-red-600 hover:bg-red-700 text-white p-2 h-8 w-8 transition-colors duration-200"
                data-testid="button-stop-generation"
                title="Stop generating"
              >
                <Square className="w-4 h-4" />
              </Button>
            ) : (
              <Button
                onClick={handleSubmit}
                disabled={!message.trim() || disabled}
                className={cn(
                  "p-2 h-8 w-8 transition-colors duration-200",
                  message.trim() && !disabled
                    ? "bg-orange-600 hover:bg-orange-700 text-white"
                    : isDarkTheme
                      ? "bg-gray-700 text-gray-500 cursor-not-allowed"
                      : "bg-gray-200 text-gray-400 cursor-not-allowed"
                )}
                data-testid="button-send-message"
                title="Send message"
              >
                <Send className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
        
        {/* Help Text and Token Estimate */}
        <div className={cn(
          "flex items-center justify-between mt-3 text-sm transition-colors duration-200",
          isDarkTheme ? "text-gray-400" : "text-gray-500"
        )}>
          <div className="flex items-center space-x-4">
            <span>Press Shift+Enter for new line, Enter to send</span>
          </div>
          <div className="flex items-center space-x-4">
            <span data-testid="text-token-estimate">~{estimatedTokens} tokens</span>
          </div>
        </div>
      </div>
    </div>
  );
}
