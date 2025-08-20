import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Plus, Edit2, Trash2 } from "lucide-react";
import type { Conversation } from "@/types/chat";
import { cn } from "@/lib/utils";

interface SidebarProps {
  conversations: Conversation[];
  activeConversationId?: string;
  onConversationSelect: (conversation: Conversation) => void;
  onNewConversation: () => void;
  onDeleteConversation: (id: string) => void;
  onRenameConversation: (id: string, newTitle: string) => void;
  totalTokens: number;
  totalCost: string;
  className?: string;
  isDarkTheme?: boolean;
}

export function Sidebar({
  conversations,
  activeConversationId,
  onConversationSelect,
  onNewConversation,
  onDeleteConversation,
  onRenameConversation,
  totalTokens,
  totalCost,
  className,
  isDarkTheme = false,
}: SidebarProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  const handleRename = (conversation: Conversation) => {
    setEditingId(conversation.id);
    setEditTitle(conversation.title);
  };

  const saveRename = () => {
    if (editingId && editTitle.trim()) {
      onRenameConversation(editingId, editTitle.trim());
    }
    setEditingId(null);
    setEditTitle("");
  };

  const cancelRename = () => {
    setEditingId(null);
    setEditTitle("");
  };

  const getLastMessage = (conversation: Conversation) => {
    const messages = conversation.messages || [];
    const lastMessage = messages[messages.length - 1];
    if (!lastMessage) return "New conversation";
    return lastMessage.content.length > 30 
      ? lastMessage.content.substring(0, 30) + "..."
      : lastMessage.content;
  };

  return (
    <div className={cn(
      "w-80 chat-sidebar flex flex-col transition-colors duration-200",
      isDarkTheme ? "bg-gray-900 border-gray-700" : "bg-gray-50 border-gray-200",
      className
    )}>
      {/* Header */}
      <div className={cn(
        "p-4 border-b transition-colors duration-200",
        isDarkTheme ? "border-gray-700" : "border-gray-200"
      )}>
        <Button 
          onClick={onNewConversation}
          className="w-full bg-orange-600 hover:bg-orange-500 text-white transition-colors duration-200"
          data-testid="button-new-chat"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Chat
        </Button>
      </div>

      {/* Conversations List */}
      <ScrollArea className="flex-1 p-2 scrollbar-thin">
        <div className="space-y-1">
          {conversations.map((conversation) => (
            <div
              key={conversation.id}
              className={cn(
                "group rounded-lg p-3 cursor-pointer transition-colors duration-200",
                activeConversationId === conversation.id
                  ? "bg-orange-600/10 border border-orange-300/30"
                  : isDarkTheme ? "hover:bg-gray-800" : "hover:bg-gray-100"
              )}
              onClick={() => onConversationSelect(conversation)}
              data-testid={`conversation-item-${conversation.id}`}
            >
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  {editingId === conversation.id ? (
                    <Input
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") saveRename();
                        if (e.key === "Escape") cancelRename();
                      }}
                      onBlur={saveRename}
                      className={cn(
                        "h-6 text-sm transition-colors duration-200 focus:border-orange-500 focus:ring-orange-500",
                        isDarkTheme 
                          ? "bg-gray-800 border-gray-600 text-white" 
                          : "bg-white border-gray-300 text-gray-900"
                      )}
                      autoFocus
                      data-testid={`input-rename-${conversation.id}`}
                    />
                  ) : (
                    <div className={cn(
                      "font-medium text-sm truncate transition-colors duration-200",
                      isDarkTheme ? "text-gray-300" : "text-gray-900"
                    )}>
                      {conversation.title}
                    </div>
                  )}
                  <div className={cn(
                    "text-xs mt-1 truncate transition-colors duration-200",
                    isDarkTheme ? "text-gray-500" : "text-gray-500"
                  )}>
                    {getLastMessage(conversation)}
                  </div>
                </div>
                
                {editingId !== conversation.id && (
                  <div className="opacity-0 group-hover:opacity-100 flex space-x-1 ml-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      className={cn(
                        "p-1 h-6 w-6 transition-colors duration-200",
                        isDarkTheme ? "hover:bg-gray-700" : "hover:bg-gray-200"
                      )}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRename(conversation);
                      }}
                      data-testid={`button-edit-${conversation.id}`}
                    >
                      <Edit2 className="w-3 h-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className={cn(
                        "p-1 h-6 w-6 transition-colors duration-200",
                        isDarkTheme ? "hover:bg-gray-700" : "hover:bg-gray-200"
                      )}
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteConversation(conversation.id);
                      }}
                      data-testid={`button-delete-${conversation.id}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>

      {/* Footer */}
      <div className={cn(
        "p-4 border-t transition-colors duration-200",
        isDarkTheme ? "border-gray-700" : "border-gray-200"
      )}>
        <div className={cn(
          "text-xs text-center transition-colors duration-200",
          isDarkTheme ? "text-gray-400" : "text-gray-500"
        )}>
          <div className="mb-2">
            <span className="font-medium text-orange-600" data-testid="text-total-tokens">
              {totalTokens.toLocaleString()}
            </span> tokens used
          </div>
          <div>
            Estimated cost: <span className="font-medium text-orange-600" data-testid="text-total-cost">
              {totalCost}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
