import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import { env } from './src/config/env.js';
import { requestLogger } from './src/middleware/requestLogger.js';
import { i18nMiddleware } from './src/middleware/i18n.js';
import { errorHandler, notFoundHandler } from './src/middleware/errorHandler.js';
import { swaggerDocument } from './src/config/swagger.js';
import apiRoutes from './src/routes/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDist = path.join(__dirname, 'client', 'dist');

const app = express();

// Security headers (relaxed CSP for client assets in development/demo)
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);

// CORS configuration
const allowedOrigins = env.CORS_ORIGIN.split(',').map((o) => o.trim());
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. mobile apps, curl, server-to-server)
      if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
        return callback(null, true);
      }
      return callback(new Error('CORS origin not allowed by policy.'));
    },
    credentials: true,
  })
);

// Global Rate Limiter
const limiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    data: null,
    error: {
      code: 'TOO_MANY_REQUESTS',
      messageEn: 'Rate limit exceeded. Please try again later.',
      messageTe: 'అభ్యర్థన పరిమితి మించిపోయింది. దయచేసి కాసేపటి తర్వాత ప్రయత్నించండి.',
    },
  },
});
app.use(limiter);

// Cookie Parser (for httpOnly refresh token)
app.use(cookieParser());

// Body Parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging (PII-safe)
app.use(requestLogger);

// i18n Language negotiation (Accept-Language / user preference)
app.use(i18nMiddleware);

// OpenAPI Documentation route with persistent JWT Authorization
const swaggerUiOptions = {
  explorer: true,
  swaggerOptions: {
    persistAuthorization: true,
    displayRequestDuration: true,
    docExpansion: 'list',
    filter: true,
    tryItOutEnabled: true,
  },
  customSiteTitle: 'AAROGYA DRISHTI API Documentation',
  customCss: `
    .topbar { background-color: #0f766e !important; }
    .aarogya-top-banner {
      background: linear-gradient(135deg, #0f766e 0%, #0d9488 100%);
      color: #ffffff;
      padding: 12px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .aarogya-top-banner a.btn-home {
      background: #ffffff;
      color: #0f766e;
      padding: 7px 16px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 700;
      text-decoration: none;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .aarogya-top-banner a.btn-home:hover {
      background: #f0fdfa;
      box-shadow: 0 4px 8px rgba(0,0,0,0.15);
    }
  `,
  customJsStr: `
    window.addEventListener('DOMContentLoaded', function() {
      if (document.getElementById('aarogya-top-banner')) return;
      var banner = document.createElement('div');
      banner.id = 'aarogya-top-banner';
      banner.className = 'aarogya-top-banner';
      banner.innerHTML = '<div style="display:flex;align-items:center;gap:12px;"><span style="font-size:22px;">🏥</span> <strong style="font-size:16px;letter-spacing:-0.01em;">AAROGYA DRISHTI &mdash; Oral Health Tele-Oncology Portal</strong></div><div><a href="http://localhost:3000/" class="btn-home" onclick="window.location.replace(\\'http://localhost:3000/\\'); return false;" style="background:#fff;color:#0f766e;padding:10px 22px;border-radius:10px;font-size:14px;font-weight:800;text-decoration:none;display:inline-block;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,0.2);">&larr; Click Here to Open Frontend Website</a></div>';
      document.body.insertBefore(banner, document.body.firstChild);
    });
  `,
};
app.use('/api/v1/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument, swaggerUiOptions));

// Mount Versioned API Routes
app.use('/api/v1', apiRoutes);

// Static frontend serving if client/dist exists
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      return next();
    }
    const indexPath = path.join(clientDist, 'index.html');
    if (fs.existsSync(indexPath)) {
      return res.sendFile(indexPath);
    }
    next();
  });
} else {
  // Root welcome if frontend not built
  app.get('/', (req, res) => {
    res.json({
      name: 'AAROGYA DRISHTI API',
      version: '1.0.0',
      description: 'Oral cancer screening & clinical coordination platform. NOT FOR CLINICAL USE.',
      docs: '/api/v1/docs',
      health: '/api/v1/health',
      stats: '/api/v1/public/stats',
    });
  });
}

// 404 Handler
app.use(notFoundHandler);

// Centralized Bilingual Error Handler
app.use(errorHandler);

export default app;
