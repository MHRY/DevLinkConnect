# AI Chat Assistant

A production-ready ChatGPT-style web application with streaming responses, token cost tracking, and conversation management. Built with React, Express, and OpenAI API integration.

## Features

### Core Functionality
- 🔄 **Real-time streaming responses** using Server-Sent Events (SSE)
- 🤖 **Multiple AI models** with availability checking (GPT-4o, GPT-4o Mini, o3-mini, o1-mini)
- 💰 **Token usage tracking** and cost estimation per message/conversation
- 💬 **Conversation management** (create, rename, delete, persist in localStorage)
- ⚙️ **Configurable settings** (model selection, temperature slider, system prompts)
- 🛑 **Stop generation** functionality with AbortController

### User Experience
- 📱 **Responsive design** with mobile-safe sidebar navigation
- 🎨 **Dark theme** ChatGPT-inspired interface
- 📋 **Message actions** (copy, delete) with hover controls
- ⬇️ **Auto-scroll** and smooth animations
- 🚀 **Welcome screen** with prompt suggestions
- ⌨️ **Keyboard shortcuts** (Enter to send, Shift+Enter for new line)

### Technical Features
- 🔒 **Secure API key handling** (server-side only)
- 🔄 **Error handling** with retry mechanisms and user-friendly messages
- 📊 **Token estimation** using tiktoken when API doesn't provide usage data
- 💾 **Local storage** persistence for conversations
- 🎯 **TypeScript** end-to-end implementation
- 🧪 **Comprehensive testing** with data-testid attributes

## Tech Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for fast development and building
- **Tailwind CSS** for styling
- **Shadcn/ui** components
- **TanStack Query** for state management
- **Wouter** for client-side routing

### Backend
- **Express.js** with TypeScript
- **OpenAI Node SDK** for API integration
- **Server-Sent Events** for streaming
- **In-memory storage** (easily replaceable with database)
- **@dqbd/tiktoken** for token estimation

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd ai-chat-assistant
   ```

2. **Install dependencies**
   ```bash
   npm install
   