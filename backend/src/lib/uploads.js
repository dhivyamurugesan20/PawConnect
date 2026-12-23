import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { HttpError } from './http.js';

const MIME_TO_EXT = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const EXT_TO_MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function ensureUploadDir(uploadDir) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

export function saveBase64Image(dataUrl, uploadDir) {
  if (typeof dataUrl !== 'string') {
    throw new HttpError(400, 'Image dataUrl is required.');
  }
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) {
    throw new HttpError(400, 'Invalid image data URL. Supported types: PNG, JPEG, WEBP, GIF.');
  }
  const mime = match[1].toLowerCase();
  const ext = MIME_TO_EXT[mime];
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
    throw new HttpError(400, 'Image size must be between 1 byte and 5 MB.');
  }

  ensureUploadDir(uploadDir);
  const filename = `${Date.now()}-${crypto.randomUUID()}${ext}`;
  const fullPath = path.join(uploadDir, filename);
  fs.writeFileSync(fullPath, buffer);
  return { filename, url: `/uploads/${filename}`, size: buffer.length, mime };
}

export function serveUploadFile(filename, uploadDir, res) {
  const safeName = path.basename(filename);
  if (safeName !== filename || !/^[A-Za-z0-9._-]+$/.test(safeName)) {
    throw new HttpError(400, 'Invalid filename.');
  }
  const resolved = path.resolve(uploadDir, safeName);
  const root = path.resolve(uploadDir);
  if (!resolved.startsWith(root + path.sep)) {
    throw new HttpError(403, 'Access denied.');
  }
  if (!fs.existsSync(resolved)) {
    throw new HttpError(404, 'File not found.');
  }
  const ext = path.extname(safeName).toLowerCase();
  const contentType = EXT_TO_MIME[ext] || 'application/octet-stream';
  const stat = fs.statSync(resolved);
  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': stat.size,
    'Cache-Control': 'public, max-age=86400',
  });
  return new Promise((resolve, reject) => {
    const stream = fs.createReadStream(resolved);
    stream.on('error', reject);
    res.on('finish', resolve);
    res.on('close', resolve);
    stream.pipe(res);
  });
}
