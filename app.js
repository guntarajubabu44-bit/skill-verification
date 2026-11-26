<<<<<<< HEAD
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
=======
>>>>>>> f9abdb1eaefba5b9275ef3731f7537372d658294
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
<<<<<<< HEAD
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
=======
import mongoSanitize from 'express-mongo-sanitize';
import compression from 'compression';
import rateLimit from 'express-rate-limit';

import { env } from './config/env.js';
import apiRoutes from './routes/index.js';
import { notFound } from './middleware/notFound.middleware.js';
import { errorHandler } from './middleware/error.middleware.js';
import credentialController from './controllers/credential.controller.js';
import { publicVerifyLimiter } from './middleware/rateLimit.middleware.js';
import { domainEvents, DOMAIN_EVENTS } from './utils/events.js';
import { initializeBadgeListeners } from './services/badge.service.js';
import { refreshUserLeaderboard } from './services/leaderboard.service.js';
import { Credential } from './models/credential.model.js';
import { requestContext } from './middleware/requestContext.middleware.js';
import { sanitizeTextInputs } from './middleware/inputSanitize.middleware.js';
import { RedisWindowStore } from './config/rateLimitStore.js';
import { AppError } from './utils/appError.js';
import { registerBackgroundJobListeners } from './services/backgroundJobs.service.js';
import { registerMatchQueueListeners } from './services/matchQueue.service.js';
import { logger } from './utils/logger.js';

initializeBadgeListeners();
registerBackgroundJobListeners();
registerMatchQueueListeners();
const refreshCredentialPoints = async ({ learnerId, credentialId }) => {
  try {
    const credential = await Credential.findOne({ credentialId }).select('skill');
    await refreshUserLeaderboard(learnerId, credential?.skill || null);
  } catch (error) {
    logger.error('leaderboard.credential_refresh_failed', { message: error.message });
  }
};
if (env.NODE_ENV !== 'test') {
  domainEvents.on(DOMAIN_EVENTS.CREDENTIAL_ISSUED, (event) => setTimeout(() => refreshCredentialPoints(event), 250).unref());
  domainEvents.on(DOMAIN_EVENTS.CREDENTIAL_REVOKED, refreshCredentialPoints);
}

const app = express();
if (env.TRUST_PROXY > 0) app.set('trust proxy', env.TRUST_PROXY);
app.use(requestContext);

// 1. Security HTTP Headers
app.use(helmet({
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"], baseUri: ["'self'"], frameAncestors: ["'none'"], objectSrc: ["'none'"],
      scriptSrc: ["'self'", 'https://unpkg.com'], styleSrc: ["'self'", "'unsafe-inline'", 'https://unpkg.com'],
      imgSrc: ["'self'", 'data:', 'https:'], connectSrc: ["'self'"],
      ...(env.NODE_ENV === 'production' ? { upgradeInsecureRequests: [] } : {}),
    },
  },
  hsts: env.NODE_ENV === 'production' ? { maxAge: 31536000, includeSubDomains: true, preload: true } : false,
}));

// 2. CORS configuration with allow-list from CLIENT_URL
const allowedOrigins = env.CLIENT_URL.split(',').map((url) => url.trim());
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, or server-to-server)
      if (!origin || allowedOrigins.includes(origin) || (env.NODE_ENV !== 'production' && allowedOrigins.includes('*'))) {
        return callback(null, true);
      }
      return callback(new AppError('Origin is not allowed by CORS policy.', 403));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-API-Key', 'X-Request-Id'],
  })
);

// 3. Redis-backed global and route-group rate limits
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 1000,
  store: new RedisWindowStore('rl:global'),
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again after 15 minutes.',
  },
  skip: () => env.NODE_ENV === 'test',
});
app.use(limiter);

// 4. Bounded body parsers and cookie parser
// Special raw body parser configured specifically for the Razorpay webhook route
app.use('/api/v1/payments/webhook', express.raw({ type: 'application/json', limit: env.JSON_BODY_LIMIT }));
app.use('/payments/webhook', express.raw({ type: 'application/json', limit: env.JSON_BODY_LIMIT }));

app.use(
  express.json({
    limit: env.JSON_BODY_LIMIT,
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  })
);
app.use(express.urlencoded({ extended: false, limit: env.JSON_BODY_LIMIT }));
app.use(cookieParser());
app.use(sanitizeTextInputs);

// 5. Data Sanitization against NoSQL query injection (Express 5 safe)
app.use((req, _res, next) => {
  ['body', 'params', 'headers', 'query'].forEach((key) => {
    if (req[key]) {
      mongoSanitize.sanitize(req[key]);
    }
  });
  next();
});

// 7. Gzip/Deflate Response Compression
app.use(compression());

// Liveness is separate from dependency readiness for container orchestration.
app.get('/health', (_req, res) => res.status(200).json({ success: true, status: 'ok' }));
app.get('/ready', async (_req, res) => {
  const { checkReadiness } = await import('./services/health.service.js');
  const readiness = await checkReadiness();
  return res.status(readiness.ready ? 200 : 503).json({ success: readiness.ready, data: readiness });
});

const docsHtml = `<!doctype html><html><head><meta charset="utf-8"><title>Skill Verification API</title><link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css"></head><body><div id="swagger-ui"></div><script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script><script>SwaggerUIBundle({url:'/api/openapi.json',dom_id:'#swagger-ui',deepLinking:true,persistAuthorization:false})</script></body></html>`;
app.get('/api/docs', (_req, res) => res.type('html').send(docsHtml));
app.get('/api/openapi.json', async (_req, res) => {
  const { openApiSpec } = await import('./docs/openapi.js');
  return res.json(openApiSpec);
});

// 8. Mount API Routes under /api/v1
app.use('/api/v1', apiRoutes);

// Root public verification endpoint (e.g. GET /verify/:credentialId)
app.get('/verify/:credentialId', publicVerifyLimiter, credentialController.verify);

// 9. 404 Handler for Unmatched Routes
app.use(notFound);

// 10. Central Error Handler
>>>>>>> f9abdb1eaefba5b9275ef3731f7537372d658294
app.use(errorHandler);

export default app;
