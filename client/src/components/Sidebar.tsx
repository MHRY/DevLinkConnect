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
    <div className={cn("w-80 chat-sidebar flex flex-col", className)}>
      {/* Header */}
      <div className="p-4 border-b border-gray-700">
        <Button 
          onClick={onNewConversation}
          className="w-full bg-gray-600 hover:bg-gray-500 text-white transition-colors duration-200"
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
                  ? "bg-gray-600 hover:bg-gray-500"
                  : "hover:bg-gray-700"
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
                      className="h-6 text-sm bg-gray-800 border-gray-600"
                      autoFocus
                      data-testid={`input-rename-${conversation.id}`}
                    />
                  ) : (
                    <div className="font-medium text-sm truncate text-gray-300">
                      {conversation.title}
                    </div>
                  )}
                  <div className="text-xs text-gray-500 mt-1 truncate">
                    {getLastMessage(conversation)}
                  </div>
                </div>
                
                {editingId !== conversation.id && (
                  <div className="opacity-0 group-hover:opacity-100 flex space-x-1 ml-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="p-1 h-6 w-6 hover:bg-gray-600"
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
                      className="p-1 h-6 w-6 hover:bg-gray-600"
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
      <div className="p-4 border-t border-gray-700">
        <div className="text-xs text-gray-400 text-center">
          <div className="mb-2">
            <span className="font-medium text-green-400" data-testid="text-total-tokens">
              {totalTokens.toLocaleString()}
            </span> tokens used
          </div>
          <div>
            Estimated cost: <span className="font-medium text-blue-400" data-testid="text-total-cost">
              {totalCost}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
