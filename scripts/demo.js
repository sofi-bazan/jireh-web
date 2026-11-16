#!/usr/bin/env node
/**
 * npm run demo → levanta TODO el full-stack para presentar, sin Atlas ni .env:
 *   1. MongoDB en memoria (mongodb-memory-server) — o DEMO_MONGODB_URI si está definida
 *   2. Carga el catálogo inicial (seed) y crea la administradora de demo
 *   3. Arranca el servidor Express + frontend en http://localhost:3000
 * Los datos se pierden al cortar el proceso (Ctrl+C): es solo para demostrar.
 */
import crypto from 'node:crypto';

const DEMO_USER = 'marisa';
const DEMO_PASS = 'jireh-demo-2026';

let uri = process.env.DEMO_MONGODB_URI;
let memoryServer;
if (!uri) {
  console.log('🧪 Iniciando MongoDB en memoria (la primera vez descarga el motor, ~1 min)…');
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  memoryServer = await MongoMemoryServer.create();
  uri = memoryServer.getUri('jireh_demo');
}

// Variables para el servidor (no se toca ningún .env)
process.env.MONGODB_URI = uri;
process.env.JWT_SECRET ||= crypto.randomBytes(48).toString('base64');

const { connectDB } = await import('../server/db.js');
const { seedDatabase } = await import('../server/lib/seed.js');
const { upsertAdmin } = await import('../server/lib/admin.js');

let totals;
try {
  await connectDB(uri);
  totals = await seedDatabase();
  await upsertAdmin(DEMO_USER, DEMO_PASS);
} catch (err) {
  console.error('❌ No se pudo preparar la base de demo:', err.cause?.message || err.message);
  if (memoryServer) await memoryServer.stop();
  process.exit(1);
}

console.log(`🌱 Datos cargados: ${totals.categories} categorías, ${totals.products} productos.`);
console.log('🔑 Panel de administración →  usuario: %s   contraseña: %s', DEMO_USER, DEMO_PASS);

await import('../server.js'); // arranca Express + Vite en el puerto 3000

const shutdown = async () => {
  if (memoryServer) await memoryServer.stop();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
