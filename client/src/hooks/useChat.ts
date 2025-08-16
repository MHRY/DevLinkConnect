import { useState, useCallback, useRef } from "react";
import { ChatApi } from "@/services/chatApi";
import type { ChatMessage, StreamChunk } from "@/types/chat";
import { useToast } from "@/hooks/use-toast";

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [currentTokens, setCurrentTokens] = useState(0);
  const [currentCost, setCurrentCost] = useState(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const { toast } = useToast();

  const formatCost = useCallback((microDollars: number) => {
    const dollars = microDollars / 1_000_000;
    if (dollars < 0.01) {
      return `≈$${dollars.toFixed(4)}`;
    }
    return `$${dollars.toFixed(2)}`;
  }, []);

  const sendMessage = useCallback(async (
    content: string,
    conversationId: string,
    model: string,
    temperature: number,
    systemPrompt?: string
  ) => {
    if (isStreaming) return;

    // Add user message
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content,
      created_at: Math.floor(Date.now() / 1000),
    };

    setMessages(prev => [...prev, userMessage]);
    setIsStreaming(true);
    setStreamingContent("");

    // Prepare messages for API
    const apiMessages = [...messages, userMessage].map(msg => ({
      role: msg.role,
      content: msg.content,
    }));

    // Create abort controller
    abortControllerRef.current = new AbortController();

    try {
      let fullContent = '';
      let assistantTokens = 0;
      let assistantCost = 0;

      await ChatApi.streamChat({
        conversationId,
        messages: apiMessages,
        model,
        temperature,
        systemPrompt,
        stream: true,
      }, (chunk: StreamChunk) => {
        console.log('Received chunk:', chunk); // Debug logging
        
        if (chunk.type === 'token' && chunk.content) {
          fullContent += chunk.content;
          setStreamingContent(fullContent);
        } else if (chunk.type === 'done' && chunk.usage) {
          assistantTokens = chunk.usage.completion_tokens;
          assistantCost = chunk.usage.completion_cost;
          setCurrentTokens(chunk.usage.total_tokens);
          setCurrentCost(chunk.usage.total_cost);

          // Add assistant message
          const assistantMessage: ChatMessage = {
            id: `assistant-${Date.now()}`,
            role: 'assistant',
            content: fullContent,
            tokens: assistantTokens,
            cost_usd: assistantCost,
            created_at: Math.floor(Date.now() / 1000),
          };

          setMessages(prev => [...prev, assistantMessage]);
          setIsStreaming(false);
          setStreamingContent("");
        } else if (chunk.type === 'error') {
          console.error('Stream error:', chunk.error);
          toast({
            title: "Error",
            description: chunk.error || "An error occurred during streaming",
            variant: "destructive",
          });
          setIsStreaming(false);
          setStreamingContent("");
        } else if (chunk.type === 'aborted') {
          console.log('Stream aborted');
          setIsStreaming(false);
          setStreamingContent("");
        }
      }, abortControllerRef.current);

    } catch (error: any) {
      console.error('Chat error:', error);
      if (error.name !== 'AbortError') {
        toast({
          title: "Error",
          description: error.message || "Failed to send message",
          variant: "destructive",
        });
      }
      setIsStreaming(false);
      setStreamingContent("");
    }
  }, [messages, isStreaming, toast]);

  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
    setStreamingContent("");
  }, []);

  const loadConversation = useCallback((conversationMessages: ChatMessage[]) => {
    setMessages(conversationMessages);
    setStreamingContent("");
    setIsStreaming(false);
    
    // Calculate total tokens and cost
    const totalTokens = conversationMessages.reduce((sum, msg) => sum + (msg.tokens || 0), 0);
    const totalCost = conversationMessages.reduce((sum, msg) => sum + (msg.cost || 0), 0);
    setCurrentTokens(totalTokens);
    setCurrentCost(totalCost);
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
    setStreamingContent("");
    setIsStreaming(false);
    setCurrentTokens(0);
    setCurrentCost(0);
  }, []);

  const deleteMessage = useCallback(async (messageId: string) => {
    try {
      await ChatApi.deleteMessage(messageId);
      setMessages(prev => prev.filter(msg => msg.id !== messageId));
      toast({
        title: "Success",
        description: "Message deleted successfully",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete message",
        variant: "destructive",
      });
    }
  }, [toast]);

  const copyMessage = useCallback(async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      toast({
        title: "Success",
        description: "Message copied to clipboard",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to copy message",
        variant: "destructive",
      });
    }
  }, [toast]);

  return {
    messages,
    isStreaming,
    streamingContent,
    currentTokens,
    currentCost: formatCost(currentCost),
    sendMessage,
    stopGeneration,
    loadConversation,
    clearMessages,
    deleteMessage,
    copyMessage,
  };
}
