/**
 * createApp(): arma la API de Express SIN escuchar en un puerto.
 * La usan server.js (desarrollo con Vite), netlify/functions/api.js (producción) y los tests.
 */
import express, { Router } from 'express';
import helmet from 'helmet';
import { loadConfig } from './config.js';
import { connectDB } from './db.js';
import { errorHandler, requireAdmin as requireAdminFactory } from './middleware/index.js';
import { asyncHandler } from './lib/http.js';
import { productsRouter } from './routes/products.js';
import { categoriesRouter } from './routes/categories.js';
import { authRouter } from './routes/auth.js';
import { configRouter, healthRouter, uploadsRouter } from './routes/misc.js';

export function createApp({ config = loadConfig() } = {}) {
  const app = express();
  app.disable('x-powered-by'); // REQ-7.4
  app.set('trust proxy', 1); // detrás del proxy de Netlify / Vite

  const api = Router();
  api.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: false })); // REQ-7.4
  api.use(express.json({ limit: '100kb' })); // REQ-7.5

  // Salud: no depende de que la base esté arriba.
  api.use(healthRouter({ config }));

  // A partir de acá, todas las rutas necesitan la base conectada (conexión cacheada).
  api.use(asyncHandler(async (_req, _res, next) => {
    await connectDB(config.mongoUri);
    next();
  }));

  const requireAdmin = requireAdminFactory(config);
  const deps = { config, requireAdmin };

  api.use('/auth', authRouter(deps));
  api.use('/products', productsRouter(deps));
  api.use('/categories', categoriesRouter(deps));
  api.use('/config', configRouter(deps));
  api.use('/uploads', uploadsRouter(deps));

  // REQ-7.7 (y REQ-7.3: /api/db-connect ya no existe → cae acá)
  api.use((_req, res) => res.status(404).json({ error: 'Ruta de la API no encontrada.' }));
  api.use(errorHandler);

  // Netlify puede invocar la función con la ruta original (/api/...) o la reescrita
  // (/.netlify/functions/api/...). Montamos ambas para no depender de ese detalle (riesgo R4).
  app.use('/api', api);
  app.use('/.netlify/functions/api', api);

  return app;
}
