/**
 * Carga inicial idempotente (REQ-8.1): upsert de categorías por slug y de productos por sku.
 * Correrlo N veces deja la base igual que correrlo una vez.
 */
import { Category, Product, StoreConfig, DEFAULT_STORE_CONFIG, buildSearchText } from '../models/index.js';
import { CATEGORIES, INITIAL_PRODUCTS } from '../../src/data/initialProducts.js';

/** Upsert de las categorías del catálogo inicial por slug (no pisa nombres editados). */
export async function ensureCategories() {
  const categories = CATEGORIES.filter((c) => c.id !== 'all');
  await Category.bulkWrite(
    categories.map((c, i) => ({
      updateOne: {
        filter: { slug: c.id },
        update: { $setOnInsert: { slug: c.id, name: c.name, order: i + 1 } },
        upsert: true,
      },
    }))
  );
  return categories.length;
}

/**
 * Documento de producto a partir de un ítem del catálogo inicial.
 * createdAt decreciente (base - i s) para que "más reciente primero" respete el orden del catálogo original.
 */
export function toProductDoc(p, i, base, image = p.image) {
  const doc = {
    sku: p.id,
    name: p.name,
    category: p.category,
    price: p.price,
    description: p.description ?? '',
    available: p.available ?? true,
    image,
    featured: Boolean(p.featured),
    ...(p.tag && { tag: p.tag }),
  };
  doc.searchText = buildSearchText(doc);
  const ts = new Date(base - i * 1000);
  return { ...doc, createdAt: ts, updatedAt: ts };
}

export async function seedDatabase({ log = () => {} } = {}) {
  const categoryCount = await ensureCategories();
  log(`Categorías: ${categoryCount} verificadas.`);

  const base = Date.now();
  await Product.bulkWrite(
    INITIAL_PRODUCTS.map((p, i) => ({
      updateOne: {
        filter: { sku: p.id },
        // $setOnInsert: si la propietaria ya editó el producto, el seed NO pisa sus cambios.
        update: { $setOnInsert: toProductDoc(p, i, base) },
        upsert: true,
      },
    })),
    { timestamps: false }
  );
  log(`Productos: ${INITIAL_PRODUCTS.length} verificados.`);

  await StoreConfig.updateOne(
    { key: 'main' },
    { $setOnInsert: { key: 'main', ...DEFAULT_STORE_CONFIG } },
    { upsert: true }
  );
  log('Configuración de la tienda verificada.');

  return {
    categories: await Category.countDocuments(),
    products: await Product.countDocuments(),
  };
}
