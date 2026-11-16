#!/usr/bin/env node
/**
 * Hook PostToolUse de Claude Code (ver .claude/settings.json).
 * Recibe por stdin el JSON del tool call; si el archivo editado es del backend, la spec o los tests,
 * corre el sensor de trazabilidad y la suite. Exit 2 = el error vuelve al agente como feedback.
 */
import { spawnSync } from 'node:child_process';

let input = '';
process.stdin.on('data', (c) => (input += c));
process.stdin.on('end', () => {
  let file = '';
  try {
    file = JSON.parse(input)?.tool_input?.file_path ?? '';
  } catch {
    process.exit(0);
  }
  if (!/[\\/](server|tests|\.kiro[\\/]specs)[\\/]/.test(file)) process.exit(0);

  for (const [cmd, args] of [
    ['npm', ['run', '--silent', 'trace']],
    ['npx', ['vitest', 'run', '--reporter=dot']],
  ]) {
    const r = spawnSync(cmd, args, { encoding: 'utf8', shell: process.platform === 'win32' });
    if (r.status !== 0) {
      process.stderr.write(`Harness: falló "${cmd} ${args.join(' ')}" después de editar ${file}\n`);
      process.stderr.write((r.stdout || '').slice(-4000) + (r.stderr || '').slice(-2000));
      process.exit(2);
    }
  }
  process.exit(0);
});
