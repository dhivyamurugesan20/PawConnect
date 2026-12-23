import { HttpError, sendJson } from '../lib/http.js';
import { formatPet } from '../lib/formatters.js';

const FAV_PETS_SELECT = `
  SELECT p.*, u.name AS shelter_name, u.phone AS shelter_phone, u.email AS shelter_email
  FROM favourites f
  JOIN pets p ON p.id = f.pet_id
  JOIN users u ON u.id = p.shelter_id
  WHERE f.user_id = ?
  ORDER BY f.created_at DESC
`;

async function getFavState(db, userId) {
  const [rows] = await db.execute(FAV_PETS_SELECT, [userId]);
  const pets = rows.map(formatPet);
  return {
    petIds: pets.map((p) => p.id),
    pets,
  };
}

export function registerFavouriteRoutes(router, { db, auth }) {
  router.get('/api/favourites', auth.requireAuth, async ({ user, res }) => {
    sendJson(res, 200, await getFavState(db, user.id));
  });

  router.post('/api/favourites/:petId/toggle', auth.requireAuth, async ({ params, user, res }) => {
    const petId = Number(params.petId);
    if (!Number.isInteger(petId) || petId <= 0) {
      throw new HttpError(400, 'Invalid pet ID.');
    }
    const [petRows] = await db.execute('SELECT id FROM pets WHERE id = ?', [petId]);
    if (petRows.length === 0) {
      throw new HttpError(404, 'Pet not found.');
    }

    const [existingRows] = await db.execute(
      'SELECT 1 FROM favourites WHERE user_id = ? AND pet_id = ?',
      [user.id, petId]
    );

    if (existingRows.length > 0) {
      await db.execute('DELETE FROM favourites WHERE user_id = ? AND pet_id = ?', [user.id, petId]);
      sendJson(res, 200, {
        message: 'Removed from favourites',
        fav: false,
        ...(await getFavState(db, user.id)),
      });
    } else {
      await db.execute('INSERT INTO favourites (user_id, pet_id, created_at) VALUES (?, ?, ?)', [
        user.id,
        petId,
        new Date().toISOString(),
      ]);
      sendJson(res, 200, {
        message: 'Added to favourites',
        fav: true,
        ...(await getFavState(db, user.id)),
      });
    }
  });

  router.post('/api/favourites/:petId', auth.requireAuth, async ({ params, user, res }) => {
    const petId = Number(params.petId);
    if (!Number.isInteger(petId) || petId <= 0) {
      throw new HttpError(400, 'Invalid pet ID.');
    }
    const [petRows] = await db.execute('SELECT id FROM pets WHERE id = ?', [petId]);
    if (petRows.length === 0) {
      throw new HttpError(404, 'Pet not found.');
    }
    await db.execute(
      'INSERT IGNORE INTO favourites (user_id, pet_id, created_at) VALUES (?, ?, ?)',
      [user.id, petId, new Date().toISOString()]
    );
    sendJson(res, 200, {
      message: 'Added to favourites',
      fav: true,
      ...(await getFavState(db, user.id)),
    });
  });

  router.delete('/api/favourites/:petId', auth.requireAuth, async ({ params, user, res }) => {
    const petId = Number(params.petId);
    if (!Number.isInteger(petId) || petId <= 0) {
      throw new HttpError(400, 'Invalid pet ID.');
    }
    await db.execute('DELETE FROM favourites WHERE user_id = ? AND pet_id = ?', [user.id, petId]);
    sendJson(res, 200, {
      message: 'Removed from favourites',
      fav: false,
      ...(await getFavState(db, user.id)),
    });
  });
}
