#!/usr/bin/env node
// Runs every private reference solution against its reference tests with the
// local python3 interpreter (authoring-time check only; never part of the app).
import { spawnSync } from 'node:child_process';
import specs from '../server/generated/private-specs.js';

let passed = 0;
const failures = [];
for (const [id, spec] of Object.entries(specs)) {
  if (!spec.solution?.code || !spec.reference_tests) continue;
  const program = `from __future__ import annotations\n${spec.solution.code}\n\n${spec.reference_tests}\nprint("ok")\n`;
  // -I: isolated mode; the program comes from our own content files.
  const res = spawnSync('python3', ['-I', '-c', program], { encoding: 'utf8', timeout: 10_000 });
  if (res.status === 0 && res.stdout.trim() === 'ok') passed += 1;
  else failures.push(`${id}: ${(res.stderr || res.stdout).trim().split('\n').slice(-3).join(' | ')}`);
}
console.log(`Reference solutions passing: ${passed}`);
if (failures.length) {
  console.error('Failures:\n' + failures.join('\n'));
  process.exit(1);
}
