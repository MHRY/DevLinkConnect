import { useState, useEffect, useRef, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Lightbulb, Code, FileText, Palette, Settings, AlertTriangle, Zap } from "lucide-react";
import { ChatMessage } from "@/components/ChatMessage";
import { ChatInput } from "@/components/ChatInput";
import { ModelSelector } from "@/components/ModelSelector";
import { useChat } from "@/hooks/useChat";
import { useConversations } from "@/hooks/useConversations";
import type { Conversation, ModelInfo } from "@/types/chat";
import { cn } from "@/lib/utils";

export default function ChatPage() {
  const [selectedModel, setSelectedModel] = useState("gpt-4o-mini");
  const [temperature, setTemperature] = useState(0.7);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [isLoadingModels, setIsLoadingModels] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [isDarkTheme, setIsDarkTheme] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  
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
    clearAllConversations,
  } = useConversations();

  // Apply theme to body
  useEffect(() => {
    if (isDarkTheme) {
      document.body.classList.add('dark');
      document.body.classList.remove('light');
    } else {
      document.body.classList.add('light');
      document.body.classList.remove('dark');
    }
  }, [isDarkTheme]);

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

  const handleNewConversation = () => {
    const conversation = createConversation("New Chat", selectedModel, temperature);
    setActiveConversationId(conversation.id);
    clearMessages();
  };

  const handleConversationSelect = (conversation: Conversation) => {
    setActiveConversationId(conversation.id);
    setSelectedModel(conversation.model);
    setTemperature(conversation.temperature / 10); // Convert from stored format
    loadConversation(conversation.messages || []);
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

    await sendMessage(content, conversationId, selectedModel, temperature);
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

  const handleClearAllConversations = () => {
    clearAllConversations();
    setActiveConversationId(null);
    clearMessages();
    setShowClearConfirm(false);
    setShowSettings(false);
  };

  // Memoize total usage to avoid recalculating on every render
  const totalUsage = useMemo(() => getTotalUsage(), [conversations]);
  const { totalTokens, totalCost } = totalUsage;
  
  const formatCost = (microDollars: number) => {
    const dollars = microDollars / 1_000_000;
    if (dollars < 0.01) {
      return `≈$${dollars.toFixed(4)}`;
    }
    return `$${dollars.toFixed(2)}`;
  };

  return (
    <div className={cn(
      "flex flex-col h-screen transition-colors duration-200",
      isDarkTheme 
        ? "bg-gray-900 text-white" 
        : "bg-white text-gray-900"
    )}>
      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Top Controls Bar */}
        <div className={cn(
          "border-b p-4 transition-colors duration-200",
          isDarkTheme 
            ? "bg-gray-800 border-gray-700" 
            : "bg-white border-gray-200"
        )}>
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
                <label className={cn(
                  "text-sm transition-colors duration-200",
                  isDarkTheme ? "text-gray-300" : "text-gray-600"
                )}>
                  Temperature:
                </label>
                <Slider
                  value={[temperature]}
                  onValueChange={(value) => setTemperature(value[0])}
                  max={2}
                  min={0}
                  step={0.1}
                  className="w-20"
                  data-testid="slider-temperature"
                />
                <span className={cn(
                  "text-sm min-w-0 w-8 transition-colors duration-200",
                  isDarkTheme ? "text-gray-300" : "text-gray-700"
                )} data-testid="text-temperature">
                  {temperature.toFixed(1)}
                </span>
              </div>
            </div>

            {/* Right Controls */}
            <div className="flex items-center space-x-3">
              {/* Token Usage */}
              <div className="flex items-center space-x-2 text-sm">
                <Badge 
                  variant="secondary" 
                  className={cn(
                    "transition-colors duration-200",
                    isDarkTheme ? "bg-gray-700 text-gray-300" : "bg-gray-100 text-gray-700"
                  )} 
                  data-testid="badge-current-tokens"
                >
                  Tokens: {currentTokens}
                </Badge>
                <Badge 
                  variant="secondary" 
                  className={cn(
                    "transition-colors duration-200",
                    isDarkTheme ? "bg-gray-700 text-gray-300" : "bg-gray-100 text-gray-700"
                  )} 
                  data-testid="badge-current-cost"
                >
                  Cost: {formatCost(currentCost)}
                </Badge>
              </div>

              {/* Theme Toggle */}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsDarkTheme(!isDarkTheme)}
                className={cn(
                  "transition-colors duration-200",
                  isDarkTheme ? "text-gray-300 hover:bg-gray-700" : "text-gray-600 hover:bg-gray-100"
                )}
              >
                {isDarkTheme ? "☀️" : "🌙"}
              </Button>

              {/* Settings Button */}
              <div className="relative">
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn(
                    "p-2 h-8 w-8 transition-colors duration-200",
                    isDarkTheme 
                      ? "hover:bg-gray-700 text-gray-300" 
                      : "hover:bg-gray-100 text-gray-600"
                  )}
                  onClick={() => setShowSettings(!showSettings)}
                  data-testid="button-settings"
                >
                  <Settings className="w-4 h-4" />
                </Button>

                {/* Settings Dropdown */}
                {showSettings && (
                  <div className={cn(
                    "absolute right-0 top-full mt-2 w-64 border rounded-lg shadow-lg z-50 transition-colors duration-200",
                    isDarkTheme 
                      ? "bg-gray-800 border-gray-700" 
                      : "bg-white border-gray-200"
                  )}>
                    <div className="p-4 space-y-4">
                      {/* Theme Settings */}
                      <div>
                        <h3 className={cn(
                          "text-sm font-medium mb-2 transition-colors duration-200",
                          isDarkTheme ? "text-white" : "text-gray-900"
                        )}>
                          Theme
                        </h3>
                        <div className="space-y-2">
                          <label className="flex items-center space-x-2">
                            <input 
                              type="radio" 
                              name="theme" 
                              value="light" 
                              checked={!isDarkTheme}
                              onChange={() => setIsDarkTheme(false)}
                              className="text-orange-600" 
                            />
                            <span className={cn(
                              "text-sm transition-colors duration-200",
                              isDarkTheme ? "text-gray-300" : "text-gray-700"
                            )}>
                              Light
                            </span>
                          </label>
                          <label className="flex items-center space-x-2">
                            <input 
                              type="radio" 
                              name="theme" 
                              value="dark" 
                              checked={isDarkTheme}
                              onChange={() => setIsDarkTheme(true)}
                              className="text-orange-600" 
                            />
                            <span className={cn(
                              "text-sm transition-colors duration-200",
                              isDarkTheme ? "text-gray-300" : "text-gray-700"
                            )}>
                              Dark
                            </span>
                          </label>
                        </div>
                      </div>

                      {/* Usage Stats */}
                      <div>
                        <h3 className={cn(
                          "text-sm font-medium mb-2 transition-colors duration-200",
                          isDarkTheme ? "text-white" : "text-gray-900"
                        )}>
                          Usage
                        </h3>
                        <div className="space-y-2 text-sm">
                          <div className={cn(
                            "flex justify-between transition-colors duration-200",
                            isDarkTheme ? "text-gray-300" : "text-gray-600"
                          )}>
                            <span>Total Tokens:</span>
                            <span>{totalTokens.toLocaleString()}</span>
                          </div>
                          <div className={cn(
                            "flex justify-between transition-colors duration-200",
                            isDarkTheme ? "text-gray-300" : "text-gray-600"
                          )}>
                            <span>Total Cost:</span>
                            <span>{formatCost(Number(totalCost))}</span>
                          </div>
                        </div>
                      </div>

                      {/* Clear All Conversations */}
                      <div>
                        <Button
                          variant="outline"
                          onClick={() => setShowClearConfirm(true)}
                          className={cn(
                            "w-full transition-colors duration-200",
                            isDarkTheme 
                              ? "border-red-500 text-red-400 hover:bg-red-500/10" 
                              : "border-red-300 text-red-600 hover:bg-red-50"
                          )}
                        >
                          Clear All Conversations
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Chat Content */}
        <ScrollArea className="flex-1 p-4">
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Welcome Screen - Show when no messages */}
            {messages.length === 0 && !isStreaming && (
              <div className="text-center py-12">
                {/* Robot Icon */}
                <div className="w-24 h-24 mx-auto mb-6">
                  <div className="w-full h-full bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white text-4xl">
                    🤖
                  </div>
                </div>
                
                <h1 className={cn(
                  "text-4xl font-bold mb-4 transition-colors duration-200",
                  isDarkTheme ? "text-white" : "text-gray-900"
                )}>
                  Welcome to AI Chat Assistant
                </h1>
                
                <p className={cn(
                  "text-xl mb-8 transition-colors duration-200",
                  isDarkTheme ? "text-gray-300" : "text-gray-600"
                )}>
                  Start a conversation with your AI assistant.
                </p>

                {/* Suggestion Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl mx-auto">
                  <Button
                    variant="outline"
                    className={cn(
                      "p-4 h-auto text-left transition-colors duration-200",
                      isDarkTheme 
                        ? "bg-gray-800 hover:bg-gray-700 border-gray-700 hover:border-orange-500" 
                        : "bg-white hover:bg-gray-50 border-gray-200 hover:border-orange-300"
                    )}
                    onClick={() => handlePromptSuggestion("Explain quantum computing in simple terms")}
                    data-testid="button-prompt-concept"
                  >
                    <div className="flex items-start space-x-3">
                      <Lightbulb className="w-5 h-5 text-orange-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <div className={cn(
                          "font-medium mb-1 transition-colors duration-200",
                          isDarkTheme ? "text-white" : "text-gray-900"
                        )}>
                          💡 Explain a concept
                        </div>
                        <div className={cn(
                          "text-sm transition-colors duration-200",
                          isDarkTheme ? "text-gray-400" : "text-gray-600"
                        )}>
                          Break down complex topics
                        </div>
                      </div>
                    </div>
                  </Button>
                  
                  <Button
                    variant="outline"
                    className={cn(
                      "p-4 h-auto text-left transition-colors duration-200",
                      isDarkTheme 
                        ? "bg-gray-800 hover:bg-gray-700 border-gray-700 hover:border-orange-500" 
                        : "bg-white hover:bg-gray-50 border-gray-200 hover:border-orange-300"
                    )}
                    onClick={() => handlePromptSuggestion("Debug this JavaScript code: function add(a, b) { return a + b; } console.log(add(2, '3'));")}
                    data-testid="button-prompt-debug"
                  >
                    <div className="flex items-start space-x-3">
                      <Code className="w-5 h-5 text-orange-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <div className={cn(
                          "font-medium mb-1 transition-colors duration-200",
                          isDarkTheme ? "text-white" : "text-gray-900"
                        )}>
                          🔧 Debug code
                        </div>
                        <div className={cn(
                          "text-sm transition-colors duration-200",
                          isDarkTheme ? "text-gray-400" : "text-gray-600"
                        )}>
                          Find and fix issues
                        </div>
                      </div>
                    </div>
                  </Button>
                  
                  <Button
                    variant="outline"
                    className={cn(
                      "p-4 h-auto text-left transition-colors duration-200",
                      isDarkTheme 
                        ? "bg-gray-800 hover:bg-gray-700 border-gray-700 hover:border-orange-500" 
                        : "bg-white hover:bg-gray-50 border-gray-200 hover:border-orange-300"
                    )}
                    onClick={() => handlePromptSuggestion("Write a professional email to schedule a meeting with a client")}
                    data-testid="button-prompt-write"
                  >
                    <div className="flex items-start space-x-3">
                      <FileText className="w-5 h-5 text-orange-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <div className={cn(
                          "font-medium mb-1 transition-colors duration-200",
                          isDarkTheme ? "text-white" : "text-gray-900"
                        )}>
                          ✍️ Write content
                        </div>
                        <div className={cn(
                          "text-sm transition-colors duration-200",
                          isDarkTheme ? "text-gray-400" : "text-gray-600"
                        )}>
                          Create articles, emails, and more
                        </div>
                      </div>
                    </div>
                  </Button>
                  
                  <Button
                    variant="outline"
                    className={cn(
                      "p-4 h-auto text-left transition-colors duration-200",
                      isDarkTheme 
                        ? "bg-gray-800 hover:bg-gray-700 border-gray-700 hover:border-orange-500" 
                        : "bg-white hover:bg-gray-50 border-gray-200 hover:border-orange-300"
                    )}
                    onClick={() => handlePromptSuggestion("Give me 10 creative ideas for a mobile app that helps with productivity")}
                    data-testid="button-prompt-creative"
                  >
                    <div className="flex items-start space-x-3">
                      <Palette className="w-5 h-5 text-orange-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <div className={cn(
                          "font-medium mb-1 transition-colors duration-200",
                          isDarkTheme ? "text-white" : "text-gray-900"
                        )}>
                          🎨 Creative ideas
                        </div>
                        <div className={cn(
                          "text-sm transition-colors duration-200",
                          isDarkTheme ? "text-gray-400" : "text-gray-600"
                        )}>
                          Brainstorm and innovate
                        </div>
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
                isDarkTheme={isDarkTheme}
              />
            ))}

            {/* Streaming Message */}
            {isStreaming && streamingContent && (
              <div className="flex justify-start">
                <div className={cn(
                  "max-w-3xl rounded-lg p-4 transition-colors duration-200",
                  isDarkTheme ? "bg-gray-700" : "bg-gray-100"
                )} data-testid="streaming-message">
                  <div className="prose-chat">
                    <div className="whitespace-pre-wrap">
                      {streamingContent}
                      <div className="streaming-cursor"></div>
                    </div>
                  </div>
                  <div className={cn(
                    "mt-3 pt-3 border-t transition-colors duration-200",
                    isDarkTheme ? "border-gray-600" : "border-gray-200"
                  )}>
                    <Button
                      size="sm"
                      className="bg-red-600 hover:bg-red-700 text-xs text-white"
                      onClick={stopGeneration}
                      data-testid="button-stop-streaming"
                    >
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
          isDarkTheme={isDarkTheme}
        />
      </div>

      {/* Clear All Conversations Confirmation Dialog */}
      {showClearConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className={cn(
            "max-w-md w-full mx-4 p-6 rounded-lg shadow-xl transition-colors duration-200",
            isDarkTheme ? "bg-gray-800 border border-gray-700" : "bg-white border border-gray-200"
          )}>
            <div className="flex items-center space-x-3 mb-4">
              <AlertTriangle className="w-6 h-6 text-red-500" />
              <h3 className={cn(
                "text-lg font-semibold transition-colors duration-200",
                isDarkTheme ? "text-white" : "text-gray-900"
              )}>
                Clear All Conversations
              </h3>
            </div>
            
            <p className={cn(
              "mb-6 transition-colors duration-200",
              isDarkTheme ? "text-gray-300" : "text-gray-600"
            )}>
              This action will permanently delete all your conversations and chat history. 
              <strong className="text-red-600"> This cannot be undone.</strong>
            </p>
            
            <div className="flex space-x-3">
              <Button
                variant="outline"
                onClick={() => setShowClearConfirm(false)}
                className={cn(
                  "flex-1 transition-colors duration-200",
                  isDarkTheme 
                    ? "border-gray-600 text-gray-300 hover:bg-gray-700" 
                    : "border-gray-300 text-gray-700 hover:bg-gray-50"
                )}
              >
                Cancel
              </Button>
              <Button
                onClick={handleClearAllConversations}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
              >
                Clear All
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
