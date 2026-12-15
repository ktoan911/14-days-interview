// API integration tests: the real fetch handler + real local Postgres (RLS on)
// + dev auth + a mock of the Anthropic Messages API.
// Run: TEST_DATABASE_URL=postgres://postgres@127.0.0.1:54329/bootcamp_api node --test tests/api/*.test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { startMockAnthropic } from '../support/mock-anthropic.mjs';
import { startSupabaseEmulator, KEYS } from '../support/supabase-emulator.mjs';
import { loadConfig } from '../../server/config.js';
import privateSpecs from '../../server/generated/private-specs.js';

const url = process.env.TEST_DATABASE_URL;
if (!url) {
  console.log('TEST_DATABASE_URL not set; skipping API tests');
  process.exit(0);
}

// API_TEST_BACKEND=supabase runs the same suite through the production
// Supabase adapters (REST auth + PostgREST RPC) against the emulator.
const BACKEND = process.env.API_TEST_BACKEND === 'supabase' ? 'supabase' : 'dev';
let emu;
let mock;
let app;
let appNoAi;
const SECRET = 'dev-secret-for-tests-0123456789abcdef0123';

function envFor(extra) {
  const saved = { ...process.env };
  Object.assign(process.env, extra);
  const cfg = loadConfig();
  process.env = saved;
  return cfg;
}

class Client {
  constructor(a) {
    this.app = a;
    this.cookies = {};
  }
  async req(method, path, body, { headers = {}, raw = false } = {}) {
    const h = { host: 'localhost:3000', ...headers };
    if (method !== 'GET' && !('x-bootcamp-request' in headers)) h['x-bootcamp-request'] = '1';
    if (body !== undefined) h['content-type'] = 'application/json';
    const cookie = Object.entries(this.cookies).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('; ');
    if (cookie) h.cookie = cookie;
    const res = await this.app.handle(new Request(`http://localhost:3000${path}`, { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined }));
    for (const c of res.headers.getSetCookie()) {
      const [kv] = c.split(';');
      const i = kv.indexOf('=');
      const k = kv.slice(0, i);
      const v = decodeURIComponent(kv.slice(i + 1));
      if (/Max-Age=0/.test(c)) delete this.cookies[k];
      else this.cookies[k] = v;
    }
    const text = await res.text();
    return { status: res.status, body: raw ? text : text ? JSON.parse(text) : null, headers: res.headers };
  }
}

before(async () => {
  execFileSync('scripts/setup-local-db.sh', ['--reset'], { env: { ...process.env, DATABASE_URL: url }, stdio: 'ignore' });
  mock = await startMockAnthropic();
  const { createApp } = await import('../../server/app.js');
  let base = { BOOTCAMP_DEV_DATABASE_URL: url, BOOTCAMP_DEV_AUTH_SECRET: SECRET, NODE_ENV: 'test', VERCEL: '' };
  if (BACKEND === 'supabase') {
    emu = await startSupabaseEmulator(url);
    base = { NODE_ENV: 'test', VERCEL: '', SUPABASE_URL: emu.url, SUPABASE_PUBLISHABLE_KEY: KEYS.publishable, SUPABASE_SECRET_KEY: KEYS.secret };
  }
  app = await createApp({
    config: envFor({ ...base, ANTHROPIC_API_KEY: 'test-key', AI_MODEL: 'mock-model', ANTHROPIC_BASE_URL: `http://127.0.0.1:${mock.port}`, AI_TIMEOUT_MS: '5000', AI_MAX_CALLS_PER_HOUR: '200' }),
  });
  appNoAi = await createApp({ config: envFor({ ...base, ANTHROPIC_API_KEY: '', AI_MODEL: '' }) });
});
after(async () => {
  await mock?.close();
  await emu?.close();
});

async function signUp(client, email) {
  const r = await client.req('POST', '/api/auth/signup', { email, password: 'correct horse battery' });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  return r.body.user;
}

const A = () => new Client(app);

test('status reports capabilities without secrets; curriculum payload has no private answers', async () => {
  const c = A();
  const s = await c.req('GET', '/api/status');
  assert.equal(s.body.capabilities.storage, BACKEND === 'supabase' ? 'supabase' : 'dev_postgres');
  assert.ok(!JSON.stringify(s.body).includes(KEYS.secret));
  assert.equal(s.body.capabilities.ai.configured, true);
  assert.equal(s.body.capabilities.python_execution.enabled, false);
  assert.ok(!JSON.stringify(s.body).includes('test-key'));
  assert.ok(!JSON.stringify(s.body).includes(SECRET));
  const cur = await c.req('GET', '/api/curriculum', undefined, { raw: true });
  assert.deepEqual(privateSpecs, {}, 'reading-only curriculum: no private answers exist');
  const parsed = JSON.parse(cur.body);
  assert.equal(parsed.days.length, 14);
  for (const d of parsed.days) {
    const mins = parsed.steps.filter((s) => s.day === d.day).reduce((a, s) => a + s.minutes, 0);
    assert.equal(mins, 60, `Day ${d.day} budget`);
  }
  assert.equal(parsed.reading_only, true);
  assert.ok(parsed.steps.every((x) => x.lesson_only && x.prompt_en === null));
});

test('static site contains no raw source JSON, private specs or secrets', () => {
  const walk = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
  const files = walk('public');
  assert.ok(!files.some((f) => /Bootcamp_curriculum|private-specs|\.env/i.test(f)));
  const all = files.map((f) => readFileSync(f, 'utf8')).join('\n');
  assert.ok(!/SERVICE_ROLE|ANTHROPIC_API_KEY/.test(all));
});

test('auth required; CSRF header required on mutations', async () => {
  const c = A();
  assert.equal((await c.req('GET', '/api/me/overview')).status, 401);
  const r = await c.req('POST', '/api/auth/signin', { email: 'x@y.z', password: 'whatever1' }, { headers: { 'x-bootcamp-request': undefined } });
  assert.equal(r.status, 403);
  const r2 = await c.req('POST', '/api/auth/signin', { email: 'x@y.z', password: 'whatever1' }, { headers: { origin: 'https://evil.example' } });
  assert.equal(r2.status, 403);
});

const done = (c, id) => c.req('POST', `/api/steps/${id}/action`, { action: 'lesson_done' });

test('fresh account opens the Day 1 algorithms lesson; "Đã học xong" moves on to AI then SE', async () => {
  const c = A();
  await signUp(c, 'fresh@test.local');
  const o = await c.req('GET', '/api/me/overview');
  assert.equal(o.body.progress.current_step_id, 'd01-concept');
  const d = await c.req('GET', '/api/steps/d01-concept');
  assert.equal(d.body.state.status, 'lesson');
  const r1 = await done(c, 'd01-concept');
  assert.equal(r1.status, 200, JSON.stringify(r1.body));
  assert.equal(r1.body.completed, true);
  assert.equal(r1.body.progress.current_step_id, 'd01-ai');
  const r2 = await done(c, 'd01-ai');
  assert.equal(r2.body.progress.current_step_id, 'd01-se');
  const again = await done(c, 'd01-ai');
  assert.equal(again.body.progress.current_step_id, 'd01-se', 'a repeated click does not advance again');
  const r3 = await done(c, 'd01-se');
  assert.equal(r3.body.progress.current_step_id, 'd02-concept');
  const o2 = await c.req('GET', '/api/me/overview');
  assert.deepEqual(o2.body.step_states.filter((s) => s.status === 'completed').map((s) => s.step_id).sort(), ['d01-ai', 'd01-concept', 'd01-se']);
});

test('reading ahead and re-reading', async () => {
  const c = A();
  await signUp(c, 'ahead@test.local');
  const ahead = await done(c, 'd05-se');
  assert.equal(ahead.body.completed, true);
  assert.equal(ahead.body.progress.current_step_id, 'd01-concept', 'reading ahead does not move the cursor');
  const re = await c.req('POST', '/api/steps/d05-se/action', { action: 'reopen' });
  assert.equal(re.body.progress.current_step_id, 'd05-se');
  assert.equal((await c.req('GET', '/api/steps/d05-se')).body.state.status, 'lesson');
});

test('reading lessons have no question: drafts, submissions, hints and solutions are refused', async () => {
  const c = A();
  await signUp(c, 'noquestion@test.local');
  const draft = await c.req('PUT', '/api/steps/d01-concept/draft', { answer_text: 'x', base_revision: 0, client_id: 'a' });
  assert.equal(draft.status, 409);
  assert.equal(draft.body.error.code, 'reading_only');
  assert.equal((await c.req('POST', '/api/steps/d01-concept/submit', { submission_id: randomUUID(), answer_text: 'x' })).body.error.code, 'reading_only');
  assert.equal((await c.req('POST', '/api/steps/d01-concept/hint', { level: 1 })).body.error.code, 'reading_only');
  assert.equal((await c.req('POST', '/api/steps/d01-concept/solution', {})).body.error.code, 'reading_only');
  assert.equal((await c.req('POST', '/api/steps/d01-concept/action', { action: 'continue' })).body.error.code, 'reading_only');
  assert.equal((await c.req('POST', '/api/steps/d01-concept/action', { action: 'skip' })).body.error.code, 'reading_only', 'a lesson cannot be skipped into "done"');
  assert.equal((await c.req('GET', '/api/steps/d01-code')).status, 404, 'old exercise steps are gone');
});

test('cross-user isolation through the API', async () => {
  const a = A();
  const b = A();
  await signUp(a, 'owner@test.local');
  await signUp(b, 'other@test.local');
  await done(a, 'd01-concept');
  await done(a, 'd01-ai');
  const bo = await b.req('GET', '/api/me/overview');
  assert.equal(bo.body.progress.current_step_id, 'd01-concept');
  assert.ok(!bo.body.step_states.some((s) => s.status === 'completed'));
  assert.notEqual((await b.req('GET', '/api/steps/d01-ai')).body.state?.status, 'completed', 'B does not see A\'s progress');
  const exp = await b.req('GET', '/api/export');
  assert.ok(!exp.body.data.step_states.some((s) => s.status === 'completed'));
});

test('export is a downloadable backup; bad backups are rejected', async () => {
  const a = A();
  await signUp(a, 'exporter@test.local');
  await done(a, 'd01-concept');
  const exp = await a.req('GET', '/api/export');
  assert.equal(exp.body.schema_version, 1);
  assert.match(exp.headers.get('content-disposition'), /attachment/);
  assert.ok(exp.body.data.step_states.some((s) => s.step_id === 'd01-concept' && s.status === 'completed'));
  const b = A();
  await signUp(b, 'importer@test.local');
  const bad = await b.req('POST', '/api/import', { ...exp.body, schema_version: 99 });
  assert.equal(bad.status, 400);
  const imp = await b.req('POST', '/api/import', exp.body);
  assert.equal(imp.status, 200, JSON.stringify(imp.body));
});

test('a backup exported before the reading-only update still imports (old question steps are skipped)', async () => {
  const c = A();
  await signUp(c, 'oldbackup@test.local');
  const cur = (await c.req('GET', '/api/curriculum')).body;
  const old = {
    schema_version: 1, app: 'ai-se-interview-bootcamp', curriculum_version: cur.curriculum_version, rubric_version: cur.rubric_version,
    exported_at: new Date().toISOString(), source: 'cloud',
    data: {
      progress: { current_step_id: 'd02-code' },
      step_states: [{ step_id: 'd01-concept', status: 'completed' }, { step_id: 'd01-code', status: 'completed' }, { step_id: 'd01-ai', status: 'skipped' }],
      drafts: [{ step_id: 'd02-code', answer_text: '', code: 'x = 1' }],
      attempts: [
        { id: randomUUID(), submission_id: randomUUID(), step_id: 'd01-code', mode: 'no_ai', answer_text: '', code: 'def f(): pass', hints_used: 0 },
        { id: randomUUID(), submission_id: randomUUID(), step_id: 'd01-concept', mode: 'no_ai', answer_text: 'O(n)', code: '', hints_used: 0 },
      ],
      feedback: [],
    },
  };
  const imp = await c.req('POST', '/api/import', old);
  assert.equal(imp.status, 200, JSON.stringify(imp.body));
  assert.equal(imp.body.imported.attempts, 1, 'only the attempt on a step that still exists');
  const o = await c.req('GET', '/api/me/overview');
  assert.equal(o.body.step_states.find((s) => s.step_id === 'd01-concept')?.status, 'completed');
  assert.notEqual(o.body.step_states.find((s) => s.step_id === 'd01-ai')?.status, 'skipped', 'a skipped question is not a read lesson');
});

test('without AI configured the reading flow works the same', async () => {
  const c = new Client(appNoAi);
  await signUp(c, 'noai@test.local');
  const st = await c.req('GET', '/api/status');
  assert.equal(st.body.capabilities.ai.configured, false);
  const r = await done(c, 'd01-concept');
  assert.equal(r.body.progress.current_step_id, 'd01-ai');
});

test('expired access token is refreshed from the refresh cookie', async () => {
  process.env.BOOTCAMP_DEV_ACCESS_TTL = '1';
  const c = A();
  await signUp(c, 'refresh@test.local');
  delete process.env.BOOTCAMP_DEV_ACCESS_TTL;
  await new Promise((r) => setTimeout(r, 1500));
  const o = await c.req('GET', '/api/me/overview');
  assert.equal(o.status, 200);
});

test('AI status check performs a real provider call', async () => {
  const c = A();
  await signUp(c, 'check@test.local');
  const r = await c.req('POST', '/api/status/check-ai', {});
  assert.equal(r.status, 200);
  assert.equal(r.body.model, 'mock-model');
});

test('request size limits and validation', async () => {
  const c = A();
  await signUp(c, 'limits@test.local');
  const big = 'x'.repeat(4 * 1024);
  assert.equal((await c.req('POST', '/api/steps/d01-concept/action', { action: 'lesson_done', pad: big })).status, 413);
  assert.equal((await c.req('POST', '/api/steps/d01-concept/action', { action: 'explode' })).status, 400);
  assert.equal((await c.req('GET', '/api/steps/../../etc')).status, 404);
  assert.equal((await c.req('GET', '/api/steps/d99-concept')).status, 404);
});
