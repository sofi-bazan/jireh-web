#!/usr/bin/env node
/**
 * Sensor del harness: verifica que la spec y los tests estén sincronizados.
 *  1. Todo REQ-x.y de .kiro/specs/<feature>/requirements.md tiene al menos un test `it('[REQ-x.y] ...')`.
 *  2. Ningún test cita un REQ que no existe en la spec (tests huérfanos o IDs mal tipeados).
 *  3. Toda tarea marcada [x] en tasks.md referencia requisitos que existen.
 * Sale con código 1 si algo falla → bloquea `npm run check`, la CI y el hook del agente.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const specsDir = path.join(root, '.kiro', 'specs');
const testsDir = path.join(root, 'tests');

const read = (p) => fs.readFileSync(p, 'utf8');
const walk = (dir) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]
      )
    : [];

const specIds = new Map(); // id → feature
const taskRefs = [];
for (const feature of fs.readdirSync(specsDir)) {
  const reqFile = path.join(specsDir, feature, 'requirements.md');
  if (!fs.existsSync(reqFile)) continue;
  for (const [, id] of read(reqFile).matchAll(/\*\*(REQ-\d+\.\d+)\*\*/g)) specIds.set(id, feature);
  const tasksFile = path.join(specsDir, feature, 'tasks.md');
  if (fs.existsSync(tasksFile)) {
    for (const line of read(tasksFile).split('\n')) {
      if (!/- \[x\]/.test(line)) continue;
      for (const [id] of line.matchAll(/REQ-\d+\.\d+/g)) taskRefs.push({ id, line: line.trim() });
    }
  }
}

const tested = new Map(); // id → [files]
for (const file of walk(testsDir).filter((f) => f.endsWith('.test.js'))) {
  for (const [, id] of read(file).matchAll(/\[(REQ-\d+\.\d+)\]/g)) {
    tested.set(id, [...(tested.get(id) ?? []), path.relative(root, file)]);
  }
}

const missing = [...specIds.keys()].filter((id) => !tested.has(id));
const orphans = [...tested.keys()].filter((id) => !specIds.has(id));
const badTasks = taskRefs.filter((t) => !specIds.has(t.id));

console.log(`Trazabilidad: ${specIds.size} requisitos · ${tested.size} cubiertos por tests`);
if (missing.length) console.error(`\n❌ Requisitos SIN test:\n  ${missing.join('\n  ')}`);
if (orphans.length) console.error(`\n❌ Tests que citan requisitos inexistentes:\n  ${orphans.map((id) => `${id} (${tested.get(id)})`).join('\n  ')}`);
if (badTasks.length) console.error(`\n❌ Tareas [x] con requisitos inexistentes:\n  ${badTasks.map((t) => `${t.id} ← ${t.line}`).join('\n  ')}`);

if (missing.length || orphans.length || badTasks.length) process.exit(1);
console.log('✅ Spec y tests sincronizados.');
