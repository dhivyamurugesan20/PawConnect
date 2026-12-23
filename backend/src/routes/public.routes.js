import { HttpError, sendJson } from '../lib/http.js';
import { formatStory } from '../lib/formatters.js';
import { validateContactInput, isEmail } from '../lib/validators.js';
import { saveBase64Image, serveUploadFile } from '../lib/uploads.js';

export function registerPublicRoutes(router, { db, config, auth }) {
  router.get('/api/health', async ({ res }) => {
    await db.query('SELECT 1 AS ok');
    sendJson(res, 200, {
      status: 'ok',
      service: 'pawconnect-backend',
      database: 'mysql-connected',
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/api/stats', async ({ res }) => {
    const [[petTotals]] = await db.query(
      `SELECT
         COUNT(*) AS totalPets,
         COALESCE(SUM(CASE WHEN status = 'Available' THEN 1 ELSE 0 END), 0) AS availablePets,
         COALESCE(SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END), 0) AS pendingPets,
         COALESCE(SUM(CASE WHEN status = 'Adopted' THEN 1 ELSE 0 END), 0) AS adoptedPets
       FROM pets`
    );

    const [[shelterRow]] = await db.query(
      "SELECT COUNT(*) AS count FROM users WHERE role = 'shelter'"
    );
    const [[adopterRow]] = await db.query(
      "SELECT COUNT(*) AS count FROM users WHERE role = 'adopter'"
    );
    const [[approvedRow]] = await db.query(
      "SELECT COUNT(*) AS count FROM applications WHERE status = 'Approved'"
    );

    sendJson(res, 200, {
      totalPets: Number(petTotals.totalPets || 0),
      availablePets: Number(petTotals.availablePets || 0),
      pendingPets: Number(petTotals.pendingPets || 0),
      adoptedPets: Number(petTotals.adoptedPets || 0),
      partnerShelters: Number(shelterRow.count || 0),
      registeredAdopters: Number(adopterRow.count || 0),
      approvedApplications: Number(approvedRow.count || 0),
    });
  });

  router.get('/api/stories', async ({ res }) => {
    const [rows] = await db.query('SELECT * FROM stories ORDER BY id ASC');
    sendJson(res, 200, { stories: rows.map(formatStory) });
  });

  router.post('/api/contact', async ({ body, res }) => {
    const errors = validateContactInput(body);
    if (Object.keys(errors).length > 0) {
      throw new HttpError(400, 'Validation failed.', errors);
    }

    const nowIso = new Date().toISOString();
    const [insertResult] = await db.execute(
      `INSERT INTO contact_messages (name, email, subject, message, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      [
        body.name.trim(),
        body.email.trim().toLowerCase(),
        body.subject.trim(),
        body.message.trim(),
        nowIso,
      ]
    );

    sendJson(res, 201, {
      message: 'Message sent. We reply within 24 hours.',
      id: Number(insertResult.insertId),
    });
  });

  router.post('/api/newsletter', async ({ body, res }) => {
    if (!isEmail(body.email)) {
      throw new HttpError(400, 'Enter a valid email address', {
        email: 'Enter a valid email address',
      });
    }

    const email = body.email.trim().toLowerCase();
    const [existingRows] = await db.execute(
      'SELECT id FROM newsletter_subscribers WHERE email = ?',
      [email]
    );
    if (existingRows.length > 0) {
      sendJson(res, 200, {
        message: 'You are already subscribed to the PawConnect newsletter.',
        alreadySubscribed: true,
      });
      return;
    }

    await db.execute('INSERT INTO newsletter_subscribers (email, created_at) VALUES (?, ?)', [
      email,
      new Date().toISOString(),
    ]);
    sendJson(res, 201, {
      message: 'Subscribed to the PawConnect newsletter',
      alreadySubscribed: false,
    });
  });

  router.post('/api/uploads', auth.requireAuth, async ({ body, res }) => {
    const saved = saveBase64Image(body.dataUrl, config.uploadDir);
    sendJson(res, 201, saved);
  });

  router.get('/uploads/:filename', async ({ params, res }) => {
    await serveUploadFile(params.filename, config.uploadDir, res);
  });
}
