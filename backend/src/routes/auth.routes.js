import {
  hashPassword,
  verifyPassword,
  signJwt,
  generateResetToken,
} from '../lib/crypto.js';
import { HttpError, sendJson } from '../lib/http.js';
import { formatUser } from '../lib/formatters.js';
import { validateRegister, validateLogin, isEmail } from '../lib/validators.js';

export function registerAuthRoutes(router, { db, config, auth }) {
  router.post('/api/auth/register', async ({ body, res }) => {
    const errors = validateRegister(body);
    if (Object.keys(errors).length > 0) {
      throw new HttpError(400, 'Validation failed.', errors);
    }

    const email = body.email.trim().toLowerCase();
    const [existingRows] = await db.execute('SELECT id FROM users WHERE email = ?', [email]);
    if (existingRows.length > 0) {
      throw new HttpError(409, 'This email is already registered.', {
        email: 'This email is already registered',
      });
    }

    const role = body.role === 'shelter' ? 'shelter' : 'adopter';
    const nowIso = new Date().toISOString();
    const passwordHash = hashPassword(body.password);

    const [insertResult] = await db.execute(
      `INSERT INTO users (name, email, phone, city, password_hash, role, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        body.name.trim(),
        email,
        body.phone.trim(),
        String(body.city || '').trim(),
        passwordHash,
        role,
        nowIso,
      ]
    );

    const [userRows] = await db.execute('SELECT * FROM users WHERE id = ?', [insertResult.insertId]);
    const userRow = userRows[0];
    const token = signJwt(
      { sub: userRow.id, email: userRow.email, role: userRow.role },
      config.jwtSecret,
      config.jwtExpiresInSeconds
    );

    sendJson(res, 201, {
      message: 'Account created. Welcome to PawConnect!',
      token,
      user: formatUser(userRow),
    });
  });

  router.post('/api/auth/login', async ({ body, res }) => {
    const errors = validateLogin(body);
    if (Object.keys(errors).length > 0) {
      throw new HttpError(400, 'Validation failed.', errors);
    }

    const email = body.email.trim().toLowerCase();
    const [userRows] = await db.execute('SELECT * FROM users WHERE email = ?', [email]);
    const userRow = userRows[0];
    if (!userRow || !verifyPassword(body.password, userRow.password_hash)) {
      throw new HttpError(401, 'Incorrect email or password.');
    }

    const token = signJwt(
      { sub: userRow.id, email: userRow.email, role: userRow.role },
      config.jwtSecret,
      config.jwtExpiresInSeconds
    );

    sendJson(res, 200, {
      message: `Welcome back, ${userRow.name.split(' ')[0]}`,
      token,
      user: formatUser(userRow),
    });
  });

  router.get('/api/auth/me', auth.requireAuth, async ({ user, res }) => {
    sendJson(res, 200, { user });
  });

  router.post('/api/auth/forgot-password', async ({ body, res }) => {
    if (!isEmail(body.email)) {
      throw new HttpError(400, 'Validation failed.', { email: 'Enter a valid email' });
    }
    const email = body.email.trim().toLowerCase();
    const [userRows] = await db.execute('SELECT id FROM users WHERE email = ?', [email]);
    const userRow = userRows[0];

    let demoResetToken;
    if (userRow) {
      const token = generateResetToken();
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 60 * 60 * 1000).toISOString();
      await db.execute(
        `INSERT INTO password_resets (user_id, token, expires_at, used, created_at)
         VALUES (?, ?, ?, 0, ?)`,
        [userRow.id, token, expiresAt, now.toISOString()]
      );
      if (config.nodeEnv !== 'production') {
        demoResetToken = token;
      }
    }

    sendJson(res, 200, {
      message: 'If that email exists, a password reset link has been sent.',
      ...(demoResetToken ? { demoResetToken } : {}),
    });
  });

  router.post('/api/auth/change-password', auth.requireAuth, async ({ body, userRow, res }) => {
    const { currentPassword, newPassword } = body;
    if (!currentPassword || !verifyPassword(currentPassword, userRow.password_hash)) {
      throw new HttpError(400, 'Current password is incorrect.', {
        currentPassword: 'Current password is incorrect',
      });
    }
    if (String(newPassword ?? '').length < 6) {
      throw new HttpError(400, 'Validation failed.', {
        newPassword: 'Use at least 6 characters',
      });
    }
    const newHash = hashPassword(newPassword);
    await db.execute('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, userRow.id]);
    sendJson(res, 200, { message: 'Password updated successfully.' });
  });
}
