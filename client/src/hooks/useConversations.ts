import { useState, useCallback, useEffect } from "react";
import { ChatApi } from "@/services/chatApi";
import type { Conversation } from "@/types/chat";
import { useToast } from "@/hooks/use-toast";

const STORAGE_KEY = "chat-conversations";

export function useConversations() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  // Load conversations from localStorage
  const loadConversations = useCallback(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setConversations(parsed.map((conv: any) => ({
          ...conv,
          createdAt: new Date(conv.createdAt),
          updatedAt: new Date(conv.updatedAt),
          messages: conv.messages?.map((msg: any) => ({
            ...msg,
            createdAt: new Date(msg.createdAt),
          })) || [],
        })));
      }
    } catch (error) {
      console.error("Failed to load conversations from localStorage:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Save conversations to localStorage
  const saveConversations = useCallback((convs: Conversation[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(convs));
    } catch (error) {
      console.error("Failed to save conversations to localStorage:", error);
    }
  }, []);

  // Create new conversation
  const createConversation = useCallback((title: string, model: string = "gpt-4o-mini", temperature: number = 0.7) => {
    const newConversation: Conversation = {
      id: `conv-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      user_id: "local", // Local storage conversations
      title,
      system_prompt: "You are a helpful assistant.",
      model,
      temperature: Math.round(temperature * 10), // Store as 0-20
      created_at: Date.now(),
      updated_at: Date.now(),
      messages: [],
    };

    setConversations(prev => {
      const updated = [newConversation, ...prev];
      saveConversations(updated);
      return updated;
    });

    return newConversation;
  }, [saveConversations]);

  // Update conversation
  const updateConversation = useCallback((id: string, updates: Partial<Conversation>) => {
    setConversations(prev => {
      const updated = prev.map(conv => 
        conv.id === id 
          ? { ...conv, ...updates, updated_at: Date.now() }
          : conv
      );
      saveConversations(updated);
      return updated;
    });
  }, [saveConversations]);

  // Delete conversation
  const deleteConversation = useCallback((id: string) => {
    setConversations(prev => {
      const updated = prev.filter(conv => conv.id !== id);
      saveConversations(updated);
      return updated;
    });
    toast({
      title: "Success",
      description: "Conversation deleted successfully",
    });
  }, [saveConversations, toast]);

  // Rename conversation
  const renameConversation = useCallback((id: string, newTitle: string) => {
    updateConversation(id, { title: newTitle });
    toast({
      title: "Success",
      description: "Conversation renamed successfully",
    });
  }, [updateConversation, toast]);

  // Get conversation by ID
  const getConversation = useCallback((id: string) => {
    return conversations.find(conv => conv.id === id);
  }, [conversations]);

  // Generate title from first message
  const generateTitle = useCallback((firstMessage: string) => {
    const words = firstMessage.trim().split(' ');
    const title = words.slice(0, 6).join(' ');
    return title.length > 50 ? title.slice(0, 47) + '...' : title;
  }, []);

  // Calculate total usage
  const getTotalUsage = useCallback(() => {
    let totalTokens = 0;
    let totalCost = 0;

    conversations.forEach(conv => {
      conv.messages?.forEach(msg => {
        totalTokens += msg.tokens || 0;
        totalCost += msg.cost_usd || 0;
      });
    });

    return { totalTokens, totalCost };
  }, [conversations]);

  // Clear all conversations
  const clearAllConversations = useCallback(() => {
    setConversations([]);
    saveConversations([]);
    toast({
      title: "Success",
      description: "All conversations cleared successfully",
    });
  }, [saveConversations, toast]);

  // Load conversations on mount
  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  return {
    conversations,
    isLoading,
    createConversation,
    updateConversation,
    deleteConversation,
    renameConversation,
    getConversation,
    generateTitle,
    getTotalUsage,
    clearAllConversations,
    loadConversations,
  };
}
