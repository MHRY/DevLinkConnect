import express, { type Request, Response, NextFunction } from "express";
import cookieParser from "cookie-parser";
import compression from "compression";
import { registerRoutes } from "./routes";
import { registerAuthRoutes } from "./authRoutes";
import { setupVite, serveStatic, log } from "./vite";
import { initializeDatabase } from "./database";
import { AuthService } from "./auth";

// Load environment variables from .env file
import dotenv from 'dotenv';
dotenv.config();

const app = express();

// Initialize database
initializeDatabase();

// Cleanup expired sessions every hour
setInterval(() => {
  AuthService.cleanupExpiredSessions();
}, 60 * 60 * 1000);

// Middleware
app.use(cookieParser());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true }));

// Compression for all routes except SSE
app.use((req, res, next) => {
  if (req.path === '/api/chat') {
    next(); // Skip compression for SSE
  } else {
    compression()(req, res, next);
  }
});

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  // Register auth routes
  registerAuthRoutes(app);
  
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || '5000', 10);
  
  // Try to bind to 0.0.0.0 first, fallback to localhost if not supported
  const tryBind = (host: string) => {
    server.listen({
      port,
      host,
    }, () => {
      log(`serving on port ${port} (${host})`);
      log(`Database initialized: ${process.env.NODE_ENV === 'production' ? '/data/app.db' : 'data/app.db'}`);
    }).on('error', (err: any) => {
      if (err.code === 'ENOTSUP' && host === '0.0.0.0') {
        log('0.0.0.0 not supported, trying localhost...');
        tryBind('localhost');
      } else {
        log(`Failed to bind to ${host}:${port}: ${err.message}`);
        process.exit(1);
      }
    });
  };
  
  tryBind('0.0.0.0');
})();
