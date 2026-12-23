import { verifyJwt } from '../lib/crypto.js';
import { HttpError } from '../lib/http.js';
import { formatUser } from '../lib/formatters.js';

function extractToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

export function createAuthMiddleware({ db, config }) {
  async function resolveUser(req) {
    const token = extractToken(req);
    if (!token) return null;
    const payload = verifyJwt(token, config.jwtSecret);
    if (!payload || !payload.sub) return null;
    const [rows] = await db.execute('SELECT * FROM users WHERE id = ?', [Number(payload.sub)]);
    return rows[0] || null;
  }

  async function requireAuth(ctx, next) {
    const row = await resolveUser(ctx.req);
    if (!row) {
      throw new HttpError(401, 'Authentication required. Please log in.');
    }
    ctx.userRow = row;
    ctx.user = formatUser(row);
    await next();
  }

  async function optionalAuth(ctx, next) {
    const row = await resolveUser(ctx.req);
    if (row) {
      ctx.userRow = row;
      ctx.user = formatUser(row);
    }
    await next();
  }

  function requireRole(...roles) {
    return async (ctx, next) => {
      if (!ctx.user) {
        throw new HttpError(401, 'Authentication required.');
      }
      if (!roles.includes(ctx.user.role)) {
        throw new HttpError(403, `Access restricted to: ${roles.join(', ')}.`);
      }
      await next();
    };
  }

  return { requireAuth, optionalAuth, requireRole };
}
