import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { getConfig } from '../src/config.js';
import { openDatabase } from '../src/db/connection.js';
import { initializeSchema } from '../src/db/schema.js';
import { seedDatabase } from '../src/db/seed.js';
import { createApp } from '../src/app.js';

const cfg = getConfig();
const testDbName = `${cfg.mysql.database}_test`;

let server;
let db;
let baseUrl;
let uploadDir;
let skipReason = null;

let adopterToken;
let shelterToken;
let secondShelterToken;
let createdPetId;
let createdAppId;

async function req(method, urlPath, { body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { status: res.status, headers: res.headers, data: json };
}

before(async () => {
  try {
    db = await openDatabase({ ...cfg.mysql, database: testDbName });
    await db.query('SET FOREIGN_KEY_CHECKS = 0');
    const tables = [
      'password_resets',
      'newsletter_subscribers',
      'contact_messages',
      'stories',
      'notifications',
      'applications',
      'favourites',
      'pets',
      'users',
    ];
    for (const t of tables) {
      await db.query(`DROP TABLE IF EXISTS ${t}`);
    }
    await db.query('SET FOREIGN_KEY_CHECKS = 1');

    await initializeSchema(db);
    await seedDatabase(db);
  } catch (err) {
    skipReason = `MySQL not reachable (${err.message}). Start MySQL and set MYSQL_* in backend/.env to run integration tests.`;
    return;
  }

  uploadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pawconnect-uploads-'));
  const testConfig = {
    ...cfg,
    port: 0,
    host: '127.0.0.1',
    nodeEnv: 'test',
    jwtSecret: 'test-secret-key-for-pawconnect-suite',
    uploadDir,
    corsOrigins: ['http://localhost:5173'],
    seedOnStart: false,
  };

  server = createApp({ db, config: testConfig });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  if (db) {
    await db.query(`DROP DATABASE IF EXISTS \`${testDbName}\``);
    await db.end();
  }
  if (uploadDir) fs.rmSync(uploadDir, { recursive: true, force: true });
});

function guard(t) {
  if (skipReason) {
    t.skip(skipReason);
    return true;
  }
  return false;
}

describe('Public & Health Endpoints (MySQL)', () => {
  it('GET /api/health returns ok with mysql-connected', async (t) => {
    if (guard(t)) return;
    const res = await req('GET', '/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.status, 'ok');
    assert.equal(res.data.database, 'mysql-connected');
  });

  it('GET /api/stories returns seeded stories', async (t) => {
    if (guard(t)) return;
    const res = await req('GET', '/api/stories');
    assert.equal(res.status, 200);
    assert.equal(res.data.stories.length, 3);
  });

  it('GET /api/stats returns platform counts', async (t) => {
    if (guard(t)) return;
    const res = await req('GET', '/api/stats');
    assert.equal(res.status, 200);
    assert.equal(res.data.totalPets, 12);
    assert.equal(res.data.partnerShelters, 3);
  });

  it('POST /api/contact validates and stores messages', async (t) => {
    if (guard(t)) return;
    const bad = await req('POST', '/api/contact', {
      body: { name: '', email: 'nope', subject: '', message: 'short' },
    });
    assert.equal(bad.status, 400);
    assert.ok(bad.data.details.email);

    const ok = await req('POST', '/api/contact', {
      body: {
        name: 'Karthik',
        email: 'karthik@example.com',
        subject: 'Adoption question',
        message: 'Hi, I would love to learn more about Bruno.',
      },
    });
    assert.equal(ok.status, 201);
    assert.ok(ok.data.id);
  });

  it('POST /api/newsletter subscribes idempotently', async (t) => {
    if (guard(t)) return;
    const first = await req('POST', '/api/newsletter', {
      body: { email: 'news@example.com' },
    });
    assert.equal(first.status, 201);
    assert.equal(first.data.alreadySubscribed, false);

    const second = await req('POST', '/api/newsletter', {
      body: { email: 'news@example.com' },
    });
    assert.equal(second.status, 200);
    assert.equal(second.data.alreadySubscribed, true);
  });
});

describe('Auth & Profile (MySQL)', () => {
  it('logs in seeded adopter and shelter accounts', async (t) => {
    if (guard(t)) return;
    const a = await req('POST', '/api/auth/login', {
      body: { email: 'adopter@pawconnect.com', password: 'demo123' },
    });
    assert.equal(a.status, 200);
    assert.equal(a.data.user.role, 'adopter');
    assert.equal(a.data.user.password_hash, undefined);
    adopterToken = a.data.token;

    const s = await req('POST', '/api/auth/login', {
      body: { email: 'shelter@pawconnect.com', password: 'demo123' },
    });
    assert.equal(s.status, 200);
    assert.equal(s.data.user.role, 'shelter');
    shelterToken = s.data.token;

    const s2 = await req('POST', '/api/auth/login', {
      body: { email: 'care@secondchance.org', password: 'demo123' },
    });
    assert.equal(s2.status, 200);
    secondShelterToken = s2.data.token;
  });

  it('rejects wrong password and duplicate registration', async (t) => {
    if (guard(t)) return;
    const bad = await req('POST', '/api/auth/login', {
      body: { email: 'adopter@pawconnect.com', password: 'wrong' },
    });
    assert.equal(bad.status, 401);

    const dup = await req('POST', '/api/auth/register', {
      body: {
        name: 'Dup User',
        email: 'adopter@pawconnect.com',
        phone: '9876543210',
        password: 'password123',
        role: 'adopter',
      },
    });
    assert.equal(dup.status, 409);
  });

  it('registers a new adopter, fetches /me, updates profile and checks stats', async (t) => {
    if (guard(t)) return;
    const reg = await req('POST', '/api/auth/register', {
      body: {
        name: 'Anu S',
        email: 'anu@example.com',
        phone: '9876501234',
        password: 'password123',
        confirm: 'password123',
        role: 'adopter',
      },
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.data.token);

    const me = await req('GET', '/api/auth/me', { token: reg.data.token });
    assert.equal(me.status, 200);
    assert.equal(me.data.user.email, 'anu@example.com');

    const upd = await req('PATCH', '/api/users/me', {
      token: reg.data.token,
      body: { city: 'Madurai', newPetAlerts: false },
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.data.user.city, 'Madurai');
    assert.equal(upd.data.user.newPetAlerts, false);

    const stats = await req('GET', '/api/users/me/stats', { token: reg.data.token });
    assert.equal(stats.status, 200);
    assert.equal(stats.data.profileCompletion, 100);
  });
});

describe('Pets & Matching (MySQL)', () => {
  it('filters, searches, matches and fetches details with similar pets', async (t) => {
    if (guard(t)) return;
    const all = await req('GET', '/api/pets');
    assert.equal(all.status, 200);
    assert.equal(all.data.total, 12);

    const filtered = await req('GET', '/api/pets?type=Dog&loc=Chennai');
    assert.equal(filtered.status, 200);
    assert.ok(filtered.data.pets.length >= 1);
    assert.ok(filtered.data.pets.every((p) => p.type === 'Dog' && p.location === 'Chennai'));

    const paged = await req('GET', '/api/pets?limit=3&offset=0');
    assert.equal(paged.status, 200);
    assert.equal(paged.data.pets.length, 3);

    const match = await req('GET', '/api/pets/match?home=Apartment&time=Under%201%20hour&exp=No');
    assert.equal(match.status, 200);
    assert.equal(match.data.matches.length, 3);
    assert.ok(match.data.matches[0].matchScore >= match.data.matches[1].matchScore);

    const brunoId = filtered.data.pets.find((p) => p.name === 'Bruno').id;
    const detail = await req('GET', `/api/pets/${brunoId}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.data.pet.name, 'Bruno');
    assert.equal(detail.data.pet.shelter.name, 'Paws Haven Shelter');
    assert.ok(Array.isArray(detail.data.similar));
  });

  it('enforces shelter-only and ownership rules for CRUD', async (t) => {
    if (guard(t)) return;
    const payload = {
      name: 'Milo',
      type: 'Puppy',
      breed: 'Indie Mix',
      age: '4 months',
      gender: 'Male',
      size: 'Small',
      location: 'Chennai',
      description: 'Happy little pup looking for a loving home.',
      health: 'Dewormed and healthy.',
      vaccination: 'Partially vaccinated',
      requirements: 'Indoor family home.',
    };

    const denied = await req('POST', '/api/pets', { token: adopterToken, body: payload });
    assert.equal(denied.status, 403);

    const created = await req('POST', '/api/pets', { token: shelterToken, body: payload });
    assert.equal(created.status, 201);
    assert.equal(created.data.pet.name, 'Milo');
    createdPetId = created.data.pet.id;

    const wrongShelter = await req('PATCH', `/api/pets/${createdPetId}`, {
      token: secondShelterToken,
      body: { location: 'Coimbatore' },
    });
    assert.equal(wrongShelter.status, 403);

    const updated = await req('PATCH', `/api/pets/${createdPetId}`, {
      token: shelterToken,
      body: { location: 'Coimbatore' },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.data.pet.location, 'Coimbatore');
  });

  it('uploads and serves a base64 image safely', async (t) => {
    if (guard(t)) return;
    const tinyPng =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const up = await req('POST', '/api/uploads', {
      token: shelterToken,
      body: { dataUrl: tinyPng },
    });
    assert.equal(up.status, 201);
    assert.ok(up.data.url.startsWith('/uploads/'));

    const fetched = await fetch(`${baseUrl}${up.data.url}`);
    assert.equal(fetched.status, 200);
    assert.equal(fetched.headers.get('content-type'), 'image/png');
  });
});

describe('Favourites, Applications, Visits & Notifications (MySQL)', () => {
  it('toggles favourites for an adopter', async (t) => {
    if (guard(t)) return;
    const on = await req('POST', `/api/favourites/${createdPetId}/toggle`, { token: adopterToken });
    assert.equal(on.status, 200);
    assert.equal(on.data.fav, true);

    const off = await req('POST', `/api/favourites/${createdPetId}/toggle`, { token: adopterToken });
    assert.equal(off.status, 200);
    assert.equal(off.data.fav, false);
  });

  it('runs full adoption lifecycle atomically', async (t) => {
    if (guard(t)) return;
    const appBody = {
      petId: createdPetId,
      applicant: 'Demo Adopter',
      email: 'adopter@pawconnect.com',
      phone: '9000000001',
      age: 26,
      address: '10 Anna Nagar',
      city: 'Chennai',
      occupation: 'Engineer',
      housing: 'Apartment',
      experience: 'Yes',
      owns: 'No',
      reason: 'We have been wanting a playful puppy for years and are ready.',
      care: 'Daily morning and evening walks, vet visits, and plenty of love.',
      terms: true,
    };

    const submitted = await req('POST', '/api/applications', {
      token: adopterToken,
      body: appBody,
    });
    assert.equal(submitted.status, 201);
    createdAppId = submitted.data.application.id;

    const dup = await req('POST', '/api/applications', {
      token: adopterToken,
      body: appBody,
    });
    assert.equal(dup.status, 409);

    const secondAdopter = await req('POST', '/api/auth/register', {
      body: {
        name: 'Vikram K',
        email: 'vikram@example.com',
        phone: '9876543000',
        password: 'password123',
        role: 'adopter',
      },
    });
    const secondApp = await req('POST', '/api/applications', {
      token: secondAdopter.data.token,
      body: { ...appBody, applicant: 'Vikram K', email: 'vikram@example.com', phone: '9876543000' },
    });
    assert.equal(secondApp.status, 201);

    const forbiddenApprove = await req('PATCH', `/api/applications/${createdAppId}/status`, {
      token: secondShelterToken,
      body: { status: 'Approved' },
    });
    assert.equal(forbiddenApprove.status, 403);

    const approved = await req('PATCH', `/api/applications/${createdAppId}/status`, {
      token: shelterToken,
      body: { status: 'Approved' },
    });
    assert.equal(approved.status, 200);
    assert.equal(approved.data.application.status, 'Approved');
    assert.equal(approved.data.pet.status, 'Adopted');

    const vikramAppCheck = await req('GET', `/api/applications/${secondApp.data.application.id}`, {
      token: secondAdopter.data.token,
    });
    assert.equal(vikramAppCheck.status, 200);
    assert.equal(vikramAppCheck.data.application.status, 'Rejected');

    const futureVisit = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16);
    const visit = await req('PATCH', `/api/applications/${createdAppId}/visit`, {
      token: adopterToken,
      body: { visit: futureVisit },
    });
    assert.equal(visit.status, 200);
    assert.equal(visit.data.application.visit, futureVisit);

    const notifs = await req('GET', '/api/notifications', { token: adopterToken });
    assert.equal(notifs.status, 200);
    assert.ok(notifs.data.unreadCount >= 1);

    const readAll = await req('PATCH', '/api/notifications/read-all', { token: adopterToken });
    assert.equal(readAll.status, 200);

    const notifsAfter = await req('GET', '/api/notifications', { token: adopterToken });
    assert.equal(notifsAfter.data.unreadCount, 0);

    const del = await req('DELETE', `/api/pets/${createdPetId}`, { token: shelterToken });
    assert.equal(del.status, 200);
  });

  it('rejects unauthenticated requests to protected routes', async (t) => {
    if (guard(t)) return;
    const res = await req('GET', '/api/applications');
    assert.equal(res.status, 401);
  });
});
