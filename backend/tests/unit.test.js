import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  hashPassword,
  verifyPassword,
  signJwt,
  verifyJwt,
  generateId,
  generateResetToken,
} from '../src/lib/crypto.js';
import {
  isEmail,
  isPhone,
  isRequired,
  parseAgeYears,
  isSafeImageUrl,
  validateRegister,
  validatePetInput,
  validateApplicationInput,
  validateContactInput,
} from '../src/lib/validators.js';
import { formatUser, formatPet } from '../src/lib/formatters.js';

describe('Crypto helpers', () => {
  it('hashes and verifies passwords with scrypt', () => {
    const hash = hashPassword('demo123');
    assert.ok(hash.includes(':'));
    assert.notEqual(hash, 'demo123');
    assert.equal(verifyPassword('demo123', hash), true);
    assert.equal(verifyPassword('wrongpass', hash), false);
    assert.equal(verifyPassword('demo123', 'malformed'), false);
  });

  it('signs and verifies HS256 JWTs and rejects tampering', () => {
    const secret = 'unit-test-secret';
    const token = signJwt({ sub: 7, role: 'adopter' }, secret, 60);
    const payload = verifyJwt(token, secret);
    assert.equal(payload.sub, 7);
    assert.equal(payload.role, 'adopter');

    assert.equal(verifyJwt(token, 'wrong-secret'), null);
    assert.equal(verifyJwt(`${token}x`, secret), null);
    assert.equal(verifyJwt('not-a-jwt', secret), null);
  });

  it('generates unique prefixed IDs and hex reset tokens', () => {
    const a = generateId('a');
    const b = generateId('a');
    assert.ok(a.startsWith('a'));
    assert.notEqual(a, b);
    const t = generateResetToken();
    assert.equal(t.length, 48);
  });
});

describe('Validators', () => {
  it('checks email, phone, and required fields', () => {
    assert.equal(isEmail('adopter@pawconnect.com'), true);
    assert.equal(isEmail('invalid-email'), false);
    assert.equal(isPhone('+91 98400 11223'), true);
    assert.equal(isPhone('123'), false);
    assert.equal(isRequired('hello'), true);
    assert.equal(isRequired('   '), false);
  });

  it('parses pet ages accurately across weeks, months, and years', () => {
    assert.equal(parseAgeYears('2 years'), 2);
    assert.equal(parseAgeYears('6 months'), 0.5);
    assert.equal(parseAgeYears('26 weeks'), 0.5);
    assert.equal(parseAgeYears('unknown'), null);
  });

  it('rejects unsafe image URLs', () => {
    assert.equal(isSafeImageUrl('https://images.unsplash.com/photo-1'), true);
    assert.equal(isSafeImageUrl('/uploads/abc.png'), true);
    assert.equal(isSafeImageUrl('data:image/png;base64,AAAA'), true);
    assert.equal(isSafeImageUrl('javascript:alert(1)'), false);
  });

  it('validates registration, pet, application, and contact payloads', () => {
    assert.deepEqual(
      validateRegister({
        name: 'Priya',
        email: 'priya@example.com',
        phone: '9876543210',
        password: 'password123',
        confirm: 'password123',
        role: 'adopter',
      }),
      {}
    );
    assert.ok(validateRegister({ name: '', email: 'x', phone: '1', password: '12' }).email);

    assert.deepEqual(
      validatePetInput({
        name: 'Bruno',
        type: 'Dog',
        breed: 'Golden Retriever',
        age: '2 years',
        gender: 'Male',
        size: 'Large',
        location: 'Chennai',
        description: 'Friendly dog',
        health: 'Healthy',
        requirements: 'Loving home',
      }),
      {}
    );
    assert.ok(validatePetInput({ type: 'Dragon' }, true).type);

    assert.ok(validateApplicationInput({ petId: 0, age: 15, reason: 'short', care: 'short' }).terms);
    assert.ok(validateContactInput({ name: 'A', email: 'bad', subject: 'Hi', message: 'short' }).message);
  });
});

describe('Formatters', () => {
  it('strips password hashes from formatted users', () => {
    const u = formatUser({
      id: 1,
      name: 'Demo',
      email: 'demo@pawconnect.com',
      phone: '9000000001',
      city: 'Chennai',
      password_hash: 'secret-hash',
      role: 'adopter',
      email_app_updates: 1,
      new_pet_alerts: 0,
      created_at: '2026-12-23T00:00:00.000Z',
    });
    assert.equal(u.password_hash, undefined);
    assert.equal(u.emailAppUpdates, true);
    assert.equal(u.newPetAlerts, false);
  });

  it('parses pet personality JSON safely', () => {
    const p = formatPet({
      id: 1,
      name: 'Bruno',
      type: 'Dog',
      breed: 'Golden Retriever',
      age: '2 years',
      age_yrs: 2,
      gender: 'Male',
      size: 'Large',
      location: 'Chennai',
      status: 'Available',
      img: 'https://example.com/bruno.jpg',
      description: 'Good boy',
      personality: '["Friendly","Loyal"]',
      health: 'Healthy',
      vaccination: 'Fully vaccinated',
      requirements: 'Care',
      shelter_id: 2,
      shelter_name: 'Paws Haven',
      shelter_phone: '9840011223',
      shelter_email: 'hello@pawshaven.org',
      created: 123,
      created_at: '2026-12-23T00:00:00.000Z',
      updated_at: '2026-12-23T00:00:00.000Z',
    });
    assert.deepEqual(p.personality, ['Friendly', 'Loyal']);
    assert.equal(p.shelter.name, 'Paws Haven');
  });
});
