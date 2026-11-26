import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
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
app.use(errorHandler);

export default app;
