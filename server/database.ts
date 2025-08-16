import Database from 'better-sqlite3';
import { randomUUID } from 'crypto';
import path from 'path';

const dbPath = process.env.NODE_ENV === 'production' 
  ? '/data/app.db' 
  : path.join(process.cwd(), 'data', 'app.db');

export const db = new Database(dbPath);

// Enable foreign keys and WAL mode for better performance
db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL');

// Database initialization
export function initializeDatabase() {
  // Users table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )
  `);

  // Sessions table
  db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Conversations table
  db.exec(`
    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT,
      system_prompt TEXT,
      model TEXT NOT NULL DEFAULT 'gpt-4o-mini',
      temperature INTEGER NOT NULL DEFAULT 7,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Messages table
  db.exec(`
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      tokens INTEGER,
      cost_usd REAL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
    )
  `);

  // Usage ledger table
  db.exec(`
    CREATE TABLE IF NOT EXISTS usage_ledger (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      model TEXT NOT NULL,
      prompt_tokens INTEGER DEFAULT 0,
      completion_tokens INTEGER DEFAULT 0,
      total_tokens INTEGER DEFAULT 0,
      cost_usd REAL DEFAULT 0,
      created_at INTEGER NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Create indexes for better performance
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON conversations(user_id);
    CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
    CREATE INDEX IF NOT EXISTS idx_usage_ledger_user_id ON usage_ledger(user_id);
    CREATE INDEX IF NOT EXISTS idx_usage_ledger_created_at ON usage_ledger(created_at);
  `);

  console.log('Database initialized successfully');
  
  // Initialize prepared statements after tables are created
  initializeQueries();
}

// Database queries - initialized after database setup
export let queries: any;

function initializeQueries() {
  queries = {
    // Users
    createUser: db.prepare(`
      INSERT INTO users (id, email, password_hash, created_at)
      VALUES (?, ?, ?, ?)
    `),
  
  getUserByEmail: db.prepare(`
    SELECT * FROM users WHERE email = ?
  `),
  
  getUserById: db.prepare(`
    SELECT * FROM users WHERE id = ?
  `),

  // Sessions
  createSession: db.prepare(`
    INSERT INTO sessions (id, user_id, created_at, expires_at)
    VALUES (?, ?, ?, ?)
  `),
  
  getSession: db.prepare(`
    SELECT s.*, u.email FROM sessions s
    JOIN users u ON s.user_id = u.id
    WHERE s.id = ? AND s.expires_at > ?
  `),
  
  deleteSession: db.prepare(`
    DELETE FROM sessions WHERE id = ?
  `),
  
  cleanupExpiredSessions: db.prepare(`
    DELETE FROM sessions WHERE expires_at <= ?
  `),

  // Conversations
  createConversation: db.prepare(`
    INSERT INTO conversations (id, user_id, title, system_prompt, model, temperature, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `),
  
  getConversationsByUserId: db.prepare(`
    SELECT * FROM conversations WHERE user_id = ? ORDER BY updated_at DESC
  `),
  
  getConversationById: db.prepare(`
    SELECT * FROM conversations WHERE id = ? AND user_id = ?
  `),
  
  updateConversation: db.prepare(`
    UPDATE conversations 
    SET title = COALESCE(?, title),
        system_prompt = COALESCE(?, system_prompt),
        model = COALESCE(?, model),
        temperature = COALESCE(?, temperature),
        updated_at = ?
    WHERE id = ? AND user_id = ?
  `),
  
  deleteConversation: db.prepare(`
    DELETE FROM conversations WHERE id = ? AND user_id = ?
  `),

  // Messages
  createMessage: db.prepare(`
    INSERT INTO messages (id, conversation_id, role, content, tokens, cost_usd, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `),
  
  getMessagesByConversationId: db.prepare(`
    SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC
  `),
  
  deleteMessage: db.prepare(`
    DELETE FROM messages WHERE id = ?
  `),

  // Usage ledger
  createUsageEntry: db.prepare(`
    INSERT INTO usage_ledger (id, user_id, model, prompt_tokens, completion_tokens, total_tokens, cost_usd, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `),
  
  getUserUsageSummary: db.prepare(`
    SELECT 
      model,
      SUM(prompt_tokens) as total_prompt_tokens,
      SUM(completion_tokens) as total_completion_tokens,
      SUM(total_tokens) as total_tokens,
      SUM(cost_usd) as total_cost_usd,
      COUNT(*) as request_count
    FROM usage_ledger 
    WHERE user_id = ? AND created_at >= ? AND created_at <= ?
    GROUP BY model
    ORDER BY total_cost_usd DESC
  `),
  
  getUserUsageTotal: db.prepare(`
    SELECT 
      SUM(total_tokens) as total_tokens,
      SUM(cost_usd) as total_cost_usd,
      COUNT(*) as total_requests
    FROM usage_ledger 
    WHERE user_id = ? AND created_at >= ? AND created_at <= ?
  `),
  };
}

// Utility functions
export function generateId(): string {
  return randomUUID();
}

export function getCurrentTimestamp(): number {
  return Math.floor(Date.now() / 1000);
}

export function getMonthRange(): { start: number; end: number } {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  
  return {
    start: Math.floor(start.getTime() / 1000),
    end: Math.floor(end.getTime() / 1000)
  };
}