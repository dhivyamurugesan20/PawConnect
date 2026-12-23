import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { getConfig } from '../config.js';
import { openDatabase, runInTransaction } from './connection.js';
import { initializeSchema } from './schema.js';
import { hashPassword } from '../lib/crypto.js';

const unsplash = (id) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=900&q=80`;

const SEED_USERS = [
  {
    name: 'Demo Adopter',
    email: 'adopter@pawconnect.com',
    phone: '9000000001',
    city: 'Chennai',
    password: 'demo123',
    role: 'adopter',
  },
  {
    name: 'Paws Haven Shelter',
    email: 'shelter@pawconnect.com',
    phone: '+91 98400 11223',
    city: 'Chennai',
    password: 'demo123',
    role: 'shelter',
  },
  {
    name: 'Second Chance Rescue',
    email: 'care@secondchance.org',
    phone: '+91 98410 44556',
    city: 'Bengaluru',
    password: 'demo123',
    role: 'shelter',
  },
  {
    name: 'Tail Waggers Home',
    email: 'team@tailwaggers.org',
    phone: '+91 98420 77889',
    city: 'Hyderabad',
    password: 'demo123',
    role: 'shelter',
  },
];

const PET_ROWS = [
  ['Bruno', 'Dog', 'Golden Retriever', '2 years', 2, 'Male', 'Large', 'Chennai', 'Available', '1552053831-71594a27632d', 'Gentle giant who loves fetch and belly rubs. Great with kids.', ['Friendly', 'Playful', 'Loyal']],
  ['Luna', 'Cat', 'Siamese', '1 year', 1, 'Female', 'Small', 'Bengaluru', 'Available', '1513360371669-4adf3dd7dff8', 'Chatty lap cat who follows you from room to room.', ['Affectionate', 'Vocal', 'Curious']],
  ['Coco', 'Puppy', 'Beagle', '4 months', 0.3, 'Female', 'Small', 'Hyderabad', 'Available', '1537151625747-768eb6cf92b2', 'Curious pup with a big nose and endless energy.', ['Energetic', 'Sweet', 'Clever']],
  ['Mittens', 'Kitten', 'Domestic Shorthair', '3 months', 0.25, 'Female', 'Small', 'Chennai', 'Available', '1518791841217-8f162f1e1131', 'Tiny, fluffy and fearless. Already litter trained.', ['Playful', 'Cuddly', 'Bold']],
  ['Thumper', 'Rabbit', 'Holland Lop', '1 year', 1, 'Male', 'Small', 'Coimbatore', 'Available', '1585110396000-c9ffd4e4b308', 'Calm bunny who enjoys fresh greens and gentle pets.', ['Calm', 'Gentle', 'Shy']],
  ['Max', 'Dog', 'Siberian Husky', '3 years', 3, 'Male', 'Large', 'Mumbai', 'Pending', '1605568427561-40dd23c2acea', 'Athletic and talkative. Needs an active family and a secure yard.', ['Active', 'Vocal', 'Smart']],
  ['Simba', 'Cat', 'Orange Tabby', '2 years', 2, 'Male', 'Medium', 'Chennai', 'Available', '1574158622682-e40e69881006', 'Easygoing tabby who loves sunny windows and treats.', ['Relaxed', 'Social', 'Greedy']],
  ['Biscuit', 'Puppy', 'Labrador', '5 months', 0.4, 'Male', 'Medium', 'Pune', 'Available', '1587300003388-59208cc962cb', 'Bouncy lab pup learning sit and shake.', ['Eager', 'Friendly', 'Goofy']],
  ['Shadow', 'Cat', 'Bombay', '5 years', 5, 'Male', 'Medium', 'Bengaluru', 'Available', '1533738363-b7f9aef128ce', 'Quiet black cat looking for a calm home.', ['Quiet', 'Loyal', 'Independent']],
  ['Daisy', 'Dog', 'Corgi', '4 years', 4, 'Female', 'Medium', 'Madurai', 'Available', '1612536057832-2ff7ead58194', 'Cheerful corgi who adores walks and people.', ['Cheerful', 'Social', 'Stubborn']],
  ['Pepper', 'Other', 'Guinea Pig', '1 year', 1, 'Female', 'Small', 'Chennai', 'Available', '1548767797-d8c844163c4c', 'Squeaky little friend who greets you at feeding time.', ['Chatty', 'Gentle', 'Curious']],
  ['Rocky', 'Dog', 'Indian Pariah', '6 years', 6, 'Male', 'Medium', 'Trichy', 'Available', '1583337130417-3346a1be7dee', 'Street-smart senior, calm and extremely loyal.', ['Calm', 'Loyal', 'Protective']],
];

const SEED_APPS = [
  {
    id: 'a1',
    petName: 'Bruno',
    userEmail: 'priya@example.com',
    applicant: 'Priya Raman',
    email: 'priya@example.com',
    phone: '9876543210',
    city: 'Chennai',
    housing: 'House',
    reason: 'We have a big garden and a lot of love to give.',
    date: '2026-12-10',
    status: 'Pending',
  },
  {
    id: 'a2',
    petName: 'Luna',
    userEmail: 'arjun@example.com',
    applicant: 'Arjun Mehta',
    email: 'arjun@example.com',
    phone: '9812345678',
    city: 'Bengaluru',
    housing: 'Apartment',
    reason: 'Looking for a calm companion for work-from-home days.',
    date: '2026-12-05',
    status: 'Pending',
  },
  {
    id: 'a3',
    petName: 'Simba',
    userEmail: 'adopter@pawconnect.com',
    applicant: 'Demo Adopter',
    email: 'adopter@pawconnect.com',
    phone: '9000000001',
    city: 'Chennai',
    housing: 'Apartment',
    reason: 'Simba would be a perfect fit for our family.',
    date: '2026-12-12',
    status: 'Pending',
  },
  {
    id: 'a4',
    petName: 'Daisy',
    userEmail: 'adopter@pawconnect.com',
    applicant: 'Demo Adopter',
    email: 'adopter@pawconnect.com',
    phone: '9000000001',
    city: 'Chennai',
    housing: 'Apartment',
    reason: 'Daisy loves walks and so do we.',
    date: '2026-11-28',
    status: 'Approved',
  },
];

const SEED_STORIES = [
  {
    pet: 'Max',
    family: 'The Nair Family',
    date: 'March 2026',
    img: unsplash('1605568427561-40dd23c2acea'),
    text: 'Max now hikes every weekend with the kids. He sleeps at the foot of their beds like he always lived here.',
  },
  {
    pet: 'Whiskers',
    family: 'Kavya & Rohit',
    date: 'June 2026',
    img: unsplash('1514888286974-6c03e2ca1dba'),
    text: 'Whiskers was shy for a week. Now she greets us at the door every evening.',
  },
  {
    pet: 'Duke',
    family: 'The Iyer Family',
    date: 'September 2026',
    img: unsplash('1591769225440-811ad7d6eab3'),
    text: 'Duke turned our quiet home into a happy, noisy one. Best decision we ever made.',
  },
];

export async function seedDatabase(pool, { force = false } = {}) {
  const [[{ count: existingUsers }]] = await pool.query('SELECT COUNT(*) AS count FROM users');
  const [[{ count: existingPets }]] = await pool.query('SELECT COUNT(*) AS count FROM pets');
  const [[{ count: existingStories }]] = await pool.query('SELECT COUNT(*) AS count FROM stories');

  if (!force && existingUsers > 0 && existingPets > 0 && existingStories > 0) {
    return { seeded: false };
  }

  return runInTransaction(pool, async (conn) => {
    const nowIso = new Date().toISOString();
    const nowMs = Date.now();

    for (const u of SEED_USERS) {
      await conn.execute(
        `INSERT IGNORE INTO users (name, email, phone, city, password_hash, role, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [u.name, u.email, u.phone, u.city, hashPassword(u.password), u.role, nowIso]
      );
    }

    const [[s1]] = await conn.execute('SELECT id FROM users WHERE email = ?', ['shelter@pawconnect.com']);
    const [[s2]] = await conn.execute('SELECT id FROM users WHERE email = ?', ['care@secondchance.org']);
    const [[s3]] = await conn.execute('SELECT id FROM users WHERE email = ?', ['team@tailwaggers.org']);
    const [[adopter]] = await conn.execute('SELECT id FROM users WHERE email = ?', ['adopter@pawconnect.com']);
    const shelterIds = [s1.id, s2.id, s3.id];

    if (force || existingPets === 0) {
      for (let i = 0; i < PET_ROWS.length; i++) {
        const r = PET_ROWS[i];
        const created = nowMs - i * 86400000;
        const createdIso = new Date(created).toISOString();
        await conn.execute(
          `INSERT INTO pets (
             name, type, breed, age, age_yrs, gender, size, location, status,
             img, description, personality, health, vaccination, requirements,
             shelter_id, created, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            r[0],
            r[1],
            r[2],
            r[3],
            r[4],
            r[5],
            r[6],
            r[7],
            r[8],
            unsplash(r[9]),
            r[10],
            JSON.stringify(r[11]),
            'Health check done, dewormed and in good condition.',
            i % 4 === 3 ? 'Partially vaccinated' : 'Fully vaccinated',
            'Stable home, regular vet visits, and a commitment to lifelong care.',
            shelterIds[i % 3],
            created,
            createdIso,
            createdIso,
          ]
        );
      }
    }

    const [[{ count: existingApps }]] = await conn.query('SELECT COUNT(*) AS count FROM applications');
    if (force || existingApps === 0) {
      for (const a of SEED_APPS) {
        const [[linkedUser]] = await conn.execute('SELECT id FROM users WHERE email = ?', [a.userEmail]);
        const [[petRow]] = await conn.execute('SELECT id, name FROM pets WHERE name = ? LIMIT 1', [a.petName]);
        if (!petRow) continue;

        const [insertResult] = await conn.execute(
          `INSERT IGNORE INTO applications (
             id, pet_id, user_id, user_email, applicant, email, phone,
             city, housing, reason, care, date, status, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?)`,
          [
            a.id,
            petRow.id,
            linkedUser ? linkedUser.id : null,
            a.userEmail,
            a.applicant,
            a.email,
            a.phone,
            a.city,
            a.housing,
            a.reason,
            a.date,
            a.status,
            nowIso,
            nowIso,
          ]
        );

        if (insertResult.affectedRows > 0 && linkedUser && linkedUser.id === adopter.id) {
          await conn.execute(
            `INSERT INTO notifications (user_id, type, message, related_id, is_read, created_at)
             VALUES (?, 'application_status', ?, ?, 0, ?)`,
            [adopter.id, `Your application for ${petRow.name} is ${a.status.toLowerCase()}.`, a.id, nowIso]
          );
        }
      }
    }

    if (force || existingStories === 0) {
      for (const s of SEED_STORIES) {
        await conn.execute(
          `INSERT IGNORE INTO stories (pet, family, date, img, text)
           VALUES (?, ?, ?, ?, ?)`,
          [s.pet, s.family, s.date, s.img, s.text]
        );
      }
    }

    return { seeded: true };
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const cfg = getConfig();
  const pool = await openDatabase(cfg.mysql);
  try {
    await initializeSchema(pool);
    const result = await seedDatabase(pool);
    console.log(result.seeded ? 'MySQL database seeded successfully.' : 'MySQL database already seeded.');
  } finally {
    await pool.end();
  }
}
