import { HttpError } from '../lib/http.js';

function getClientKey(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

export function createRateLimiter({
  windowMs = 60_000,
  max = 30,
  message = 'Too many requests. Please try again later.',
  keyPrefix = 'global',
} = {}) {
  const buckets = new Map();

  function cleanup(now) {
    for (const [key, entry] of buckets.entries()) {
      if (entry.resetAt <= now) buckets.delete(key);
    }
  }

  return async function rateLimitMiddleware(ctx, next) {
    if (ctx.config?.nodeEnv === 'test') {
      await next();
      return;
    }

    const now = Date.now();
    if (buckets.size > 500) cleanup(now);

    const key = `${keyPrefix}:${getClientKey(ctx.req)}`;
    let entry = buckets.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      buckets.set(key, entry);
    }

    entry.count += 1;
    const remaining = Math.max(max - entry.count, 0);
    const retryAfterSec = Math.max(Math.ceil((entry.resetAt - now) / 1000), 1);

    ctx.res.setHeader('X-RateLimit-Limit', String(max));
    ctx.res.setHeader('X-RateLimit-Remaining', String(remaining));

    if (entry.count > max) {
      ctx.res.setHeader('Retry-After', String(retryAfterSec));
      throw new HttpError(429, message, { retryAfterSeconds: retryAfterSec });
    }

    await next();
  };
}
