/**
 * Renovación del catálogo (REQ-9.x, design.md D8).
 * Sube a Cloudinary las fotos del catálogo desde su URL de origen, borra TODOS los productos
 * y crea los del catálogo inicial con la URL de Cloudinary de cada foto.
 * El `uploader` se inyecta (en producción: cloudinary.v2.uploader.upload) para poder testear sin red.
 */
import { Product } from '../models/index.js';
import { INITIAL_PRODUCTS } from '../../src/data/initialProducts.js';
import { ensureCategories, toProductDoc } from './seed.js';

/**
 * @param {object} opts
 * @param {{ photos: Record<string,string>, products: Record<string,string> }} opts.photos
 *        photos: clave → URL de origen · products: sku → clave de foto (scripts/catalog-photos.json)
 * @param {object|null} opts.cloudinary  config.cloudinary de loadConfig() (null si no está configurado)
 * @param {(url: string, options: object) => Promise<{ secure_url: string }>} opts.uploader
 * @param {boolean} opts.confirm  false = solo informa (dry-run)
 * @param {(msg: string) => void} [opts.log]
 */
export async function resetCatalog({ photos, cloudinary, uploader, confirm, log = () => {} }) {
  // REQ-9.4: sin Cloudinary no se toca nada.
  if (!cloudinary) {
    throw new Error('Cloudinary no está configurado (faltan CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY o CLOUDINARY_API_SECRET).');
  }

  // REQ-9.3: cada producto debe tener una foto válida antes de empezar.
  const sources = photos?.photos ?? {};
  const assignments = photos?.products ?? {};
  const missing = INITIAL_PRODUCTS.filter((p) => !sources[assignments[p.id]]).map((p) => p.id);
  if (missing.length) {
    throw new Error(`Productos sin foto asignada en catalog-photos.json: ${missing.join(', ')}`);
  }
  const usedKeys = [...new Set(INITIAL_PRODUCTS.map((p) => assignments[p.id]))];

  const toDelete = await Product.countDocuments();

  // REQ-9.1: dry-run.
  if (!confirm) {
    log(`Se borrarían ${toDelete} productos y se crearían ${INITIAL_PRODUCTS.length} (${usedKeys.length} fotos a subir).`);
    return { dryRun: true, toDelete, toCreate: INITIAL_PRODUCTS.length, photos: usedKeys.length };
  }

  // REQ-9.2 / REQ-9.3: subir TODAS las fotos antes de borrar nada.
  const folder = `${cloudinary.folder}/catalogo`;
  const uploaded = {};
  for (const [i, key] of usedKeys.entries()) {
    let result;
    try {
      result = await uploader(sources[key], { folder, public_id: key, overwrite: true, resource_type: 'image' });
    } catch (err) {
      throw new Error(`No se pudo subir la foto "${key}": ${err.message}. No se borró ningún producto.`);
    }
    if (!result?.secure_url?.startsWith('https://')) {
      throw new Error(`Cloudinary no devolvió una URL https para la foto "${key}". No se borró ningún producto.`);
    }
    uploaded[key] = result.secure_url;
    log(`Foto ${i + 1}/${usedKeys.length} subida: ${key}`);
  }

  await ensureCategories();
  const { deletedCount } = await Product.deleteMany({});
  log(`Productos borrados: ${deletedCount}`);

  const base = Date.now();
  const docs = INITIAL_PRODUCTS.map((p, i) => toProductDoc(p, i, base, uploaded[assignments[p.id]]));
  await Product.insertMany(docs, { timestamps: false });
  log(`Productos creados: ${docs.length}`);

  return { deleted: deletedCount, created: docs.length, photos: usedKeys.length };
}
