# Overview

A production-ready ChatGPT-style web application built with React and Express. Features real-time streaming responses using Server-Sent Events, multiple AI model support with availability checking, token usage tracking with cost estimation, conversation management with localStorage persistence, and a responsive dark-themed interface. The application provides a complete chat experience with system prompt configuration, temperature controls, message actions, and mobile-optimized navigation.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **React 18** with TypeScript for component-based UI development
- **Vite** for fast development server and optimized builds
- **Tailwind CSS** with custom ChatGPT-inspired dark theme styling
- **Shadcn/ui** component library for consistent UI elements
- **TanStack Query** for server state management and caching
- **Wouter** for lightweight client-side routing
- Component structure separates chat interface, sidebar navigation, and reusable UI elements
- Custom hooks (useChat, useConversations) encapsulate business logic
- Local storage persistence for conversation history and user preferences

## Backend Architecture
- **Express.js** server with TypeScript for API endpoints
- **Server-Sent Events (SSE)** implementation for real-time message streaming
- Service-oriented architecture with separate services for OpenAI integration, conversation management, and token cost calculation
- In-memory storage abstraction with interface for easy database migration
- AbortController support for canceling streaming requests
- Middleware for API key validation and request logging

## Data Storage
- **In-memory storage** for current implementation using Map-based storage classes
- **Drizzle ORM** configured for PostgreSQL database migration path
- **localStorage** for client-side conversation persistence
- Database schema defined for conversations and messages with proper relationships
- Storage interface allows seamless transition from in-memory to database persistence

## AI Integration
- **OpenAI Node SDK** for API communication with proper error handling
- Support for multiple models: GPT-4o, GPT-4o Mini, o3-mini, o1-mini
- Model availability checking and graceful fallbacks
- **tiktoken** library for accurate token estimation when API doesn't provide usage data
- Temperature controls and system prompt customization
- Cost calculation using current OpenAI pricing tiers

# External Dependencies

## AI Services
- **OpenAI API** for chat completions with streaming support
- Model availability verification and dynamic model selection
- Token usage tracking and cost estimation per conversation

## UI Libraries
- **Radix UI** primitives for accessible component foundation
- **Tailwind CSS** for utility-first styling approach
- **Lucide React** for consistent icon library
- **class-variance-authority** for component variant management

## Development Tools
- **Vite** development server with HMR and build optimization
- **TypeScript** for end-to-end type safety
- **ESBuild** for fast server-side bundling in production
- **PostCSS** with Autoprefixer for CSS processing

## Data Management
- **Drizzle ORM** with PostgreSQL adapter ready for database integration
- **Zod** schemas for runtime type validation
- **@neondatabase/serverless** for serverless PostgreSQL connection
- **connect-pg-simple** for session management when database is implemented