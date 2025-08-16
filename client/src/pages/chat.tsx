import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Menu, Lightbulb, Code, FileText, Palette } from "lucide-react";
import { Sidebar } from "@/components/Sidebar";
import { ChatMessage } from "@/components/ChatMessage";
import { ChatInput } from "@/components/ChatInput";
import { ModelSelector } from "@/components/ModelSelector";
import { SystemPromptEditor } from "@/components/SystemPromptEditor";
import { useChat } from "@/hooks/useChat";
import { useConversations } from "@/hooks/useConversations";
import { useIsMobile } from "@/hooks/use-mobile";
import type { Conversation, ModelInfo } from "@/types/chat";
import { cn } from "@/lib/utils";

export default function ChatPage() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [selectedModel, setSelectedModel] = useState("gpt-4o-mini");
  const [temperature, setTemperature] = useState(0.7);
  const [systemPrompt, setSystemPrompt] = useState("You are a helpful assistant.");
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [isLoadingModels, setIsLoadingModels] = useState(true);
  
  const isMobile = useIsMobile();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const {
    messages,
    isStreaming,
    streamingContent,
    currentTokens,
    currentCost,
    sendMessage,
    stopGeneration,
    loadConversation,
    clearMessages,
    deleteMessage,
    copyMessage,
  } = useChat();

  const {
    conversations,
    isLoading,
    createConversation,
    deleteConversation,
    renameConversation,
    getConversation,
    generateTitle,
    getTotalUsage,
  } = useConversations();

  // Fetch available models
  useEffect(() => {
    const fetchModels = async () => {
      try {
        const response = await fetch('/api/capabilities/models');
        if (response.ok) {
          const data = await response.json();
          setModels(data.models);
          
          // Set default model to first available chat model
          const firstChatModel = data.models.find((m: ModelInfo) => m.available && m.supports_chat);
          if (firstChatModel) {
            setSelectedModel(firstChatModel.id);
          }
        }
      } catch (error) {
        console.error('Failed to fetch models:', error);
        // Fallback to default models
        setModels([
          {
            id: 'gpt-4o-mini',
            name: 'GPT-4o Mini',
            category: 'gpt4',
            supports_chat: true,
            supports_vision: true,
            supports_tts: false,
            available: true,
            pricing: { input_cost_per_1m: 0.15, output_cost_per_1m: 0.60 }
          }
        ]);
      } finally {
        setIsLoadingModels(false);
      }
    };

    fetchModels();
  }, []);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingContent]);

  // Close sidebar on mobile
  useEffect(() => {
    if (isMobile) {
      setSidebarOpen(false);
    }
  }, [isMobile]);

  const handleNewConversation = () => {
    const conversation = createConversation("New Chat", selectedModel, temperature);
    setActiveConversationId(conversation.id);
    clearMessages();
    if (isMobile) setSidebarOpen(false);
  };

  const handleConversationSelect = (conversation: Conversation) => {
    setActiveConversationId(conversation.id);
    setSelectedModel(conversation.model);
    setTemperature(conversation.temperature / 10); // Convert from stored format
    setSystemPrompt(conversation.system_prompt || "You are a helpful assistant.");
    loadConversation(conversation.messages || []);
    if (isMobile) setSidebarOpen(false);
  };

  const handleSendMessage = async (content: string) => {
    let conversationId = activeConversationId;

    // Create new conversation if none active
    if (!conversationId) {
      const title = generateTitle(content);
      const conversation = createConversation(title, selectedModel, temperature);
      conversationId = conversation.id;
      setActiveConversationId(conversationId);
    }

    await sendMessage(content, conversationId, selectedModel, temperature, systemPrompt);
  };

  const handleDeleteConversation = (id: string) => {
    deleteConversation(id);
    if (activeConversationId === id) {
      setActiveConversationId(null);
      clearMessages();
    }
  };

  const handlePromptSuggestion = (prompt: string) => {
    handleSendMessage(prompt);
  };

  const { totalTokens, totalCost } = getTotalUsage();
  const formatCost = (microDollars: number) => {
    const dollars = microDollars / 1_000_000;
    if (dollars < 0.01) {
      return `≈$${dollars.toFixed(4)}`;
    }
    return `$${dollars.toFixed(2)}`;
  };

  return (
    <div className="flex h-screen bg-[--chat-bg] text-white">
      {/* Mobile Menu Button */}
      {isMobile && (
        <Button
          variant="ghost"
          size="sm"
          className="fixed top-4 left-4 z-50 bg-gray-800 hover:bg-gray-700"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          data-testid="button-toggle-sidebar-mobile"
        >
          <Menu className="w-4 h-4" />
        </Button>
      )}

      {/* Sidebar */}
      <div className={cn(
        "transition-transform duration-300 ease-in-out",
        isMobile && !sidebarOpen && "-translate-x-full absolute z-40 h-full"
      )}>
        <Sidebar
          conversations={conversations}
          activeConversationId={activeConversationId}
          onConversationSelect={handleConversationSelect}
          onNewConversation={handleNewConversation}
          onDeleteConversation={handleDeleteConversation}
          onRenameConversation={renameConversation}
          totalTokens={totalTokens}
          totalCost={formatCost(totalCost)}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Top Controls Bar */}
        <div className="bg-gray-800 border-b border-gray-700 p-4">
          <div className="flex items-center justify-between">
            {/* Left Controls */}
            <div className="flex items-center space-x-4">
              {/* Model Selector */}
              <ModelSelector
                models={models}
                selectedModel={selectedModel}
                onModelChange={setSelectedModel}
                className="w-40"
              />

              {/* Temperature Slider */}
              <div className="flex items-center space-x-2">
                <label className="text-sm text-gray-400">Temperature:</label>
                <Slider
                  value={[temperature]}
                  onValueChange={(value) => setTemperature(value[0])}
                  max={2}
                  min={0}
                  step={0.1}
                  className="w-20"
                  data-testid="slider-temperature"
                />
                <span className="text-sm text-gray-300 min-w-0 w-8" data-testid="text-temperature">
                  {temperature.toFixed(1)}
                </span>
              </div>
            </div>

            {/* Right Controls */}
            <div className="flex items-center space-x-3">
              {/* Token Usage */}
              <div className="flex items-center space-x-2 text-sm">
                <Badge variant="secondary" className="bg-gray-700" data-testid="badge-current-tokens">
                  Tokens: {currentTokens}
                </Badge>
                <Badge variant="secondary" className="bg-gray-700" data-testid="badge-current-cost">
                  Cost: {currentCost}
                </Badge>
              </div>

              {/* System Prompt Toggle */}
              <SystemPromptEditor
                systemPrompt={systemPrompt}
                onSystemPromptChange={setSystemPrompt}
              />
            </div>
          </div>
        </div>

        {/* Chat Messages Area */}
        <ScrollArea className="flex-1 p-4 scrollbar-thin">
          <div className="space-y-4 max-w-4xl mx-auto">
            {/* Welcome Message (Empty State) */}
            {messages.length === 0 && !streamingContent && (
              <div className="text-center py-8" data-testid="welcome-state">
                <div className="text-6xl mb-4">🤖</div>
                <h2 className="text-2xl font-semibold mb-2">Welcome to AI Chat Assistant</h2>
                <p className="text-gray-400 mb-6">Start a conversation with your AI assistant</p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-2xl mx-auto">
                  <Button
                    variant="outline"
                    className="bg-gray-800 hover:bg-gray-700 p-4 h-auto text-left border-gray-700"
                    onClick={() => handlePromptSuggestion("Explain the concept of machine learning in simple terms")}
                    data-testid="button-prompt-explain"
                  >
                    <div className="flex items-start space-x-3">
                      <Lightbulb className="w-5 h-5 text-yellow-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <div className="font-medium mb-1">💡 Explain a concept</div>
                        <div className="text-sm text-gray-400">Break down complex topics</div>
                      </div>
                    </div>
                  </Button>
                  
                  <Button
                    variant="outline"
                    className="bg-gray-800 hover:bg-gray-700 p-4 h-auto text-left border-gray-700"
                    onClick={() => handlePromptSuggestion("Help me debug this JavaScript code: function example() { console.log(x); var x = 5; }")}
                    data-testid="button-prompt-debug"
                  >
                    <div className="flex items-start space-x-3">
                      <Code className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <div className="font-medium mb-1">🔧 Debug code</div>
                        <div className="text-sm text-gray-400">Find and fix issues</div>
                      </div>
                    </div>
                  </Button>
                  
                  <Button
                    variant="outline"
                    className="bg-gray-800 hover:bg-gray-700 p-4 h-auto text-left border-gray-700"
                    onClick={() => handlePromptSuggestion("Write a professional email to request a meeting with a potential client")}
                    data-testid="button-prompt-write"
                  >
                    <div className="flex items-start space-x-3">
                      <FileText className="w-5 h-5 text-blue-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <div className="font-medium mb-1">📝 Write content</div>
                        <div className="text-sm text-gray-400">Create articles, emails, and more</div>
                      </div>
                    </div>
                  </Button>
                  
                  <Button
                    variant="outline"
                    className="bg-gray-800 hover:bg-gray-700 p-4 h-auto text-left border-gray-700"
                    onClick={() => handlePromptSuggestion("Give me 10 creative ideas for a mobile app that helps with productivity")}
                    data-testid="button-prompt-creative"
                  >
                    <div className="flex items-start space-x-3">
                      <Palette className="w-5 h-5 text-purple-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <div className="font-medium mb-1">🎨 Creative ideas</div>
                        <div className="text-sm text-gray-400">Brainstorm and innovate</div>
                      </div>
                    </div>
                  </Button>
                </div>
              </div>
            )}

            {/* Messages */}
            {messages.map((message) => (
              <ChatMessage
                key={message.id}
                message={message}
                onCopy={copyMessage}
                onDelete={deleteMessage}
              />
            ))}

            {/* Streaming Message */}
            {isStreaming && streamingContent && (
              <div className="flex justify-start">
                <div className="max-w-3xl chat-message-assistant rounded-lg p-4" data-testid="streaming-message">
                  <div className="prose-chat">
                    <div className="whitespace-pre-wrap">
                      {streamingContent}
                      <div className="streaming-cursor"></div>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-gray-600">
                    <Button
                      size="sm"
                      className="bg-red-600 hover:bg-red-700 text-xs"
                      onClick={stopGeneration}
                      data-testid="button-stop-streaming"
                    >
                      <Menu className="w-3 h-3 mr-1" />
                      Stop generating
                    </Button>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Input Area */}
        <ChatInput
          onSendMessage={handleSendMessage}
          onStopGeneration={stopGeneration}
          isStreaming={isStreaming}
        />
      </div>

      {/* Mobile Sidebar Overlay */}
      {isMobile && sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30"
          onClick={() => setSidebarOpen(false)}
          data-testid="sidebar-overlay"
        />
      )}
    </div>
  );
}
