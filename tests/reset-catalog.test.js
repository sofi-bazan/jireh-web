import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { resetCatalog } from '../server/lib/resetCatalog.js';
import { Category, Product } from '../server/models/index.js';
import { INITIAL_PRODUCTS } from '../src/data/initialProducts.js';
import { clearDb, makeConfig, startTestDb, stopTestDb } from './helpers.js';

const CLOUDINARY_ENV = {
  CLOUDINARY_CLOUD_NAME: 'jireh-demo',
  CLOUDINARY_API_KEY: '123456789',
  CLOUDINARY_API_SECRET: 'abcd-secreto-cloudinary',
};
const cloudinary = makeConfig(CLOUDINARY_ENV).cloudinary;

// Una foto por producto, con el sku como clave (alcanza para probar el contrato).
const photos = {
  photos: Object.fromEntries(INITIAL_PRODUCTS.map((p) => [p.id, `https://images.example.com/${p.id}.jpg`])),
  products: Object.fromEntries(INITIAL_PRODUCTS.map((p) => [p.id, p.id])),
};

function fakeUploader({ failOn } = {}) {
  const calls = [];
  const upload = async (url, opts) => {
    calls.push({ url, opts });
    if (opts.public_id === failOn) throw new Error('timeout de Cloudinary');
    return { secure_url: `https://res.cloudinary.com/jireh-demo/image/upload/v1/${opts.folder}/${opts.public_id}.jpg` };
  };
  return { upload, calls };
}

async function insertOldProducts() {
  await Category.create({ slug: 'biblias', name: 'Biblias', order: 1 });
  await Product.create([
    { sku: 'viejo-1', name: 'Producto viejo', category: 'biblias', price: 100, image: '/images/a.jpg' },
    { sku: 'marisa-1', name: 'Cargado por Marisa', category: 'biblias', price: 200 },
  ]);
}

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(async () => {
  await clearDb();
  await insertOldProducts();
});

describe('Renovación del catálogo', () => {
  it('[REQ-9.1] sin --confirm no modifica la base ni sube fotos e informa los conteos', async () => {
    const up = fakeUploader();
    const result = await resetCatalog({ photos, cloudinary, uploader: up.upload, confirm: false });

    expect(result).toMatchObject({ dryRun: true, toDelete: 2, toCreate: INITIAL_PRODUCTS.length });
    expect(up.calls).toHaveLength(0);
    expect(await Product.countDocuments()).toBe(2);
  });

  it('[REQ-9.2] con --confirm sube las fotos, borra todo y crea el catálogo con URLs https de Cloudinary', async () => {
    const up = fakeUploader();
    const result = await resetCatalog({ photos, cloudinary, uploader: up.upload, confirm: true });

    expect(result).toMatchObject({ deleted: 2, created: INITIAL_PRODUCTS.length });
    expect(up.calls).toHaveLength(Object.keys(photos.photos).length);
    expect(up.calls[0].url).toMatch(/^https:\/\/images\.example\.com\//);
    expect(up.calls[0].opts).toMatchObject({ folder: 'jireh/productos/catalogo', overwrite: true });

    const products = await Product.find().lean();
    expect(products).toHaveLength(INITIAL_PRODUCTS.length);
    expect(products.some((p) => p.sku === 'marisa-1')).toBe(false);
    for (const p of products) {
      expect(p.image).toMatch(/^https:\/\/res\.cloudinary\.com\/.+\/catalogo\//);
      expect(p.searchText).toBeTruthy();
    }
    expect(await Category.countDocuments()).toBe(7);
  });

  it('[REQ-9.3] si una foto falla al subir no borra ningún producto', async () => {
    const up = fakeUploader({ failOn: INITIAL_PRODUCTS[3].id });
    await expect(
      resetCatalog({ photos, cloudinary, uploader: up.upload, confirm: true })
    ).rejects.toThrow(/foto/i);
    expect(await Product.countDocuments()).toBe(2);
  });

  it('[REQ-9.3] si un producto del catálogo no tiene foto asignada no toca nada', async () => {
    const incomplete = { photos: photos.photos, products: { ...photos.products } };
    delete incomplete.products[INITIAL_PRODUCTS[0].id];
    const up = fakeUploader();
    await expect(
      resetCatalog({ photos: incomplete, cloudinary, uploader: up.upload, confirm: true })
    ).rejects.toThrow(INITIAL_PRODUCTS[0].id);
    expect(up.calls).toHaveLength(0);
    expect(await Product.countDocuments()).toBe(2);
  });

  it('[REQ-9.4] sin Cloudinary configurado termina con error sin tocar la base', async () => {
    const up = fakeUploader();
    await expect(
      resetCatalog({ photos, cloudinary: null, uploader: up.upload, confirm: true })
    ).rejects.toThrow(/Cloudinary/);
    expect(up.calls).toHaveLength(0);
    expect(await Product.countDocuments()).toBe(2);
  });

  it('[REQ-9.5] los mensajes no incluyen la URI de Mongo ni credenciales de Cloudinary', async () => {
    const lines = [];
    const up = fakeUploader();
    await resetCatalog({ photos, cloudinary, uploader: up.upload, confirm: true, log: (m) => lines.push(m) });
    const text = lines.join('\n');
    expect(lines.length).toBeGreaterThan(0);
    expect(text).not.toContain(CLOUDINARY_ENV.CLOUDINARY_API_SECRET);
    expect(text).not.toContain(CLOUDINARY_ENV.CLOUDINARY_API_KEY);
    expect(text).not.toMatch(/mongodb(\+srv)?:\/\//);
  });
});
