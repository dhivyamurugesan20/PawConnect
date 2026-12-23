import { HttpError, sendJson } from '../lib/http.js';
import { formatUser } from '../lib/formatters.js';
import { isPhone, isRequired, PET_TYPES } from '../lib/validators.js';

export function registerUserRoutes(router, { db, auth }) {
  router.patch('/api/users/me', auth.requireAuth, async ({ body, userRow, res }) => {
    const errors = {};
    const updates = [];
    const params = [];

    if (body.name !== undefined) {
      if (!isRequired(body.name)) errors.name = 'Name cannot be empty';
      else {
        updates.push('name = ?');
        params.push(body.name.trim());
      }
    }
    if (body.phone !== undefined) {
      if (body.phone !== '' && !isPhone(body.phone)) {
        errors.phone = 'Enter a valid phone number';
      } else {
        updates.push('phone = ?');
        params.push(String(body.phone).trim());
      }
    }
    if (body.city !== undefined) {
      updates.push('city = ?');
      params.push(String(body.city).trim());
    }
    if (body.emailAppUpdates !== undefined) {
      updates.push('email_app_updates = ?');
      params.push(body.emailAppUpdates ? 1 : 0);
    }
    if (body.newPetAlerts !== undefined) {
      updates.push('new_pet_alerts = ?');
      params.push(body.newPetAlerts ? 1 : 0);
    }

    if (Object.keys(errors).length > 0) {
      throw new HttpError(400, 'Validation failed.', errors);
    }

    if (updates.length > 0) {
      params.push(userRow.id);
      await db.execute(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params);
    }

    const [rows] = await db.execute('SELECT * FROM users WHERE id = ?', [userRow.id]);
    const updated = rows[0];
    sendJson(res, 200, {
      message: updated.role === 'shelter' ? 'Shelter profile updated' : 'Profile updated',
      user: formatUser(updated),
    });
  });

  router.get('/api/users/me/stats', auth.requireAuth, async ({ user, res }) => {
    if (user.role === 'adopter') {
      const [[counts]] = await db.execute(
        `SELECT
           COUNT(*) AS total,
           COALESCE(SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END), 0) AS approved,
           COALESCE(SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END), 0) AS pending,
           COALESCE(SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END), 0) AS rejected
         FROM applications
         WHERE user_id = ? OR user_email = ?`,
        [user.id, user.email]
      );

      const [[favRow]] = await db.execute(
        'SELECT COUNT(*) AS count FROM favourites WHERE user_id = ?',
        [user.id]
      );

      const completedFields = [user.name, user.email, user.phone, user.city].filter(Boolean).length;
      const profileCompletion = Math.round((completedFields / 4) * 100);

      sendJson(res, 200, {
        role: 'adopter',
        totalApplications: Number(counts.total || 0),
        approvedApplications: Number(counts.approved || 0),
        pendingApplications: Number(counts.pending || 0),
        rejectedApplications: Number(counts.rejected || 0),
        favouritePets: Number(favRow.count || 0),
        profileCompletion,
      });
      return;
    }

    const [[petCounts]] = await db.execute(
      `SELECT
         COUNT(*) AS total,
         COALESCE(SUM(CASE WHEN status = 'Available' THEN 1 ELSE 0 END), 0) AS available,
         COALESCE(SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END), 0) AS pending,
         COALESCE(SUM(CASE WHEN status = 'Adopted' THEN 1 ELSE 0 END), 0) AS adopted
       FROM pets WHERE shelter_id = ?`,
      [user.id]
    );

    const [[appCounts]] = await db.execute(
      `SELECT
         COUNT(*) AS total,
         COALESCE(SUM(CASE WHEN a.status = 'Pending' THEN 1 ELSE 0 END), 0) AS pending,
         COALESCE(SUM(CASE WHEN a.status = 'Approved' THEN 1 ELSE 0 END), 0) AS approved,
         COALESCE(SUM(CASE WHEN a.status = 'Rejected' THEN 1 ELSE 0 END), 0) AS rejected
       FROM applications a
       JOIN pets p ON p.id = a.pet_id
       WHERE p.shelter_id = ?`,
      [user.id]
    );

    const [byTypeRows] = await db.execute(
      'SELECT type, COUNT(*) AS count FROM pets WHERE shelter_id = ? GROUP BY type',
      [user.id]
    );
    const byTypeMap = Object.fromEntries(byTypeRows.map((r) => [r.type, Number(r.count)]));
    const petsByType = PET_TYPES.map((type) => ({ type, count: byTypeMap[type] || 0 }));

    const applicationsByStatus = [
      { status: 'Pending', count: Number(appCounts.pending || 0) },
      { status: 'Approved', count: Number(appCounts.approved || 0) },
      { status: 'Rejected', count: Number(appCounts.rejected || 0) },
    ];

    const [upcomingVisits] = await db.execute(
      `SELECT a.id, a.visit, a.applicant, a.pet_id AS petId, p.name AS petName
       FROM applications a
       JOIN pets p ON p.id = a.pet_id
       WHERE p.shelter_id = ? AND a.status = 'Approved' AND a.visit IS NOT NULL AND a.visit > ?
       ORDER BY a.visit ASC`,
      [user.id, new Date().toISOString().slice(0, 16)]
    );

    sendJson(res, 200, {
      role: 'shelter',
      totalPets: Number(petCounts.total || 0),
      availablePets: Number(petCounts.available || 0),
      pendingPets: Number(petCounts.pending || 0),
      adoptedPets: Number(petCounts.adopted || 0),
      totalApplications: Number(appCounts.total || 0),
      pendingApplications: Number(appCounts.pending || 0),
      approvedApplications: Number(appCounts.approved || 0),
      rejectedApplications: Number(appCounts.rejected || 0),
      petsByType,
      applicationsByStatus,
      upcomingVisits,
    });
  });
}
