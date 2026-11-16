import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { Category } from '../server/models/index.js';
import { clearDb, loginToken, makeApp, startTestDb, stopTestDb } from './helpers.js';

const app = makeApp();
let token;
const auth = () => ({ Authorization: `Bearer ${token}` });

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(async () => {
  await clearDb();
  token = await loginToken(app);
});

describe('Categorías', () => {
  it('[REQ-2.1] lista ordenada por order y nombre, con id = slug', async () => {
    await Category.insertMany([
      { slug: 'tazas', name: 'Tazas', order: 2 },
      { slug: 'biblias', name: 'Biblias', order: 1 },
      { slug: 'agendas', name: 'Agendas', order: 2 },
    ]);
    const res = await request(app).get('/api/categories').expect(200);
    expect(res.body.categories).toEqual([
      { id: 'biblias', name: 'Biblias', order: 1 },
      { id: 'agendas', name: 'Agendas', order: 2 },
      { id: 'tazas', name: 'Tazas', order: 2 },
    ]);
  });

  it('[REQ-2.2] crea una categoría con slug válido y rechaza slugs inválidos', async () => {
    const res = await request(app).post('/api/categories').set(auth())
      .send({ slug: 'juegos-de-mesa', name: 'Juegos de mesa', order: 8 }).expect(201);
    expect(res.body.category).toEqual({ id: 'juegos-de-mesa', name: 'Juegos de mesa', order: 8 });
    await request(app).post('/api/categories').set(auth()).send({ slug: 'Con Espacios!', name: 'X' }).expect(400);
  });

  it('[REQ-2.3] 409 si el slug ya existe', async () => {
    await request(app).post('/api/categories').set(auth()).send({ slug: 'mates', name: 'Mates' }).expect(201);
    await request(app).post('/api/categories').set(auth()).send({ slug: 'mates', name: 'Otra' }).expect(409);
  });

  it('[REQ-2.4] edita nombre/orden, el slug es inmutable, 404 si no existe', async () => {
    await request(app).post('/api/categories').set(auth()).send({ slug: 'mates', name: 'Mates' }).expect(201);
    const res = await request(app).put('/api/categories/mates').set(auth())
      .send({ name: 'Mates personalizados', order: 3, slug: 'otro' }).expect(200);
    expect(res.body.category).toEqual({ id: 'mates', name: 'Mates personalizados', order: 3 });
    await request(app).put('/api/categories/inexistente').set(auth()).send({ name: 'Nada' }).expect(404);
  });

  it('[REQ-2.5] no borra categorías con productos; sí las vacías', async () => {
    await request(app).post('/api/categories').set(auth()).send({ slug: 'mates', name: 'Mates' }).expect(201);
    await request(app).post('/api/categories').set(auth()).send({ slug: 'vacia', name: 'Vacía' }).expect(201);
    await request(app).post('/api/products').set(auth()).send({ name: 'Mate', category: 'mates', price: 100 }).expect(201);
    const blocked = await request(app).delete('/api/categories/mates').set(auth()).expect(409);
    expect(blocked.body.error).toMatch(/1 producto/);
    await request(app).delete('/api/categories/vacia').set(auth()).expect(200);
    expect(await Category.countDocuments()).toBe(1);
  });
});
