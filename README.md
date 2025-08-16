# DevLinkConnect - AI Chat Assistant

A ChatGPT-style web application built with React, TypeScript, and Node.js, featuring streaming chat, TTS capabilities, and comprehensive usage tracking.

## Features

### 🤖 **AI Chat**
- **Streaming Responses**: Real-time token streaming with OpenAI's latest models
- **Model Selection**: Dynamic model fetching with categorized selection (GPT-4o, Reasoning, TTS, etc.)
- **Temperature Control**: Adjustable creativity settings
- **System Prompts**: Customizable conversation context per chat
- **Conversation History**: Persistent chat sessions with searchable history

### 🔊 **Text-to-Speech (TTS)**
- **Multiple Voices**: 6 different voice options (Alloy, Echo, Fable, Onyx, Nova, Shimmer)
- **Audio Download**: Save assistant responses as MP3 files
- **Voice Preview**: Test different voices before generating
- **Cost Tracking**: TTS usage included in usage analytics

### 🔐 **Authentication & Security**
- **User Registration**: Email + password authentication
- **JWT Sessions**: Secure, httpOnly cookies
- **API Key Protection**: OpenAI API key never exposed to client
- **Per-User Isolation**: Complete data separation between users

### 📊 **Usage Analytics**
- **Token Tracking**: Real-time token usage per conversation
- **Cost Estimation**: Accurate cost calculation based on OpenAI pricing
- **Usage Dashboard**: Monthly summaries with model breakdowns
- **CSV Export**: Download usage data for analysis

### 🎨 **Modern UI/UX**
- **Dark Theme**: ChatGPT-inspired dark interface
- **Responsive Design**: Mobile-first design with touch support
- **Keyboard Shortcuts**: Power user navigation
- **Accessibility**: Screen reader support and keyboard navigation

## Tech Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for fast development and building
- **TailwindCSS** for styling
- **Radix UI** for accessible components
- **React Query** for server state management

### Backend
- **Node.js** with Express
- **TypeScript** for type safety
- **SQLite** with better-sqlite3 for data persistence
- **JWT** for authentication
- **OpenAI SDK** for AI interactions

### Infrastructure
- **Replit** ready with proper configuration
- **SQLite** database (file-based, no external dependencies)
- **Compression** disabled for streaming routes
- **CORS** configured for development and production

## Quick Start

### 1. Clone and Install

```bash
git clone <repository-url>
cd DevLinkConnect
npm install
```

### 2. Environment Setup

Copy `env.example` to `.env` and configure:

```bash
cp env.example .env
```

Edit `.env` with your values:

```env
OPENAI_API_KEY=sk-your-actual-openai-api-key
JWT_SECRET=your-super-secret-jwt-key
PORT=5000
NODE_ENV=development
```

### 3. Database Setup

The database will be created automatically on first run. For manual setup:

```bash
npm run db:push
```

### 4. Start Development

```bash
npm run dev
```

The app will be available at `http://localhost:5000`

### 5. Production Build

```bash
npm run build
npm start
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Current user info

### Chat
- `POST /api/chat` - Streaming chat completion (SSE)
- `GET /api/conversations` - List user conversations
- `POST /api/conversations` - Create new conversation
- `GET /api/conversations/:id` - Get conversation with messages
- `PATCH /api/conversations/:id` - Update conversation
- `DELETE /api/conversations/:id` - Delete conversation

### Models & Capabilities
- `GET /api/capabilities/models` - Available OpenAI models with capabilities
- `POST /api/tts` - Generate speech from text
- `GET /api/tts/voices` - Available TTS voices

### Usage & Analytics
- `GET /api/usage/summary` - User usage summary (current month)

## Database Schema

The application uses SQLite with the following tables:

- **users**: User accounts and authentication
- **sessions**: JWT session management
- **conversations**: Chat conversations with metadata
- **messages**: Individual chat messages with token/cost data
- **usage_ledger**: Detailed usage tracking for analytics

## Configuration

### Model Pricing

Edit `server/pricing.ts` to update model costs and capabilities:

```typescript
export const MODEL_PRICING: Record<string, ModelPricing> = {
  'gpt-4o-mini': {
    inputCostPer1M: 0.15,    // $0.15 per 1M input tokens
    outputCostPer1M: 0.60,   // $0.60 per 1M output tokens
    category: 'gpt4',
    supports_chat: true,
    supports_vision: true,
    supports_tts: false,
  },
  // ... more models
};
```

### TTS Configuration

TTS settings in `server/ttsService.ts`:

- **Voice Options**: 6 OpenAI voices
- **Model Selection**: tts-1 (standard) or tts-1-hd (high quality)
- **File Cleanup**: Automatic cleanup after 7 days
- **Cost Tracking**: Per-character pricing

## Development

### Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run check` - TypeScript type checking
- `npm run db:push` - Update database schema

### Project Structure

```
DevLinkConnect/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/    # UI components
│   │   ├── hooks/         # Custom React hooks
│   │   ├── pages/         # Page components
│   │   ├── services/      # API services
│   │   └── types/         # TypeScript types
├── server/                 # Node.js backend
│   ├── services/          # Business logic services
│   ├── routes.ts          # API route definitions
│   ├── auth.ts            # Authentication logic
│   └── database.ts        # Database setup
├── shared/                 # Shared types and schemas
└── data/                   # SQLite database files
```

## Security Features

- **API Key Protection**: OpenAI key never exposed to client
- **JWT Security**: httpOnly cookies with secure flags
- **Input Validation**: Zod schemas for all API inputs
- **Rate Limiting**: Built-in request throttling
- **SQL Injection Protection**: Parameterized queries with better-sqlite3

## Performance Optimizations

- **Streaming Responses**: Real-time token delivery
- **Database Indexing**: Optimized queries with proper indexes
- **Compression**: Disabled for streaming routes
- **Caching**: Model list caching with TTL
- **Connection Pooling**: Efficient database connections

## Troubleshooting

### Common Issues

1. **Streaming Not Working**
   - Check that compression is disabled for `/api/chat`
   - Verify OpenAI API key is valid
   - Check browser console for errors

2. **Database Errors**
   - Ensure `/data` directory exists and is writable
   - Check file permissions on `app.db`
   - Run `npm run db:push` to update schema

3. **Authentication Issues**
   - Verify JWT_SECRET is set
   - Check cookie settings in browser
   - Clear browser cookies and try again

### Logs

Server logs include:
- API request/response details
- Database operations
- OpenAI API interactions
- Error stack traces

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For issues and questions:
1. Check the troubleshooting section
2. Review server logs
3. Open a GitHub issue with details

---

**Built with ❤️ for AI-powered conversations**
   