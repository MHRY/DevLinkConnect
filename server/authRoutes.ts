import type { Express } from 'express';
import { z } from 'zod';
import { AuthService, type AuthRequest } from './auth.js';

const registerSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(8).max(128),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export function registerAuthRoutes(app: Express) {
  // Register endpoint
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { email, password } = registerSchema.parse(req.body);
      
      const user = await AuthService.createUser(email, password);
      
      res.status(201).json({ 
        message: 'User created successfully',
        user: { id: user.id, email: user.email }
      });
    } catch (error: any) {
      console.error('Registration error:', error);
      
      if (error.message === 'User already exists') {
        return res.status(409).json({ error: 'Email already registered' });
      }
      
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          error: 'Invalid input', 
          details: error.errors 
        });
      }
      
      res.status(500).json({ error: 'Registration failed' });
    }
  });

  // Login endpoint
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = loginSchema.parse(req.body);
      
      const { user, sessionToken } = await AuthService.loginUser(email, password);
      
      // Set httpOnly cookie
      res.cookie('session', sessionToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
      });
      
      res.json({ 
        message: 'Login successful',
        user: { id: user.id, email: user.email }
      });
    } catch (error: any) {
      console.error('Login error:', error);
      
      if (error.message === 'Invalid credentials') {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
      
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          error: 'Invalid input', 
          details: error.errors 
        });
      }
      
      res.status(500).json({ error: 'Login failed' });
    }
  });

  // Logout endpoint
  app.post('/api/auth/logout', async (req: AuthRequest, res) => {
    try {
      const token = req.cookies?.session;
      
      if (token) {
        const decoded = AuthService.verifySessionToken(token);
        if (decoded) {
          await AuthService.logoutUser(decoded.sessionId);
        }
      }
      
      res.clearCookie('session');
      res.json({ message: 'Logout successful' });
    } catch (error: any) {
      console.error('Logout error:', error);
      res.clearCookie('session');
      res.json({ message: 'Logout successful' });
    }
  });

  // Current user endpoint
  app.get('/api/auth/me', async (req: AuthRequest, res) => {
    try {
      const token = req.cookies?.session;
      
      if (!token) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const decoded = AuthService.verifySessionToken(token);
      if (!decoded) {
        return res.status(401).json({ error: 'Invalid session' });
      }

      const sessionData = await AuthService.validateSession(decoded.sessionId);
      if (!sessionData) {
        return res.status(401).json({ error: 'Session expired' });
      }

      res.json({ 
        user: sessionData.user,
        authenticated: true 
      });
    } catch (error: any) {
      console.error('Me endpoint error:', error);
      res.status(401).json({ error: 'Authentication failed' });
    }
  });
}