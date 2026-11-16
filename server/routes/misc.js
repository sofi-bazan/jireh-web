import { Router } from 'express';
import { DEFAULT_STORE_CONFIG, StoreConfig } from '../models/index.js';
import { configUpdateSchema } from '../schemas/index.js';
import { validate } from '../middleware/index.js';
import { HttpError, asyncHandler } from '../lib/http.js';
import { buildUploadSignature } from '../lib/cloudinary.js';
import { connectDB, getDbStatus } from '../db.js';

/** GET /api/health y alias GET /api/db-status (compatibilidad con el frontend). REQ-7.1 */
export function healthRouter({ config }) {
  const router = Router();
  const handler = async (_req, res) => {
    if (!config.mongoUri) {
      return res.json({
        status: 'error',
        message: 'Falta configurar MONGODB_URI en las variables de entorno.',
        lastChecked: new Date().toISOString(),
        api: 'ok',
      });
    }
    // Intenta conectar (en frío) para informar el estado real; nunca falla el health.
    await connectDB(config.mongoUri).catch(() => {});
    const db = getDbStatus();
    res.json({ status: db.status, message: db.message, lastChecked: db.lastChecked, api: 'ok' });
  };
  router.get('/health', handler);
  router.get('/db-status', handler);
  return router;
}

/** REQ-5.1 … REQ-5.3 */
export function configRouter({ requireAdmin }) {
  const router = Router();

  router.get(
    '/',
    asyncHandler(async (_req, res) => {
      const doc = await StoreConfig.findOne({ key: 'main' });
      res.json(doc ? { ...DEFAULT_STORE_CONFIG, ...stripEmpty(doc.toJSON()) } : DEFAULT_STORE_CONFIG);
    })
  );

  router.put(
    '/',
    requireAdmin,
    validate(configUpdateSchema),
    asyncHandler(async (req, res) => {
      const doc = await StoreConfig.findOneAndUpdate(
        { key: 'main' },
        { $set: req.body, $setOnInsert: { key: 'main' } },
        { upsert: true, returnDocument: 'after' }
      );
      const config = { ...DEFAULT_STORE_CONFIG, ...stripEmpty(doc.toJSON()) };
      res.json({ message: 'Configuración guardada correctamente.', config });
    })
  );

  return router;
}

/** REQ-6.1, REQ-6.2 */
export function uploadsRouter({ config, requireAdmin }) {
  const router = Router();
  router.post('/signature', requireAdmin, (_req, res) => {
    if (!config.cloudinary) {
      throw new HttpError(
        503,
        'La subida de imágenes no está configurada (faltan las variables CLOUDINARY_*).'
      );
    }
    res.json(buildUploadSignature(config.cloudinary));
  });
  return router;
}

function stripEmpty(obj) {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null));
}
