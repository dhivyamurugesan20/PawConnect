import crypto from 'node:crypto';

export function attachRequestId(req, res) {
  const incoming = req.headers['x-request-id'];
  const requestId =
    typeof incoming === 'string' && /^[A-Za-z0-9._-]{1,64}$/.test(incoming)
      ? incoming
      : crypto.randomUUID();
  res.setHeader('X-Request-Id', requestId);
  return requestId;
}

export function createRequestLogger({ enabled = true, log = console.log } = {}) {
  return (req, res, { requestId, startTime }) => {
    if (!enabled) return;
    res.once('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - startTime) / 1e6;
      const line = `[${new Date().toISOString()}] ${req.method} ${req.url} -> ${res.statusCode} (${durationMs.toFixed(1)}ms) id=${requestId}`;
      log(line);
    });
  };
}
