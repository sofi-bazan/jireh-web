import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import express from 'express';
import { loadConfig } from '../server/config.js';
import { errorHandler } from '../server/middleware/index.js';
import { seedDatabase } from '../server/lib/seed.js';
import { upsertAdmin } from '../server/lib/admin.js';
import { AdminUser, Category, Product } from '../server/models/index.js';
import { CATEGORIES, INITIAL_PRODUCTS } from '../src/data/initialProducts.js';
import { clearDb, loginToken, makeApp, startTestDb, stopTestDb } from './helpers.js';

const app = makeApp();

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearDb);

describe('Operación y seguridad transversal', () => {
  it('[REQ-7.1] /api/health y /api/db-status informan estado sin exponer host ni URI', async () => {
    for (const path of ['/api/health', '/api/db-status']) {
      const res = await request(app).get(path).expect(200);
      expect(res.body.status).toBe('connected');
      const text = JSON.stringify(res.body);
      expect(text).not.toMatch(/mongodb(\+srv)?:\/\/|127\.0\.0\.1|localhost|jireh_test_/);
      expect(res.body).not.toHaveProperty('host');
      expect(res.body).not.toHaveProperty('databaseName');
    }
  });

  it('[REQ-7.1] informa error claro si falta MONGODB_URI', async () => {
    const res = await request(makeApp({ MONGODB_URI: undefined })).get('/api/health').expect(200);
    expect(res.body.status).toBe('error');
    expect(res.body.message).toMatch(/MONGODB_URI/);
  });

  it('[REQ-7.2] error no controlado → 500 sin stack; JSON mal formado → 400', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const boom = express();
    boom.get('/x', () => { throw new Error('detalle interno secreto'); });
    boom.use(errorHandler);
    const res = await request(boom).get('/x').expect(500);
    expect(res.body).toEqual({ error: 'Error interno del servidor.' });
    spy.mockRestore();

    const token = await loginToken(app);
    const bad = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send('{"name": "roto",')
      .expect(400);
    expect(bad.body.error).toMatch(/JSON/);
  });

  it('[REQ-7.3] no existe /api/db-connect', async () => {
    await request(app).post('/api/db-connect').send({ uri: 'mongodb://evil.example.com/x' }).expect(404);
  });

  it('[REQ-7.4] envía cabeceras de seguridad y oculta X-Powered-By', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('[REQ-7.5] cuerpo mayor a 100 KB → 413', async () => {
    const token = await loginToken(app);
    await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'x', description: 'a'.repeat(120 * 1024) })
      .expect(413);
  });

  it('[REQ-7.6] en producción no arranca sin JWT_SECRET de 32+ caracteres', () => {
    expect(() => loadConfig({ NODE_ENV: 'production' })).toThrow(/JWT_SECRET/);
    expect(() => loadConfig({ NODE_ENV: 'production', JWT_SECRET: 'corto' })).toThrow(/JWT_SECRET/);
    expect(() => loadConfig({ NODE_ENV: 'production', JWT_SECRET: 'x'.repeat(32) })).not.toThrow();
    expect(() => loadConfig({ NODE_ENV: 'development' })).not.toThrow();
  });

  it('[REQ-7.7] rutas inexistentes bajo /api responden 404 en JSON', async () => {
    const res = await request(app).get('/api/no-existe').expect(404);
    expect(res.headers['content-type']).toMatch(/json/);
    expect(res.body.error).toBeTruthy();
  });

  it('[REQ-7.7] la API también responde bajo /.netlify/functions/api (riesgo R4)', async () => {
    const res = await request(app).get('/.netlify/functions/api/health').expect(200);
    expect(res.body.api).toBe('ok');
  });
});

describe('Datos iniciales', () => {
  it('[REQ-8.1] el seed carga categorías y catálogo y es idempotente (P3)', async () => {
    const first = await seedDatabase();
    expect(first.categories).toBe(CATEGORIES.length - 1); // sin "all"
    expect(first.products).toBe(INITIAL_PRODUCTS.length);
    expect(INITIAL_PRODUCTS.length).toBeGreaterThanOrEqual(40); // objetivo O5

    // Una edición de la propietaria no se pisa al volver a correr el seed.
    await Product.updateOne({ sku: INITIAL_PRODUCTS[0].id }, { price: 1 });
    const second = await seedDatabase();
    expect(second).toEqual(first);
    expect((await Product.findOne({ sku: INITIAL_PRODUCTS[0].id })).price).toBe(1);

    // El orden del catálogo original se respeta y las imágenes existen en el build (/images/...).
    const res = await request(app).get('/api/products').expect(200);
    expect(res.body.products[0].name).toBe(INITIAL_PRODUCTS[0].name);
    expect(res.body.products.every((p) => p.image.startsWith('/images/'))).toBe(true);
    expect(await Category.countDocuments()).toBe(first.categories);
  });

  it('[REQ-8.2] create-admin sobre un usuario existente reemplaza el hash e incrementa tokenVersion', async () => {
    const { created } = await upsertAdmin('marisa', 'primera-clave-123');
    expect(created).toBe(true);
    const before = await AdminUser.findOne({ username: 'marisa' }).lean();
    const again = await upsertAdmin('Marisa', 'segunda-clave-456');
    expect(again.created).toBe(false);
    const after = await AdminUser.findOne({ username: 'marisa' }).lean();
    expect(after.passwordHash).not.toBe(before.passwordHash);
    expect(after.tokenVersion).toBe(before.tokenVersion + 1);
    expect(await AdminUser.countDocuments()).toBe(1);
    await expect(upsertAdmin('marisa', 'corta')).rejects.toThrow(/10 caracteres/);
  });
});
