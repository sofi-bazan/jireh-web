#!/usr/bin/env node
/** npm run seed → carga categorías, productos y configuración inicial (idempotente). */
import 'dotenv/config';
import { loadConfig } from '../server/config.js';
import { connectDB, disconnectDB, maskMongoUri } from '../server/db.js';
import { seedDatabase } from '../server/lib/seed.js';

const config = loadConfig();
if (!config.mongoUri) {
  console.error('❌ Falta MONGODB_URI en .env');
  process.exit(1);
}

try {
  console.log(`🌱 Sembrando datos en ${maskMongoUri(config.mongoUri)}`);
  await connectDB(config.mongoUri);
  const totals = await seedDatabase({ log: (m) => console.log('  ·', m) });
  console.log(`✅ Listo: ${totals.categories} categorías, ${totals.products} productos.`);
} catch (err) {
  console.error('❌ Error en el seed:', err.cause?.message || err.message);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
