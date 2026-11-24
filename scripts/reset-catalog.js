#!/usr/bin/env node
/**
 * npm run reset-catalog              → muestra qué haría (no toca nada)            (REQ-9.1)
 * npm run reset-catalog -- --confirm → sube las fotos a Cloudinary, BORRA todos los
 *                                      productos y carga el catálogo inicial       (REQ-9.2)
 * Usa MONGODB_URI y CLOUDINARY_* del .env. Nunca imprime la URI ni las credenciales (REQ-9.5).
 */
import 'dotenv/config';
import fs from 'node:fs';
import mongoose from 'mongoose';
import { v2 as cloudinarySdk } from 'cloudinary';
import { loadConfig } from '../server/config.js';
import { connectDB, disconnectDB } from '../server/db.js';
import { resetCatalog } from '../server/lib/resetCatalog.js';

const confirm = process.argv.includes('--confirm');
const config = loadConfig();
if (!config.mongoUri) {
  console.error('❌ Falta MONGODB_URI en .env');
  process.exit(1);
}

const photos = JSON.parse(fs.readFileSync(new URL('./catalog-photos.json', import.meta.url), 'utf8'));

if (config.cloudinary) {
  cloudinarySdk.config({
    cloud_name: config.cloudinary.cloudName,
    api_key: config.cloudinary.apiKey,
    api_secret: config.cloudinary.apiSecret,
    secure: true,
  });
}

let connected = false;
try {
  await connectDB(config.mongoUri);
  connected = true;
  console.log(`🗄️  Base de datos: ${mongoose.connection.name}`);
  console.log(confirm ? '⚠️  Modo REAL: se van a borrar todos los productos.' : '🔍 Modo prueba (sin --confirm): no se modifica nada.');

  const result = await resetCatalog({
    photos,
    cloudinary: config.cloudinary,
    uploader: (url, options) => cloudinarySdk.uploader.upload(url, options),
    confirm,
    log: (m) => console.log('  ·', m),
  });

  if (result.dryRun) {
    console.log(`\nPara hacerlo de verdad: npm run reset-catalog -- --confirm`);
  } else {
    console.log(`\n✅ Listo: ${result.deleted} productos borrados, ${result.created} creados, ${result.photos} fotos en Cloudinary.`);
  }
} catch (err) {
  // REQ-9.5: un error de conexión puede traer el host del clúster → mensaje genérico.
  console.error(
    '❌',
    connected ? err.message : 'No se pudo conectar a la base. Revisá MONGODB_URI y el Network Access de Atlas.'
  );
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
