/**
 * Utilidades de test: base Mongo real y descartable + app lista para Supertest.
 * - Si existe MONGODB_TEST_URI se usa esa instancia (cada archivo crea su propia base).
 * - Si no, se levanta mongodb-memory-server (es lo que usa la CI de GitHub).
 */
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../server/app.js';
import { loadConfig } from '../server/config.js';
import { upsertAdmin } from '../server/lib/admin.js';
import { Category } from '../server/models/index.js';

let memoryServer;

export const TEST_SECRET = 'secreto-de-prueba-con-mas-de-32-caracteres!!';
export const ADMIN = { username: 'marisa', password: 'clave-segura-123' };

export async function startTestDb() {
  let base = process.env.MONGODB_TEST_URI;
  if (!base) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    base = memoryServer.getUri();
  }
  const dbName = `jireh_test_${crypto.randomBytes(4).toString('hex')}`;
  const url = new URL(base);
  url.pathname = `/${dbName}`;
  await mongoose.connect(url.toString(), { serverSelectionTimeoutMS: 5000 });
  return url.toString();
}

export async function stopTestDb() {
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
  if (memoryServer) await memoryServer.stop();
}

export async function clearDb() {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

export function makeConfig(overrides = {}) {
  return loadConfig({
    NODE_ENV: 'test',
    JWT_SECRET: TEST_SECRET,
    MONGODB_URI: 'mongodb://ya-conectado-por-el-test',
    ...overrides,
  });
}

export function makeApp(overrides) {
  return createApp({ config: makeConfig(overrides) });
}

export async function seedCategories(slugs = ['biblias', 'mates', 'tazas']) {
  await Category.insertMany(slugs.map((slug, i) => ({ slug, name: slug.toUpperCase(), order: i + 1 })));
}

export async function loginToken(app) {
  await upsertAdmin(ADMIN.username, ADMIN.password);
  const res = await request(app).post('/api/auth/login').send(ADMIN).expect(200);
  return res.body.token;
}

/** P1 (design.md): ninguna respuesta expone claves internas. */
export function assertNoInternalKeys(body) {
  const text = JSON.stringify(body);
  for (const key of ['"_id"', '"__v"', '"passwordHash"', '"searchText"']) {
    if (text.includes(key)) throw new Error(`La respuesta expone ${key}: ${text.slice(0, 200)}`);
  }
}
