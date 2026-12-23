import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '..');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

loadEnvFile(path.join(ROOT_DIR, '.env'));

const ephemeralSecret = crypto.randomBytes(32).toString('hex');

export function getConfig() {
  const uploadDirRaw = process.env.UPLOAD_DIR || './uploads';
  const corsRaw = process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173';

  return {
    port: Number(process.env.PORT || 5000),
    host: process.env.HOST || '127.0.0.1',
    nodeEnv: process.env.NODE_ENV || 'development',
    jwtSecret:
      process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : ephemeralSecret),
    jwtExpiresInSeconds: Number(process.env.JWT_EXPIRES_IN_SECONDS || 60 * 60 * 24 * 7),
    mysql: {
      host: process.env.MYSQL_HOST || '127.0.0.1',
      port: Number(process.env.MYSQL_PORT || 3306),
      user: process.env.MYSQL_USER || 'root',
      password: process.env.MYSQL_PASSWORD ?? '',
      database: process.env.MYSQL_DATABASE || 'pawconnect',
      connectionLimit: Number(process.env.MYSQL_CONNECTION_LIMIT || 10),
    },
    uploadDir: path.resolve(ROOT_DIR, uploadDirRaw),
    corsOrigins: corsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    maxJsonBytes: Number(process.env.MAX_JSON_BYTES || 8 * 1024 * 1024),
    seedOnStart: String(process.env.SEED_ON_START ?? 'true').toLowerCase() !== 'false',
  };
}

export const config = getConfig();

if (config.nodeEnv === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production.');
}
