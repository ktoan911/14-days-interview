// Database tests against a real local Postgres prepared with
// scripts/setup-local-db.sh (Supabase roles + auth.uid() emulated).
// Run: TEST_DATABASE_URL=postgres://postgres@127.0.0.1:54329/bootcamp_test npm run test:db
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createPsqlStore } from '../../server/store/psql.js';
import { CURRICULUM_VERSION } from '../../server/generated/private-specs.js';
// Reading-only curriculum (2026-12-15): every step is a lesson; 'lesson_done' completes it.

const url = process.env.TEST_DATABASE_URL;
if (!url) {
  console.log('TEST_DATABASE_URL not set; skipping DB tests');
  process.exit(0);
}
const V = CURRICULUM_VERSION;
const store = createPsqlStore(url);
const A = randomUUID();
const B = randomUUID();
const ctxA = { userId: A };
const ctxB = { userId: B };

function sqlAs(role, userId, sql) {
  const claims = JSON.stringify({ sub: userId, role });
  return execFileSync('psql', [url, '-X', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1', '-v', `claims=${claims}`], {
    input: `begin;\nset local role ${role};\nset local request.jwt.claims = :'claims';\n${sql}\ncommit;\n`,
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe'],
  }).trim();
}
function sqlFails(role, userId, sql, pattern) {
  assert.throws(() => sqlAs(role, userId, sql), (e) => pattern.test(String(e.stderr || e.message)));
}

before(() => {
  execFileSync('scripts/setup-local-db.sh', ['--reset'], { env: { ...process.env, DATABASE_URL: url }, stdio: 'ignore' });
  execFileSync('psql', [url, '-q', '-c', `insert into auth.users (id, email) values ('${A}', 'a@test.local'), ('${B}', 'b@test.local')`]);
});

const act = (ctx, step, action) => store.userRpc(ctx, 'bootcamp_step_action', { p_version: V, p_step_id: step, p_action: action });
const stateOf = (o, id) => o.step_states.find((s) => s.step_id === id)?.status;

test('fresh learner starts at the Day 1 algorithms lesson, not yet read', async () => {
  const o = await store.userRpc(ctxA, 'bootcamp_overview', { p_version: V });
  assert.equal(o.progress.current_step_id, 'd01-concept');
  assert.equal(stateOf(o, 'd01-concept'), 'lesson');
  assert.deepEqual(o.attempt_summary, []);
});

test('"Đã học xong" completes the lesson and moves the cursor exactly once', async () => {
  const r1 = await act(ctxA, 'd01-concept', 'lesson_done');
  assert.equal(r1.completed, true);
  assert.equal(r1.progress.current_step_id, 'd01-ai');
  const r2 = await act(ctxA, 'd01-concept', 'lesson_done');
  assert.equal(r2.progress.current_step_id, 'd01-ai', 'a second click must not advance again');
  const o = await store.userRpc(ctxA, 'bootcamp_overview', { p_version: V });
  assert.equal(stateOf(o, 'd01-concept'), 'completed');
  assert.equal(stateOf(o, 'd01-ai'), 'lesson', 'the next lesson starts unread');
  await act(ctxA, 'd01-ai', 'lesson_done');
  const r3 = await act(ctxA, 'd01-se', 'lesson_done');
  assert.equal(r3.progress.current_step_id, 'd02-concept', 'after the SE lesson the next day starts');
});

test('reading ahead completes that lesson without moving the cursor; the cursor later skips it', async () => {
  const ahead = await act(ctxA, 'd02-ai', 'lesson_done');
  assert.equal(ahead.completed, true);
  assert.equal(ahead.progress.current_step_id, 'd02-concept');
  const r = await act(ctxA, 'd02-concept', 'lesson_done');
  assert.equal(r.progress.current_step_id, 'd02-se', 'd02-ai was already read');
});

test('reopen makes a read lesson current again and unread', async () => {
  const r = await act(ctxA, 'd01-ai', 'reopen');
  assert.equal(r.progress.current_step_id, 'd01-ai');
  const st = await store.userRpc(ctxA, 'bootcamp_step', { p_version: V, p_step_id: 'd01-ai' });
  assert.equal(st.state.status, 'lesson');
  const back = await act(ctxA, 'd01-ai', 'lesson_done');
  assert.equal(back.progress.current_step_id, 'd02-se', 'continues with the first unread lesson');
});

test('continue on a reading lesson is refused (it has no answer); unknown actions too', async () => {
  await assert.rejects(act(ctxA, 'd02-se', 'continue'), /attempt_required/);
  await assert.rejects(act(ctxA, 'd02-se', 'explode'), /bad_action/);
});

test('progress and step states are private to their owner (RLS)', async () => {
  const oB = await store.userRpc(ctxB, 'bootcamp_overview', { p_version: V });
  assert.equal(oB.progress.current_step_id, 'd01-concept');
  assert.ok(!oB.step_states.some((s) => s.status === 'completed'), 'B sees none of A\'s progress');
  assert.equal(sqlAs('authenticated', B, `select count(*) from public.step_states where user_id = '${A}';`), '0');
  assert.equal(sqlAs('authenticated', B, `select count(*) from public.learner_progress where user_id = '${A}';`), '0');
  sqlFails('authenticated', B, `insert into public.step_states (user_id, curriculum_version, step_id, status) values ('${A}', '${V}', 'd05-ai', 'completed');`, /row-level security/);
  sqlAs('authenticated', B, `update public.learner_progress set current_step_id = 'd14-se' where user_id = '${A}';`); // RLS: matches 0 rows
  assert.equal(sqlAs('postgres', A, `select current_step_id from public.learner_progress where user_id = '${A}';`), 'd02-se', 'B cannot move A\'s cursor');
});

test('answer specs and service functions are not reachable by learners or anon', async () => {
  sqlFails('authenticated', A, 'select * from public.answer_specs;', /permission denied/);
  sqlFails('anon', A, 'select * from public.answer_specs;', /permission denied/);
  await assert.rejects(store.userRpc(ctxA, 'service_get_answer_spec', { p_version: V, p_spec_id: 'd01-concept' }), /forbidden|permission/i);
  assert.equal(sqlAs('postgres', A, 'select count(*) from public.answer_specs;'), '0', 'the reading-only curriculum has no answer specs');
});

test('timer: one owning tab, clamped deltas, no double counting', async () => {
  const sid = randomUUID();
  const t1 = await store.userRpc(ctxA, 'bootcamp_heartbeat', { p_session_id: sid, p_day: 1, p_tab_id: 'tab-1', p_delta_ms: 0, p_phase: 'algorithms', p_paused: false, p_takeover: false });
  assert.equal(t1.owner, true);
  const t2 = await store.userRpc(ctxA, 'bootcamp_heartbeat', { p_session_id: sid, p_day: 1, p_tab_id: 'tab-2', p_delta_ms: 15000, p_phase: 'algorithms', p_paused: false, p_takeover: false });
  assert.equal(t2.accepted, false);
  assert.equal(t2.reason, 'other_tab');
  const t3 = await store.userRpc(ctxA, 'bootcamp_heartbeat', { p_session_id: sid, p_day: 1, p_tab_id: 'tab-1', p_delta_ms: 600000, p_phase: 'algorithms', p_paused: false, p_takeover: false });
  assert.ok(t3.credited_ms <= 5000, `claimed 10 minutes but only real elapsed time may count (got ${t3.credited_ms})`);
  await assert.rejects(store.userRpc(ctxB, 'bootcamp_heartbeat', { p_session_id: sid, p_day: 1, p_tab_id: 'tab-1', p_delta_ms: 1000, p_phase: 'ai', p_paused: false, p_takeover: true }), /not_found/);
});

test('reading every lesson finishes the course', async () => {
  const steps = sqlAs('postgres', A, `select string_agg(step_id, ',' order by day, position) from public.curriculum_steps where curriculum_version = '${V}';`).split(',');
  assert.equal(steps.length, 42);
  let last;
  for (const id of steps) last = await act(ctxB, id, 'lesson_done');
  assert.equal(last.progress.status, 'finished');
  assert.equal(last.progress.current_step_id, 'd14-se');
});

test('export contains only the caller\'s rows', async () => {
  const exA = await store.userRpc(ctxA, 'bootcamp_export', { p_version: V });
  const exB = await store.userRpc(ctxB, 'bootcamp_export', { p_version: V });
  assert.ok(exA.step_states.length >= 6);
  assert.ok(exA.step_states.every((s) => s.user_id === undefined || s.user_id === A));
  assert.equal(exA.progress.current_step_id, 'd02-se');
  assert.equal(exB.progress.status, 'finished');
});
