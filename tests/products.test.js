import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { Product } from '../server/models/index.js';
import {
  assertNoInternalKeys, clearDb, loginToken, makeApp, seedCategories, startTestDb, stopTestDb,
} from './helpers.js';

const app = makeApp();
let token;
const auth = () => ({ Authorization: `Bearer ${token}` });

const base = { name: 'Mate Torpedo de Algarrobo', category: 'mates', price: 18500 };

async function createProduct(data = {}) {
  const res = await request(app).post('/api/products').set(auth()).send({ ...base, ...data }).expect(201);
  return res.body.product;
}

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(async () => {
  await clearDb();
  await seedCategories();
  token = await loginToken(app);
});

describe('Catálogo público', () => {
  it('[REQ-1.1] lista { total, products } del más reciente al más antiguo', async () => {
    await createProduct({ name: 'Primero' });
    await new Promise((r) => setTimeout(r, 15));
    await createProduct({ name: 'Segundo' });
    const res = await request(app).get('/api/products').expect(200);
    expect(res.body.total).toBe(2);
    expect(res.body.products.map((p) => p.name)).toEqual(['Segundo', 'Primero']);
  });

  it('[REQ-1.2] filtra por categoría', async () => {
    await createProduct({ name: 'Biblia RVR', category: 'biblias' });
    await createProduct({ name: 'Mate camionero', category: 'mates' });
    const res = await request(app).get('/api/products?category=biblias').expect(200);
    expect(res.body.products.map((p) => p.name)).toEqual(['Biblia RVR']);
  });

  it('[REQ-1.3] busca sin distinguir mayúsculas ni acentos, en nombre, descripción y etiqueta', async () => {
    await createProduct({ name: 'Devocional Diario', description: 'Lecturas de oración' });
    await createProduct({ name: 'Taza Fe', category: 'tazas', tag: 'Más vendido' });
    await createProduct({ name: 'Llavero cruz' });
    const a = await request(app).get('/api/products?q=ORACION').expect(200);
    expect(a.body.products.map((p) => p.name)).toEqual(['Devocional Diario']);
    const b = await request(app).get('/api/products?q=mas vendido').expect(200);
    expect(b.body.products.map((p) => p.name)).toEqual(['Taza Fe']);
    const c = await request(app).get('/api/products?q=devoción').expect(200);
    expect(c.body.total).toBe(1);
  });

  it('[REQ-1.3] trata el texto como literal (sin inyección de regex)', async () => {
    await createProduct({ name: 'Agenda 2027' });
    const res = await request(app).get('/api/products?q=.*').expect(200);
    expect(res.body.total).toBe(0);
    await request(app).get('/api/products?q=(((').expect(200);
  });

  it('[REQ-1.4] available=true devuelve solo disponibles', async () => {
    await createProduct({ name: 'Con stock' });
    await createProduct({ name: 'Agotado', available: false });
    const res = await request(app).get('/api/products?available=true').expect(200);
    expect(res.body.products.map((p) => p.name)).toEqual(['Con stock']);
  });

  it('[REQ-1.5] devuelve un producto por id y 404 si no existe o el id es inválido', async () => {
    const p = await createProduct();
    const ok = await request(app).get(`/api/products/${p.id}`).expect(200);
    expect(ok.body.product.name).toBe(base.name);
    await request(app).get('/api/products/6650f0f0f0f0f0f0f0f0f0f0').expect(404);
    await request(app).get('/api/products/no-es-un-id').expect(404);
  });

  it('[REQ-1.6] expone el contrato del frontend sin claves internas', async () => {
    await createProduct({ tag: 'Artesanal' });
    const res = await request(app).get('/api/products').expect(200);
    const [p] = res.body.products;
    for (const k of ['id', 'name', 'category', 'price', 'description', 'available', 'image', 'tag', 'featured']) {
      expect(p).toHaveProperty(k);
    }
    expect(typeof p.id).toBe('string');
    assertNoInternalKeys(res.body);
  });
});

describe('Gestión de productos (admin)', () => {
  it('[REQ-3.1] crea un producto válido y lo persiste', async () => {
    const res = await request(app).post('/api/products').set(auth()).send(base).expect(201);
    expect(res.body.message).toMatch(/creado/i);
    expect(res.body.product).toMatchObject({ ...base, available: true, featured: false });
    expect(await Product.countDocuments()).toBe(1);
    assertNoInternalKeys(res.body);
  });

  it('[REQ-3.2] rechaza datos faltantes o inválidos con detalle por campo', async () => {
    const res = await request(app).post('/api/products').set(auth()).send({ name: 'A', price: -5 }).expect(400);
    const paths = res.body.details.map((d) => d.path);
    expect(paths).toEqual(expect.arrayContaining(['name', 'price', 'category']));
    await request(app).post('/api/products').set(auth()).send({ ...base, price: 10.5 }).expect(400);
    expect(await Product.countDocuments()).toBe(0);
  });

  it('[REQ-3.3] rechaza una categoría inexistente', async () => {
    const res = await request(app).post('/api/products').set(auth()).send({ ...base, category: 'zapatillas' }).expect(400);
    expect(res.body.details[0].path).toBe('category');
  });

  it('[REQ-3.4] actualiza solo los campos enviados (p. ej. marcar agotado) y 404 si no existe', async () => {
    const p = await createProduct({ description: 'Original' });
    const res = await request(app).put(`/api/products/${p.id}`).set(auth()).send({ available: false }).expect(200);
    expect(res.body.product).toMatchObject({ available: false, description: 'Original', price: base.price });
    const renamed = await request(app).put(`/api/products/${p.id}`).set(auth()).send({ name: 'Mate Imperial' }).expect(200);
    expect(renamed.body.product.name).toBe('Mate Imperial');
    const found = await request(app).get('/api/products?q=imperial').expect(200);
    expect(found.body.total).toBe(1); // searchText se recalculó
    await request(app).put('/api/products/6650f0f0f0f0f0f0f0f0f0f0').set(auth()).send({ price: 1 }).expect(404);
  });

  it('[REQ-3.5] borra un producto y 404 si no existe', async () => {
    const p = await createProduct();
    const res = await request(app).delete(`/api/products/${p.id}`).set(auth()).expect(200);
    expect(res.body.message).toMatch(/eliminado/i);
    expect(await Product.countDocuments()).toBe(0);
    await request(app).delete(`/api/products/${p.id}`).set(auth()).expect(404);
  });

  it('[REQ-3.6] acepta imágenes https o rutas relativas y rechaza otros esquemas', async () => {
    await createProduct({ image: 'https://res.cloudinary.com/demo/image/upload/v1/jireh/mate.jpg' });
    await createProduct({ image: '/images/category_mates_custom.jpg' });
    for (const image of ['javascript:alert(1)', 'http://inseguro.com/a.jpg', '//evil.com/a.jpg', 'data:image/png;base64,AAA']) {
      await request(app).post('/api/products').set(auth()).send({ ...base, image }).expect(400);
    }
  });

  it('[REQ-3.7] ignora campos fuera del contrato', async () => {
    const res = await request(app)
      .post('/api/products')
      .set(auth())
      .send({ ...base, _id: '6650f0f0f0f0f0f0f0f0f0f0', createdAt: '2000-01-01', isAdmin: true, searchText: 'x' })
      .expect(201);
    expect(res.body.product.id).not.toBe('6650f0f0f0f0f0f0f0f0f0f0');
    const doc = await Product.findById(res.body.product.id).lean();
    expect(doc.isAdmin).toBeUndefined();
    expect(doc.createdAt.getFullYear()).toBeGreaterThan(2000);
    expect(doc.searchText).toContain('mate torpedo');
  });
});
