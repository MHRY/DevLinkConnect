import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';
import { queries, generateId, getCurrentTimestamp } from './database.js';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const SESSION_DURATION = 30 * 24 * 60 * 60; // 30 days in seconds
const SALT_ROUNDS = 12;

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
  };
  session?: {
    id: string;
    user_id: string;
    created_at: number;
    expires_at: number;
  };
}

export class AuthService {
  static async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, SALT_ROUNDS);
  }

  static async verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  static generateSessionToken(sessionId: string): string {
    return jwt.sign({ sessionId }, JWT_SECRET);
  }

  static verifySessionToken(token: string): { sessionId: string } | null {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { sessionId: string };
      return decoded;
    } catch (error) {
      return null;
    }
  }

  static async createUser(email: string, password: string): Promise<{ id: string; email: string }> {
    const existingUser = queries.getUserByEmail.get(email);
    if (existingUser) {
      throw new Error('User already exists');
    }

    const userId = generateId();
    const passwordHash = await this.hashPassword(password);
    const now = getCurrentTimestamp();

    queries.createUser.run(userId, email, passwordHash, now);

    return { id: userId, email };
  }

  static async loginUser(email: string, password: string): Promise<{ user: { id: string; email: string }; sessionToken: string }> {
    const user = queries.getUserByEmail.get(email) as any;
    if (!user) {
      throw new Error('Invalid credentials');
    }

    const validPassword = await this.verifyPassword(password, user.password_hash);
    if (!validPassword) {
      throw new Error('Invalid credentials');
    }

    // Create session
    const sessionId = generateId();
    const now = getCurrentTimestamp();
    const expiresAt = now + SESSION_DURATION;

    queries.createSession.run(sessionId, user.id, now, expiresAt);

    const sessionToken = this.generateSessionToken(sessionId);

    return {
      user: { id: user.id, email: user.email },
      sessionToken
    };
  }

  static async validateSession(sessionId: string): Promise<{ user: { id: string; email: string }; session: any } | null> {
    const now = getCurrentTimestamp();
    const session = queries.getSession.get(sessionId, now) as any;
    
    if (!session) {
      return null;
    }

    return {
      user: { id: session.user_id, email: session.email },
      session
    };
  }

  static async logoutUser(sessionId: string): Promise<void> {
    queries.deleteSession.run(sessionId);
  }

  static async cleanupExpiredSessions(): Promise<void> {
    const now = getCurrentTimestamp();
    queries.cleanupExpiredSessions.run(now);
  }
}

// Middleware to authenticate requests
export async function authenticateRequest(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.session;
    
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const decoded = AuthService.verifySessionToken(token);
    if (!decoded) {
      return res.status(401).json({ error: 'Invalid session token' });
    }

    const sessionData = await AuthService.validateSession(decoded.sessionId);
    if (!sessionData) {
      return res.status(401).json({ error: 'Session expired or invalid' });
    }

    req.user = sessionData.user;
    req.session = sessionData.session;
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    res.status(401).json({ error: 'Authentication failed' });
  }
}

// Optional authentication middleware (for endpoints that work with or without auth)
export async function optionalAuthentication(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.session;
    
    if (token) {
      const decoded = AuthService.verifySessionToken(token);
      if (decoded) {
        const sessionData = await AuthService.validateSession(decoded.sessionId);
        if (sessionData) {
          req.user = sessionData.user;
          req.session = sessionData.session;
        }
      }
    }
    
    next();
  } catch (error) {
    // Don't fail if optional auth fails
    next();
  }
}