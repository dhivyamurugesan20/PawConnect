import { runInTransaction } from '../db/connection.js';
import { generateId } from '../lib/crypto.js';
import { HttpError, sendJson } from '../lib/http.js';
import { formatApplication, formatPet } from '../lib/formatters.js';
import { validateApplicationInput, APP_STATUSES } from '../lib/validators.js';

const APP_SELECT = `
  SELECT
    a.*,
    p.name AS pet_name,
    p.breed AS pet_breed,
    p.type AS pet_type,
    p.img AS pet_img,
    p.status AS pet_status,
    p.location AS pet_location,
    p.shelter_id AS pet_shelter_id
  FROM applications a
  JOIN pets p ON p.id = a.pet_id
`;

const PET_SELECT = `
  SELECT p.*, u.name AS shelter_name, u.phone AS shelter_phone, u.email AS shelter_email
  FROM pets p
  JOIN users u ON u.id = p.shelter_id
`;

export function registerApplicationRoutes(router, { db, auth }) {
  router.get('/api/applications', auth.requireAuth, async ({ user, query, res }) => {
    const statusFilter = query.get('status') || '';
    const conditions = [];
    const params = [];

    if (user.role === 'shelter') {
      conditions.push('p.shelter_id = ?');
      params.push(user.id);
    } else {
      conditions.push('(a.user_id = ? OR a.user_email = ? OR a.email = ?)');
      params.push(user.id, user.email, user.email);
    }

    if (statusFilter) {
      if (!APP_STATUSES.includes(statusFilter)) {
        throw new HttpError(400, `Status filter must be one of: ${APP_STATUSES.join(', ')}`);
      }
      conditions.push('a.status = ?');
      params.push(statusFilter);
    }

    const [rows] = await db.execute(
      `${APP_SELECT} WHERE ${conditions.join(' AND ')} ORDER BY a.created_at DESC, a.date DESC`,
      params
    );

    sendJson(res, 200, {
      applications: rows.map(formatApplication),
      total: rows.length,
    });
  });

  router.get('/api/applications/:id', auth.requireAuth, async ({ params, user, res }) => {
    const [rows] = await db.execute(`${APP_SELECT} WHERE a.id = ?`, [params.id]);
    const row = rows[0];
    if (!row) {
      throw new HttpError(404, 'Application not found.');
    }

    const isOwner =
      row.user_id === user.id ||
      String(row.user_email).toLowerCase() === user.email.toLowerCase() ||
      String(row.email).toLowerCase() === user.email.toLowerCase();
    const isShelterOwner = user.role === 'shelter' && row.pet_shelter_id === user.id;

    if (!isOwner && !isShelterOwner) {
      throw new HttpError(403, 'You do not have access to this application.');
    }

    sendJson(res, 200, { application: formatApplication(row) });
  });

  router.post(
    '/api/applications',
    auth.requireAuth,
    auth.requireRole('adopter'),
    async ({ body, user, res }) => {
      const errors = validateApplicationInput(body);
      if (Object.keys(errors).length > 0) {
        throw new HttpError(400, 'Please fix the highlighted fields.', errors);
      }

      const petId = Number(body.petId);
      const [petRows] = await db.execute('SELECT * FROM pets WHERE id = ?', [petId]);
      const pet = petRows[0];
      if (!pet) {
        throw new HttpError(404, 'Pet not found.');
      }
      if (pet.status === 'Adopted') {
        throw new HttpError(409, `${pet.name} has already been adopted.`);
      }

      const [dupRows] = await db.execute(
        `SELECT id FROM applications
         WHERE pet_id = ?
           AND (user_id = ? OR user_email = ?)
           AND status != 'Rejected'
         LIMIT 1`,
        [petId, user.id, user.email]
      );

      if (dupRows.length > 0) {
        throw new HttpError(409, `You have already applied for ${pet.name}.`);
      }

      const appId = generateId('a');
      const nowIso = new Date().toISOString();
      const dateStr = nowIso.slice(0, 10);

      await runInTransaction(db, async (conn) => {
        await conn.execute(
          `INSERT INTO applications (
             id, pet_id, user_id, user_email, applicant, email, phone, age,
             address, city, occupation, housing, experience, owns, reason, care,
             doc, terms, date, status, visit, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 'Pending', NULL, ?, ?)`,
          [
            appId,
            petId,
            user.id,
            user.email,
            body.applicant.trim(),
            body.email.trim().toLowerCase(),
            body.phone.trim(),
            Number(body.age),
            body.address.trim(),
            body.city.trim(),
            body.occupation.trim(),
            body.housing || 'Apartment',
            body.experience || 'No',
            body.owns || 'No',
            body.reason.trim(),
            body.care.trim(),
            String(body.doc || '').trim(),
            dateStr,
            nowIso,
            nowIso,
          ]
        );

        await conn.execute(
          `INSERT INTO notifications (user_id, type, message, related_id, is_read, created_at)
           VALUES (?, 'application_submitted', ?, ?, 0, ?)`,
          [
            pet.shelter_id,
            `New adoption application from ${body.applicant.trim()} for ${pet.name}.`,
            appId,
            nowIso,
          ]
        );

        await conn.execute(
          `INSERT INTO notifications (user_id, type, message, related_id, is_read, created_at)
           VALUES (?, 'application_status', ?, ?, 0, ?)`,
          [user.id, `Your application for ${pet.name} is pending.`, appId, nowIso]
        );
      });

      const [createdRows] = await db.execute(`${APP_SELECT} WHERE a.id = ?`, [appId]);
      sendJson(res, 201, {
        message: 'Application submitted',
        application: formatApplication(createdRows[0]),
      });
    }
  );

  router.patch(
    '/api/applications/:id/status',
    auth.requireAuth,
    auth.requireRole('shelter'),
    async ({ params, body, user, res }) => {
      const nextStatus = body.status;
      if (!['Approved', 'Rejected'].includes(nextStatus)) {
        throw new HttpError(400, 'Status must be Approved or Rejected.');
      }

      const [targetRows] = await db.execute(`${APP_SELECT} WHERE a.id = ?`, [params.id]);
      const target = targetRows[0];
      if (!target) {
        throw new HttpError(404, 'Application not found.');
      }
      if (target.pet_shelter_id !== user.id) {
        throw new HttpError(403, 'You can only manage applications for your own shelter pets.');
      }

      const nowIso = new Date().toISOString();

      await runInTransaction(db, async (conn) => {
        await conn.execute('UPDATE applications SET status = ?, updated_at = ? WHERE id = ?', [
          nextStatus,
          nowIso,
          target.id,
        ]);

        if (target.user_id) {
          await conn.execute(
            `INSERT INTO notifications (user_id, type, message, related_id, is_read, created_at)
             VALUES (?, 'application_status', ?, ?, 0, ?)`,
            [
              target.user_id,
              `Your application for ${target.pet_name} is ${nextStatus.toLowerCase()}.`,
              target.id,
              nowIso,
            ]
          );
        }

        if (nextStatus === 'Approved') {
          const [otherPending] = await conn.execute(
            `SELECT id, user_id FROM applications
             WHERE pet_id = ? AND id != ? AND status = 'Pending'`,
            [target.pet_id, target.id]
          );

          await conn.execute(
            `UPDATE applications
             SET status = 'Rejected', updated_at = ?
             WHERE pet_id = ? AND id != ? AND status = 'Pending'`,
            [nowIso, target.pet_id, target.id]
          );

          for (const other of otherPending) {
            if (other.user_id) {
              await conn.execute(
                `INSERT INTO notifications (user_id, type, message, related_id, is_read, created_at)
                 VALUES (?, 'application_status', ?, ?, 0, ?)`,
                [
                  other.user_id,
                  `Your application for ${target.pet_name} is rejected.`,
                  other.id,
                  nowIso,
                ]
              );
            }
          }

          await conn.execute(
            `UPDATE pets SET status = 'Adopted', updated_at = ? WHERE id = ?`,
            [nowIso, target.pet_id]
          );
        }
      });

      const [updatedAppRows] = await db.execute(`${APP_SELECT} WHERE a.id = ?`, [target.id]);
      const [updatedPetRows] = await db.execute(`${PET_SELECT} WHERE p.id = ?`, [target.pet_id]);

      sendJson(res, 200, {
        message: `Application ${nextStatus.toLowerCase()}`,
        application: formatApplication(updatedAppRows[0]),
        pet: formatPet(updatedPetRows[0]),
      });
    }
  );

  router.patch(
    '/api/applications/:id/visit',
    auth.requireAuth,
    auth.requireRole('adopter'),
    async ({ params, body, user, res }) => {
      const [targetRows] = await db.execute(`${APP_SELECT} WHERE a.id = ?`, [params.id]);
      const target = targetRows[0];
      if (!target) {
        throw new HttpError(404, 'Application not found.');
      }

      const isOwner =
        target.user_id === user.id ||
        String(target.user_email).toLowerCase() === user.email.toLowerCase();
      if (!isOwner) {
        throw new HttpError(403, 'You can only book a visit for your own application.');
      }
      if (target.status !== 'Approved') {
        throw new HttpError(409, 'You can book a visit only after your application is approved.');
      }

      const visitValue = String(body.visit || '').trim();
      const visitDate = new Date(visitValue);
      if (!visitValue || Number.isNaN(visitDate.getTime())) {
        throw new HttpError(400, 'Please provide a valid visit date and time.');
      }
      if (visitDate.getTime() <= Date.now()) {
        throw new HttpError(400, 'Visit date and time must be in the future.');
      }

      const nowIso = new Date().toISOString();
      await runInTransaction(db, async (conn) => {
        await conn.execute('UPDATE applications SET visit = ?, updated_at = ? WHERE id = ?', [
          visitValue,
          nowIso,
          target.id,
        ]);

        await conn.execute(
          `INSERT INTO notifications (user_id, type, message, related_id, is_read, created_at)
           VALUES (?, 'visit_booked', ?, ?, 0, ?)`,
          [
            target.pet_shelter_id,
            `${target.applicant} booked a meet and greet visit for ${target.pet_name}.`,
            target.id,
            nowIso,
          ]
        );
      });

      const [updatedRows] = await db.execute(`${APP_SELECT} WHERE a.id = ?`, [target.id]);
      sendJson(res, 200, {
        message: 'Visit booked',
        application: formatApplication(updatedRows[0]),
      });
    }
  );

  router.delete(
    '/api/applications/:id',
    auth.requireAuth,
    auth.requireRole('adopter'),
    async ({ params, user, res }) => {
      const [rows] = await db.execute(`${APP_SELECT} WHERE a.id = ?`, [params.id]);
      const target = rows[0];
      if (!target) {
        throw new HttpError(404, 'Application not found.');
      }

      const isOwner =
        target.user_id === user.id ||
        String(target.user_email).toLowerCase() === user.email.toLowerCase();
      if (!isOwner) {
        throw new HttpError(403, 'You can only withdraw your own application.');
      }
      if (target.status !== 'Pending') {
        throw new HttpError(409, 'Only pending applications can be withdrawn.');
      }

      await db.execute('DELETE FROM applications WHERE id = ?', [target.id]);
      sendJson(res, 200, {
        message: `Application for ${target.pet_name} withdrawn`,
        id: target.id,
      });
    }
  );
}
