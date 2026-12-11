#!/usr/bin/env node
// Authoring check: runs the ```python blocks of every lesson (cumulatively per
// lesson, in a temporary folder) and compares every `print(...)  # expected`
// comment with the real output. Blocks that start with "# file:" are skipped.
import { readdirSync, readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';

const DIR = 'content/lessons';
const failures = [];
let checked = 0;
for (const f of readdirSync(DIR).filter((x) => x.endsWith('.md')).sort()) {
  const md = readFileSync(join(DIR, f), 'utf8');
  const blocks = [...md.matchAll(/```python\n([\s\S]*?)```/g)].map((m) => m[1]).filter((b) => !b.startsWith('# file:') && !b.startsWith('# khung'));
  if (!blocks.length) continue;
  // Turn `print(x)   # 3` into an assertion on the printed text.
  let program = 'import io, contextlib\n';
  let n = 0;
  for (const b of blocks) {
    for (const line of b.split('\n')) {
      const m = line.match(/^(\s*)print\((.*)\)\s+#\s*(.+)$/);
      if (m && !/->|<-|\(|\bhoặc\b/.test(m[3].split('  ')[0]) && !/[a-zA-Zà-ỹ]{4,}/.test(m[3].replace(/True|False|None|inf/g, '').replace(/'[^']*'|"[^"]*"/g, ''))) {
        n += 1;
        program += `${m[1]}_buf${n} = io.StringIO()\n${m[1]}with contextlib.redirect_stdout(_buf${n}):\n${m[1]}    print(${m[2]})\n${m[1]}print(${JSON.stringify(f)}, ${n}, repr(_buf${n}.getvalue().strip()), ${JSON.stringify(m[3].trim())}, sep='\\t')\n`;
      } else {
        program += `${line}\n`;
      }
    }
  }
  const cwd = mkdtempSync(join(tmpdir(), 'lesson-'));
  const res = spawnSync('python3', ['-I', '-c', program], { cwd, encoding: 'utf8', timeout: 20000 });
  rmSync(cwd, { recursive: true, force: true });
  if (res.status !== 0) {
    failures.push(`${f}: python error: ${(res.stderr || '').trim().split('\n').slice(-2).join(' | ')}`);
    continue;
  }
  for (const line of res.stdout.split('\n')) {
    const parts = line.split('\t');
    if (parts.length !== 4 || parts[0] !== f) continue;
    checked += 1;
    const actual = eval(parts[2]); // repr of a str from our own program
    const expected = parts[3].split(/\s{2,}|\s\(|\s->/)[0].trim();
    const norm = (x) => x.replace(/\s+/g, ' ').replace(/^["'](.*)["']$/, '$1');
    const loopOk = expected.includes(' / ') && expected.split(' / ').map(norm).includes(norm(actual));
    if (!loopOk && norm(actual) !== norm(expected) && !actual.split('\n').map(norm).join(' ').startsWith(norm(expected))) {
      failures.push(`${f} #${parts[1]}: printed ${JSON.stringify(actual)}, comment says ${JSON.stringify(expected)}`);
    }
  }
}
console.log(`Lesson example outputs checked: ${checked}`);
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
