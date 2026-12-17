import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes.js";
import { setupVite, serveStatic, log } from "./vite.js";
import { getSession, setupPassport } from "./auth.js";
import path from "path";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { generateSecureToken } from "./security.js";
import fs from "fs";
import fileUpload from "express-fileupload";

const app = express();
// Trust first proxy for Azure and cloud deployments
app.set('trust proxy', 1);
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(fileUpload({
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max file size
  createParentPath: true,
  useTempFiles: false,
  debug: process.env.NODE_ENV === 'development'
}));

// Add security headers with Helmet
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", "https://www.google.com/recaptcha/",       "https://www.gstatic.com/recaptcha/", "https://www.googletagmanager.com"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdn.remixicon.com", ],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: [
        "'self'",
        "data:",
        "https://images.unsplash.com",
        "blob:",
        "https://cmc-nursery-content.s3.amazonaws.com",
        "https://www.google-analytics.com",
        "https://www.googletagmanager.com",
        `https://${process.env.AZURE_STORAGE_ACCOUNT_NAME}.blob.core.windows.net`
      ],
      mediaSrc: ["'self'"],
      connectSrc: [
        "'self'",
        "https://www.google.com/recaptcha/",
        "https://www.gstatic.com/recaptcha/",
        "https://www.google-analytics.com",
        "https://*.google-analytics.com",
        "https://*.analytics.google.com",
        "https://www.googletagmanager.com"
      ],
      frameSrc: ["'self'", "https://www.google.com/recaptcha/", "https://www.gstatic.com/recaptcha/"],
    },
  },
  // Allow iframe embedding for PDF preview
  frameguard: {
    action: 'sameorigin'
  },
  // Set secure cookies in production
  hsts: process.env.NODE_ENV === 'production' ? undefined : false
}));

// Add rate limiting to prevent abuse
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500, // Limit each IP to 500 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests, please try again later." }
});

// Apply rate limiting to API routes
app.use("/api/", apiLimiter);

// Setup session and authentication
app.use(getSession());
setupPassport(app);

// Ensure uploads directory exists
const uploadsDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Serve uploaded files statically
app.use('/uploads', express.static(uploadsDir));

// Ensure public directory exists
const publicDir = path.join(process.cwd(), 'public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

// Serve public files (PDFs, etc.) statically
app.use(express.static(publicDir));

// API request logger middleware
app.use((req, res, next) => {
  // Only log API requests
  if (!req.path.startsWith("/api")) {
    return next();
  }
  
  const start = Date.now();
  
  // Use the finish event without modifying core methods
  res.on("finish", () => {
    const duration = Date.now() - start;
    let logLine = `${req.method} ${req.path} ${res.statusCode} in ${duration}ms`;
    
    // Truncate log line if too long
    if (logLine.length > 80) {
      logLine = logLine.slice(0, 79) + "…";
    }
    
    log(logLine);
  });
  
  next();
});

(async () => {
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    // Log the error for server-side debugging
    console.error(`[ERROR] ${status}: ${message}`, err);
    
    // Return a clean response to the client without throwing
    res.status(status).json({ 
      success: false,
      message: message
    });
  });

  // Setup development or production serving
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // Get port from environment or default to 5000
  const port = process.env.PORT || 5000;
  const host = process.env.HOST || "0.0.0.0";
  
  server.listen({
    port: Number(port),
    host,
  }, () => {
    log(`Server running on http://${host}:${port}`);
    if (process.env.NODE_ENV === "development") {
      log(`Client dev server should be running on http://localhost:3000`);
    }
  });
})();
