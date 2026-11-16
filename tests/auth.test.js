import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { AdminUser, Category, Product, StoreConfig } from '../server/models/index.js';
import { upsertAdmin } from '../server/lib/admin.js';
import {
  ADMIN, TEST_SECRET, assertNoInternalKeys, clearDb, loginToken, makeApp, startTestDb, stopTestDb,
} from './helpers.js';

const app = makeApp();

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearDb);

const login = (body) => request(app).post('/api/auth/login').send(body);

describe('Login', () => {
  it('[REQ-4.1] credenciales correctas devuelven token, vencimiento y usuario', async () => {
    await upsertAdmin(ADMIN.username, ADMIN.password);
    const res = await login({ username: 'Marisa', password: ADMIN.password }).expect(200);
    expect(res.body).toMatchObject({ expiresIn: '8h', user: { username: 'marisa' } });
    const payload = jwt.verify(res.body.token, TEST_SECRET);
    expect(payload).toMatchObject({ tv: 0 });
    expect(payload.exp - payload.iat).toBe(8 * 3600);
    assertNoInternalKeys(res.body);
  });

  it('[REQ-4.2] mismo 401 y mismo mensaje para usuario inexistente y clave incorrecta', async () => {
    await upsertAdmin(ADMIN.username, ADMIN.password);
    const a = await login({ username: 'nadie', password: 'loquesea123' }).expect(401);
    const b = await login({ username: ADMIN.username, password: 'incorrecta123' }).expect(401);
    expect(a.body).toEqual(b.body);
    expect(a.body.token).toBeUndefined();
  });

  it('[REQ-4.5] bloquea con 429 tras 5 fallos por IP y un login exitoso reinicia el contador', async () => {
    await upsertAdmin(ADMIN.username, ADMIN.password);
    const bad = { username: ADMIN.username, password: 'incorrecta123' };

    for (let i = 0; i < 4; i++) await login(bad).expect(401);
    await login(ADMIN).expect(200); // reinicia
    for (let i = 0; i < 5; i++) await login(bad).expect(401);

    const locked = await login(ADMIN).expect(429); // incluso con la clave correcta
    expect(Number(locked.headers['retry-after'])).toBeGreaterThan(0);

    // Otra IP (cabecera que fija el edge de Netlify) no está bloqueada.
    await login(ADMIN).set('x-nf-client-connection-ip', '10.0.0.99').expect(200);
  });
});

describe('Protección de escrituras', () => {
  const writes = [
    ['post', '/api/products', { name: 'X producto', category: 'mates', price: 1 }],
    ['put', '/api/products/6650f0f0f0f0f0f0f0f0f0f0', { price: 1 }],
    ['delete', '/api/products/6650f0f0f0f0f0f0f0f0f0f0'],
    ['post', '/api/categories', { slug: 'nueva', name: 'Nueva' }],
    ['put', '/api/categories/mates', { name: 'X' }],
    ['delete', '/api/categories/mates'],
    ['put', '/api/config', { whatsappNumber: '5491100000000' }],
    ['post', '/api/uploads/signature'],
  ];

  it('[REQ-4.3] toda escritura sin token, con token inválido, vencido o con alg "none" responde 401 sin modificar datos', async () => {
    const { user } = await upsertAdmin(ADMIN.username, ADMIN.password);
    await Category.create({ slug: 'mates', name: 'Mates' });
    const before = [await Product.countDocuments(), await Category.countDocuments(), await StoreConfig.countDocuments()];

    const sub = String(user._id);
    const tokens = [
      null,
      'basura',
      jwt.sign({ sub, tv: 0 }, 'otro-secreto-cualquiera-de-32-caracteres!!'),
      jwt.sign({ sub, tv: 0, exp: Math.floor(Date.now() / 1000) - 60 }, TEST_SECRET),
      `${Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url')}.${Buffer.from(JSON.stringify({ sub, tv: 0 })).toString('base64url')}.`,
    ];

    for (const [method, path, body] of writes) {
      for (const t of tokens) {
        const req = request(app)[method](path);
        if (t) req.set('Authorization', `Bearer ${t}`);
        await req.send(body ?? {}).expect(401);
      }
    }
    const after = [await Product.countDocuments(), await Category.countDocuments(), await StoreConfig.countDocuments()];
    expect(after).toEqual(before); // propiedad P2
  });

  it('[REQ-4.4] la contraseña solo se guarda como hash bcrypt (cost ≥ 10)', async () => {
    await upsertAdmin(ADMIN.username, ADMIN.password);
    const doc = await AdminUser.findOne({ username: ADMIN.username }).lean();
    expect(doc.passwordHash).not.toContain(ADMIN.password);
    const [, , cost] = doc.passwordHash.split('$');
    expect(doc.passwordHash).toMatch(/^\$2[aby]\$/);
    expect(Number(cost)).toBeGreaterThanOrEqual(10);
    const json = JSON.stringify((await AdminUser.findById(doc._id)).toJSON());
    expect(json).not.toMatch(/passwordHash|\$2[aby]\$/);
  });

  it('[REQ-4.6] /api/auth/me devuelve el usuario con token válido y 401 sin token', async () => {
    const token = await loginToken(app);
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`).expect(200);
    expect(res.body).toEqual({ user: { username: ADMIN.username } });
    await request(app).get('/api/auth/me').expect(401);
  });

  it('[REQ-4.7] un cambio de contraseña invalida los tokens emitidos antes', async () => {
    const token = await loginToken(app);
    await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`).expect(200);
    await upsertAdmin(ADMIN.username, 'otra-clave-nueva-456');
    await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`).expect(401);
  });
});
