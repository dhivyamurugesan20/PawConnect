import http from 'node:http';
import { Router, HttpError, readJsonBody, sendJson, runHandlers } from './lib/http.js';
import { createAuthMiddleware } from './middleware/auth.js';
import { attachRequestId, createRequestLogger } from './middleware/logger.js';
import { registerAuthRoutes } from './routes/auth.routes.js';
import { registerUserRoutes } from './routes/user.routes.js';
import { registerPetRoutes } from './routes/pet.routes.js';
import { registerFavouriteRoutes } from './routes/favourite.routes.js';
import { registerApplicationRoutes } from './routes/application.routes.js';
import { registerNotificationRoutes } from './routes/notification.routes.js';
import { registerPublicRoutes } from './routes/public.routes.js';

function applyCors(req, res, config) {
  const origin = req.headers.origin;
  if (!origin) return;

  const allowAll = config.corsOrigins.includes('*');
  const isLocalDev =
    config.nodeEnv !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
  const isAllowed = allowAll || config.corsOrigins.includes(origin) || isLocalDev;

  if (isAllowed) {
    res.setHeader('Access-Control-Allow-Origin', allowAll ? '*' : origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Max-Age', '86400');
  }
}

function applySecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
}

export function createApp({ db, config }) {
  const router = new Router();
  const auth = createAuthMiddleware({ db, config });

  registerPublicRoutes(router, { db, config, auth });
  registerAuthRoutes(router, { db, config, auth });
  registerUserRoutes(router, { db, auth });
  registerPetRoutes(router, { db, auth });
  registerFavouriteRoutes(router, { db, auth });
  registerApplicationRoutes(router, { db, auth });
  registerNotificationRoutes(router, { db, auth });

  const logRequest = createRequestLogger({ enabled: config.nodeEnv !== 'test' });

  const server = http.createServer(async (req, res) => {
    const startTime = process.hrtime.bigint();
    const requestId = attachRequestId(req, res);
    logRequest(req, res, { requestId, startTime });

    applySecurityHeaders(res);
    applyCors(req, res, config);

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    try {
      const host = req.headers.host || `${config.host}:${config.port}`;
      const url = new URL(req.url || '/', `http://${host}`);
      const match = router.match(req.method || 'GET', url.pathname);

      if (!match) {
        if (url.pathname === '/') {
          sendJson(res, 200, {
            name: 'PawConnect API',
            version: '1.0.0',
            database: 'mysql',
            health: '/api/health',
            docs: 'See backend/README.md for endpoints.',
          });
          return;
        }
        throw new HttpError(404, `Route not found: ${req.method} ${url.pathname}`);
      }

      const method = (req.method || 'GET').toUpperCase();
      const body = ['POST', 'PUT', 'PATCH'].includes(method)
        ? await readJsonBody(req, config.maxJsonBytes)
        : {};

      const ctx = {
        req,
        res,
        db,
        config,
        url,
        query: url.searchParams,
        params: match.params,
        body,
        user: null,
        userRow: null,
      };

      await runHandlers(match.route.handlers, ctx);

      if (!res.headersSent && !res.writableEnded) {
        throw new HttpError(500, 'Route handler did not send a response.');
      }
    } catch (err) {
      if (res.headersSent || res.writableEnded) return;

      if (err instanceof HttpError) {
        sendJson(res, err.status, {
          error: err.message,
          ...(err.details ? { details: err.details } : {}),
        });
        return;
      }

      // MySQL error codes
      if (err?.code === 'ER_DUP_ENTRY' || err?.errno === 1062) {
        sendJson(res, 409, { error: 'Resource already exists.' });
        return;
      }
      if (err?.code === 'ER_NO_REFERENCED_ROW_2' || err?.errno === 1452) {
        sendJson(res, 400, { error: 'Referenced resource does not exist.' });
        return;
      }
      if (err?.code === 'ER_CHECK_CONSTRAINT_VIOLATED' || err?.errno === 3819 || err?.code === 'WARN_DATA_TRUNCATED') {
        sendJson(res, 400, { error: 'One or more field values are invalid.' });
        return;
      }

      console.error('[PawConnect API Error]', err);
      sendJson(res, 500, {
        error: config.nodeEnv === 'production' ? 'Internal server error.' : err?.message || 'Internal server error.',
      });
    }
  });

  return server;
}
