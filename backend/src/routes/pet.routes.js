import { HttpError, sendJson } from '../lib/http.js';
import { formatPet, FALLBACK_IMAGES } from '../lib/formatters.js';
import { validatePetInput, parseAgeYears } from '../lib/validators.js';

const PET_SELECT = `
  SELECT p.*, u.name AS shelter_name, u.phone AS shelter_phone, u.email AS shelter_email
  FROM pets p
  JOIN users u ON u.id = p.shelter_id
`;

function computeMatchScore(pet, { home, time, exp }) {
  let score = 0;
  if (home === 'Apartment') {
    score += pet.size === 'Small' ? 3 : pet.size === 'Medium' ? 1 : 0;
  } else if (home) {
    score += 2;
  }

  if (time === 'Under 1 hour') {
    score += ['Cat', 'Rabbit', 'Other'].includes(pet.type) ? 3 : 0;
  } else if (time === 'More than 3 hours') {
    score += ['Dog', 'Puppy'].includes(pet.type) ? 3 : 1;
  } else if (time) {
    score += 2;
  }

  if (exp === 'No') {
    score += ['Puppy', 'Kitten'].includes(pet.type) ? 0 : 2;
  } else if (exp) {
    score += 1;
  }

  return score;
}

export function registerPetRoutes(router, { db, auth }) {
  router.get('/api/pets/match', async ({ query, res }) => {
    const home = query.get('home') || '';
    const time = query.get('time') || '';
    const exp = query.get('exp') || '';
    const limit = Math.min(Math.max(Number(query.get('limit') || 3), 1), 20);

    const [rows] = await db.query(`${PET_SELECT} WHERE p.status = 'Available'`);
    const matches = rows
      .map((row) => {
        const pet = formatPet(row);
        return { ...pet, matchScore: computeMatchScore(pet, { home, time, exp }) };
      })
      .sort((a, b) => b.matchScore - a.matchScore || b.created - a.created)
      .slice(0, limit);

    sendJson(res, 200, { matches, criteria: { home, time, exp } });
  });

  router.get('/api/pets', async ({ query, res }) => {
    const conditions = [];
    const params = [];

    const q = (query.get('q') || '').trim();
    if (q) {
      conditions.push('(LOWER(p.name) LIKE ? OR LOWER(p.breed) LIKE ?)');
      const like = `%${q.toLowerCase()}%`;
      params.push(like, like);
    }

    const type = (query.get('type') || '').trim();
    if (type) {
      conditions.push('p.type = ?');
      params.push(type);
    }

    const age = (query.get('age') || '').trim();
    if (age === 'u1') {
      conditions.push('p.age_yrs < 1');
    } else if (age === '13') {
      conditions.push('p.age_yrs >= 1 AND p.age_yrs <= 3');
    } else if (age === '4') {
      conditions.push('p.age_yrs > 3');
    }

    const gender = (query.get('gender') || '').trim();
    if (gender) {
      conditions.push('p.gender = ?');
      params.push(gender);
    }

    const loc = (query.get('loc') || query.get('location') || '').trim();
    if (loc) {
      conditions.push('p.location = ?');
      params.push(loc);
    }

    const size = (query.get('size') || '').trim();
    if (size) {
      conditions.push('p.size = ?');
      params.push(size);
    }

    const status = (query.get('status') || '').trim();
    if (status) {
      conditions.push('p.status = ?');
      params.push(status);
    }

    const shelterId = query.get('shelterId');
    if (shelterId && Number.isInteger(Number(shelterId))) {
      conditions.push('p.shelter_id = ?');
      params.push(Number(shelterId));
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sort = query.get('sort') === 'old' ? 'ASC' : 'DESC';

    const [[countRow]] = await db.execute(
      `SELECT COUNT(*) AS count FROM pets p ${whereClause}`,
      params
    );
    const total = Number(countRow.count);

    let sql = `${PET_SELECT} ${whereClause} ORDER BY p.created ${sort}, p.id ${sort}`;
    const limitParam = query.get('limit');
    const offsetParam = query.get('offset');
    if (limitParam !== null && Number.isInteger(Number(limitParam)) && Number(limitParam) > 0) {
      const limit = Math.min(Math.trunc(Number(limitParam)), 100);
      const offset = Math.max(Math.trunc(Number(offsetParam || 0)), 0);
      sql += ` LIMIT ${limit} OFFSET ${offset}`;
    }

    const [rows] = await db.execute(sql, params);
    const pets = rows.map(formatPet);

    const [locRows] = await db.query('SELECT DISTINCT location FROM pets ORDER BY location ASC');
    const locations = locRows.map((r) => r.location);

    const [catRows] = await db.query('SELECT type, COUNT(*) AS count FROM pets GROUP BY type');
    const categoryCounts = Object.fromEntries(catRows.map((r) => [r.type, Number(r.count)]));

    sendJson(res, 200, { pets, total, locations, categoryCounts });
  });

  router.get('/api/shelter/pets', auth.requireAuth, auth.requireRole('shelter'), async ({ user, res }) => {
    const [rows] = await db.execute(
      `${PET_SELECT} WHERE p.shelter_id = ? ORDER BY p.created DESC, p.id DESC`,
      [user.id]
    );
    const pets = rows.map(formatPet);
    sendJson(res, 200, { pets, total: pets.length });
  });

  router.get('/api/pets/:id', async ({ params, res }) => {
    const petId = Number(params.id);
    if (!Number.isInteger(petId) || petId <= 0) {
      throw new HttpError(400, 'Invalid pet ID.');
    }
    const [rows] = await db.execute(`${PET_SELECT} WHERE p.id = ?`, [petId]);
    if (rows.length === 0) {
      throw new HttpError(404, 'Pet not found.');
    }
    const pet = formatPet(rows[0]);
    const [similarRows] = await db.execute(
      `${PET_SELECT} WHERE p.type = ? AND p.id != ? ORDER BY p.created DESC LIMIT 4`,
      [pet.type, pet.id]
    );
    const similar = similarRows.map(formatPet);

    sendJson(res, 200, { pet, similar });
  });

  router.post('/api/pets', auth.requireAuth, auth.requireRole('shelter'), async ({ body, user, res }) => {
    const errors = validatePetInput(body, false);
    if (Object.keys(errors).length > 0) {
      throw new HttpError(400, 'Validation failed.', errors);
    }

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const ageYrs =
      body.ageYrs !== undefined && Number(body.ageYrs) >= 0
        ? Number(body.ageYrs)
        : parseAgeYears(body.age);
    const personality =
      Array.isArray(body.personality) && body.personality.length > 0
        ? body.personality.map((p) => p.trim()).filter(Boolean)
        : ['Friendly', 'Gentle'];
    const img = (body.img && String(body.img).trim()) || FALLBACK_IMAGES[body.type];
    const vaccination = body.vaccination || 'Fully vaccinated';
    const status = body.status || 'Available';

    const [insertResult] = await db.execute(
      `INSERT INTO pets (
         name, type, breed, age, age_yrs, gender, size, location, status,
         img, description, personality, health, vaccination, requirements,
         shelter_id, created, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        body.name.trim(),
        body.type,
        body.breed.trim(),
        body.age.trim(),
        ageYrs,
        body.gender,
        body.size,
        body.location.trim(),
        status,
        img,
        body.description.trim(),
        JSON.stringify(personality),
        body.health.trim(),
        vaccination,
        body.requirements.trim(),
        user.id,
        nowMs,
        nowIso,
        nowIso,
      ]
    );

    const [rows] = await db.execute(`${PET_SELECT} WHERE p.id = ?`, [insertResult.insertId]);
    sendJson(res, 201, {
      message: 'Pet listing added',
      pet: formatPet(rows[0]),
    });
  });

  async function handleUpdatePet({ params, body, user, res }) {
    const petId = Number(params.id);
    if (!Number.isInteger(petId) || petId <= 0) {
      throw new HttpError(400, 'Invalid pet ID.');
    }
    const [existingRows] = await db.execute('SELECT * FROM pets WHERE id = ?', [petId]);
    const existing = existingRows[0];
    if (!existing) {
      throw new HttpError(404, 'Pet not found.');
    }
    if (existing.shelter_id !== user.id) {
      throw new HttpError(403, 'You can only update your own shelter listings.');
    }

    const errors = validatePetInput(body, true);
    if (Object.keys(errors).length > 0) {
      throw new HttpError(400, 'Validation failed.', errors);
    }

    const updates = [];
    const values = [];
    const map = {
      name: 'name',
      type: 'type',
      breed: 'breed',
      age: 'age',
      gender: 'gender',
      size: 'size',
      location: 'location',
      status: 'status',
      img: 'img',
      description: 'description',
      health: 'health',
      vaccination: 'vaccination',
      requirements: 'requirements',
    };

    for (const [key, col] of Object.entries(map)) {
      if (body[key] !== undefined) {
        const val = typeof body[key] === 'string' ? body[key].trim() : body[key];
        updates.push(`${col} = ?`);
        values.push(key === 'img' && !val ? FALLBACK_IMAGES[body.type || existing.type] : val);
      }
    }

    if (body.ageYrs !== undefined && Number(body.ageYrs) >= 0) {
      updates.push('age_yrs = ?');
      values.push(Number(body.ageYrs));
    } else if (body.age !== undefined) {
      updates.push('age_yrs = ?');
      values.push(parseAgeYears(body.age));
    }

    if (body.personality !== undefined) {
      updates.push('personality = ?');
      values.push(JSON.stringify(body.personality.map((p) => p.trim()).filter(Boolean)));
    }

    updates.push('updated_at = ?');
    values.push(new Date().toISOString());
    values.push(petId);

    await db.execute(`UPDATE pets SET ${updates.join(', ')} WHERE id = ?`, values);
    const [updatedRows] = await db.execute(`${PET_SELECT} WHERE p.id = ?`, [petId]);

    sendJson(res, 200, {
      message: 'Pet listing updated',
      pet: formatPet(updatedRows[0]),
    });
  }

  router.patch('/api/pets/:id', auth.requireAuth, auth.requireRole('shelter'), handleUpdatePet);
  router.put('/api/pets/:id', auth.requireAuth, auth.requireRole('shelter'), handleUpdatePet);

  router.delete('/api/pets/:id', auth.requireAuth, auth.requireRole('shelter'), async ({ params, user, res }) => {
    const petId = Number(params.id);
    if (!Number.isInteger(petId) || petId <= 0) {
      throw new HttpError(400, 'Invalid pet ID.');
    }
    const [existingRows] = await db.execute('SELECT id, shelter_id FROM pets WHERE id = ?', [petId]);
    const existing = existingRows[0];
    if (!existing) {
      throw new HttpError(404, 'Pet not found.');
    }
    if (existing.shelter_id !== user.id) {
      throw new HttpError(403, 'You can only delete your own shelter listings.');
    }

    await db.execute('DELETE FROM pets WHERE id = ?', [petId]);
    sendJson(res, 200, { message: 'Pet listing deleted', id: petId });
  });
}
