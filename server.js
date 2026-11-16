/**
 * Servidor local (desarrollo y preview): API de Express + frontend.
 * En producción (Netlify) este archivo NO se usa: la API corre en netlify/functions/api.js
 * y el frontend se sirve como estático desde dist/.
 */
import 'dotenv/config';
import path from 'node:path';
import express from 'express';
import { createApp } from './server/app.js';
import { loadConfig } from './server/config.js';
import { maskMongoUri } from './server/db.js';

const PORT = Number(process.env.PORT) || 3000;
const config = loadConfig();
const app = createApp({ config });

if (!config.isProd) {
  const { createServer } = await import('vite');
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' });
  app.use(vite.middlewares);
} else {
  const dist = path.resolve(process.cwd(), 'dist');
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[Jireh] ✨ http://localhost:${PORT}`);
  console.log(`[Jireh] MongoDB: ${config.mongoUri ? maskMongoUri(config.mongoUri) : '⚠️ sin MONGODB_URI (la API responderá 503)'}`);
  console.log(`[Jireh] Cloudinary: ${config.cloudinary ? 'configurado' : '⚠️ sin configurar (no se podrán subir fotos)'}`);
});
