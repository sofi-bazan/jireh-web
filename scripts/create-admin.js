#!/usr/bin/env node
/**
 * npm run create-admin -- <usuario>
 * La contraseña se toma de ADMIN_PASSWORD o se pide por consola (no queda en el historial).
 */
import 'dotenv/config';
import readline from 'node:readline';
import { loadConfig } from '../server/config.js';
import { connectDB, disconnectDB } from '../server/db.js';
import { upsertAdmin } from '../server/lib/admin.js';

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => rl.output.write(s.includes(question) ? s : '');
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
  });
}

const username = process.argv[2];
if (!username) {
  console.error('Uso: npm run create-admin -- <usuario>');
  process.exit(1);
}

const config = loadConfig();
const password = process.env.ADMIN_PASSWORD || (await askHidden('Contraseña (mín. 10 caracteres): '));

try {
  await connectDB(config.mongoUri);
  const { created } = await upsertAdmin(username, password);
  console.log(created ? `✅ Administradora "${username}" creada.` : `🔑 Contraseña de "${username}" actualizada (sesiones anteriores cerradas).`);
} catch (err) {
  console.error('❌', err.cause?.message || err.message);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
