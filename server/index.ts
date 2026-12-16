
// Environment variables are loaded in db.ts (which imports first)
import express, { type Request, Response, NextFunction } from "express";
import helmet from "helmet";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { setupSwagger } from "./swagger";
import { hashPlainTextPasswords } from "./auth";

const app = express();

// Configure Helmet for security
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        "script-src": ["'self'", "'unsafe-inline'", "'unsafe-eval'", "blob:"],
        "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        "font-src": ["'self'", "https://fonts.gstatic.com"],
        "connect-src": ["'self'", "ws:", "wss:", "https:", "http:", "data:"],
        "img-src": ["'self'", "data:", "https:", "blob:"],
      },
    },
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// API documentation, for development only: it has no login of its own
if (app.get("env") === "development") setupSwagger(app);

// Debug route to show current portal state
app.get('/debug', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head><title>Portal Debug Info</title></head>
    <body style="margin:0;background:#1e293b;color:white;font-family:Arial;padding:20px;line-height:1.6;">
      <h1>🚑 RECAP Portal Debug Info</h1>
      <p><strong>Server Status:</strong> Running on port ${process.env.PORT || 5000}</p>
      <p><strong>Environment:</strong> ${process.env.NODE_ENV || 'development'}</p>
      <p><strong>Expected Portal Layout:</strong></p>
      <ul>
        <li>Dark slate background with "RECAP" logo</li>
        <li>Three portal cards: Student (Blue), Instructor (Green), Admin (Purple)</li>
        <li>Each card has icons, descriptions, and login functionality</li>
      </ul>
      <p><strong>Main App URL:</strong> <a href="/" style="color:#60a5fa;">/</a></p>
      <p><strong>API Health:</strong> <a href="/api/health" style="color:#60a5fa;">/api/health</a></p>
    </body>
    </html>
  `);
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

export { ProgressTrackingService } from './services/ProgressTrackingService';
export { ProgressCalculationEngine } from './services/ProgressCalculationEngine';

(async () => {
  await hashPlainTextPasswords();

  // Register API routes FIRST (before Vite catch-all)
  const server = await registerRoutes(app);

  /**
   * @swagger
   * /api/health:
   *   get:
   *     summary: Health check endpoint
   *     tags: [System]
   *     description: Check if the API is running and responsive
   *     responses:
   *       200:
   *         description: API is healthy
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 ok:
   *                   type: boolean
   *                   example: true
   *                 timestamp:
   *                   type: string
   *                   format: date-time
   *                   example: "2024-08-08T10:30:00.000Z"
   */
  app.get("/api/health", (_req, res) => res.json({ ok: true, timestamp: new Date().toISOString() }));

  // Ensure unmatched /api routes return JSON (not the Vite HTML catch-all)
  app.use("/api", (_req: Request, res: Response) => {
    res.status(404).json({ error: "Not Found" });
  });

  // Error handling middleware
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // Setup Vite LAST so the catch-all route doesn't interfere with API routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // Listen on all interfaces
  const PORT = Number(process.env.PORT) || 5000;
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on ${PORT}`);
  });
})();
