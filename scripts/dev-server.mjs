#!/usr/bin/env node
// Local server: serves public/ and routes /api/* to the same fetch handler that
// runs on Vercel. Usage: node scripts/dev-server.mjs  (PORT, env from .env.local)
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = join(ROOT, 'public');

// Minimal .env.local loader (KEY=VALUE lines); real env vars win.
const envFile = join(ROOT, process.env.ENV_FILE || '.env.local');
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^"(.*)"$/, '$1');
  }
}

const { createApp } = await import('../server/app.js');
const app = await createApp();
const vercel = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8'));
const staticHeaders = Object.fromEntries(vercel.headers[0].headers.map((h) => [h.key, h.value]));

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
};

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (url.pathname.startsWith('/api/')) {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const body = chunks.length ? Buffer.concat(chunks) : undefined;
      const request = new Request(url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : body });
      const response = await app.handle(request);
      const headers = {};
      response.headers.forEach((v, k) => {
        if (k !== 'set-cookie') headers[k] = v;
      });
      const cookies = response.headers.getSetCookie?.() || [];
      if (cookies.length) headers['set-cookie'] = cookies;
      res.writeHead(response.status, headers);
      res.end(Buffer.from(await response.arrayBuffer()));
      return;
    }
    let p = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
    if (p === '/' || !extname(p)) p = '/index.html';
    const file = join(PUBLIC, p);
    if (!file.startsWith(PUBLIC)) throw new Error('bad path');
    const st = await stat(file).catch(() => null);
    if (!st?.isFile()) {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache', ...staticHeaders });
    res.end(await readFile(file));
  } catch (e) {
    res.writeHead(500, { 'content-type': 'text/plain' });
    res.end('Server error');
  }
});

const port = Number(process.env.PORT || 3000);
server.listen(port, '127.0.0.1', () => {
  const caps = app.config;
  console.log(`Bootcamp running at http://localhost:${port}  (storage: ${caps.storage}, ai: ${caps.ai.mode})`);
  for (const p of caps.problems) console.log(`  ! ${p}`);
});
