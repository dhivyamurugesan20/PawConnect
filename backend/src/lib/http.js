export class HttpError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}

export function sendJson(res, status, data) {
  if (res.writableEnded) return;
  const payload = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
  });
  res.end(payload);
}

export function readJsonBody(req, maxBytes = 8 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const contentLength = Number(req.headers['content-length'] || 0);
    if (contentLength > maxBytes) {
      reject(new HttpError(413, 'Request body is too large.'));
      return;
    }

    const chunks = [];
    let total = 0;

    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        req.destroy();
        reject(new HttpError(413, 'Request body is too large.'));
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (total === 0) {
        resolve({});
        return;
      }
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
          reject(new HttpError(400, 'JSON request body must be an object.'));
          return;
        }
        resolve(parsed);
      } catch {
        reject(new HttpError(400, 'Invalid JSON body.'));
      }
    });

    req.on('error', (err) => {
      reject(err);
    });
  });
}

function compilePattern(pattern) {
  const keys = [];
  const escaped = pattern
    .replace(/\/+$/, '')
    .replace(/[.+*?^${}()|[\]\\]/g, '\\$&')
    .replace(/:([A-Za-z_][A-Za-z0-9_]*)/g, (_, key) => {
      keys.push(key);
      return '([^/]+)';
    });
  const regex = new RegExp(`^${escaped || '/'}$`);
  return { regex, keys };
}

export class Router {
  constructor() {
    this.routes = [];
  }

  add(method, pattern, ...handlers) {
    const { regex, keys } = compilePattern(pattern);
    this.routes.push({ method: method.toUpperCase(), pattern, regex, keys, handlers });
  }

  get(pattern, ...handlers) {
    this.add('GET', pattern, ...handlers);
  }

  post(pattern, ...handlers) {
    this.add('POST', pattern, ...handlers);
  }

  put(pattern, ...handlers) {
    this.add('PUT', pattern, ...handlers);
  }

  patch(pattern, ...handlers) {
    this.add('PATCH', pattern, ...handlers);
  }

  delete(pattern, ...handlers) {
    this.add('DELETE', pattern, ...handlers);
  }

  match(method, pathname) {
    const normalizedPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/';
    const upperMethod = method.toUpperCase();
    for (const route of this.routes) {
      if (route.method !== upperMethod) continue;
      const m = normalizedPath.match(route.regex);
      if (!m) continue;
      const params = {};
      route.keys.forEach((key, idx) => {
        params[key] = decodeURIComponent(m[idx + 1]);
      });
      return { route, params };
    }
    return null;
  }
}

export async function runHandlers(handlers, ctx) {
  let index = 0;
  const next = async () => {
    if (index >= handlers.length || ctx.res.writableEnded) return;
    const handler = handlers[index++];
    await handler(ctx, next);
  };
  await next();
}
