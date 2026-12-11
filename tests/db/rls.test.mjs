// Database tests against a real local Postgres prepared with
// scripts/setup-local-db.sh (Supabase roles + auth.uid() emulated).
// Run: TEST_DATABASE_URL=postgres://postgres@127.0.0.1:54329/bootcamp_test npm run test:db
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createPsqlStore } from '../../server/store/psql.js';
import { CURRICULUM_VERSION } from '../../server/generated/private-specs.js';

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

test('fresh learner starts at the Day 1 lesson (theory first) with no attempts or scores', async () => {
  const o = await store.userRpc(ctxA, 'bootcamp_overview', { p_version: V });
  assert.equal(o.progress.current_step_id, 'd01-concept');
  assert.equal(o.attempt_summary.length, 0);
  const st = o.step_states.find((s) => s.step_id === 'd01-concept');
  assert.equal(st.status, 'lesson', 'the lesson must be read before the question');
  const done = await store.userRpc(ctxA, 'bootcamp_step_action', { p_version: V, p_step_id: 'd01-concept', p_action: 'lesson_done' });
  assert.equal(done.progress.current_step_id, 'd01-concept', 'finishing the lesson does not move the cursor');
  const step = await store.userRpc(ctxA, 'bootcamp_step', { p_version: V, p_step_id: 'd01-concept' });
  assert.equal(step.state.status, 'awaiting_answer');
});

test('drafts are private to their owner (RLS) and conflicts are detected', async () => {
  const r1 = await store.userRpc(ctxA, 'bootcamp_save_draft', {
    p_version: V, p_step_id: 'd01-concept', p_variant_id: 'd01-concept', p_answer_text: 'O(n) time because', p_code: '', p_base_revision: 0, p_client_id: 'tab1', p_force: false,
  });
  assert.equal(r1.status, 'saved');
  assert.equal(r1.draft.revision, 1);
  const stale = await store.userRpc(ctxA, 'bootcamp_save_draft', {
    p_version: V, p_step_id: 'd01-concept', p_variant_id: 'd01-concept', p_answer_text: 'other device text', p_code: '', p_base_revision: 0, p_client_id: 'tab2', p_force: false,
  });
  assert.equal(stale.status, 'conflict');
  assert.equal(stale.server.answer_text, 'O(n) time because');
  const stepB = await store.userRpc(ctxB, 'bootcamp_step', { p_version: V, p_step_id: 'd01-concept' });
  assert.equal(stepB.draft, null, 'user B must not see user A draft');
  assert.equal(sqlAs('authenticated', B, `select count(*) from public.drafts where user_id = '${A}';`), '0');
  // B cannot update A's draft directly either.
  assert.equal(sqlAs('authenticated', B, `with u as (update public.drafts set answer_text = 'hacked' where user_id = '${A}' returning 1) select count(*) from u;`), '0');
  // B cannot insert a row claiming to be A.
  sqlFails('authenticated', B, `insert into public.drafts (user_id, curriculum_version, step_id) values ('${A}', '${V}', 'd01-code');`, /row-level security/);
});

test('answer specs and service functions are not reachable by learners or anon', async () => {
  sqlFails('authenticated', A, 'select count(*) from public.answer_specs;', /permission denied/);
  sqlFails('anon', null, 'select count(*) from public.answer_specs;', /permission denied/);
  sqlFails('anon', null, 'select count(*) from public.curriculum_steps;', /permission denied/);
  sqlFails('anon', null, `select public.bootcamp_overview('${V}');`, /permission denied/);
  await assert.rejects(store.userRpc(ctxA, 'service_get_answer_spec', { p_version: V, p_spec_id: 'd01-concept' }), /forbidden|permission/i);
  await assert.rejects(store.userRpc(ctxA, 'service_record_hint', { p_user_id: A, p_version: V, p_step_id: 'd01-concept', p_variant_id: 'd01-concept', p_level: 1, p_in_mock: false }), /forbidden|permission/i);
  const spec = await store.serviceRpc('service_get_answer_spec', { p_version: V, p_spec_id: 'd01-concept' });
  assert.equal(spec.hints.length, 3);
});

test('submission is idempotent and attempts are immutable', async () => {
  const sid = randomUUID();
  const args = { p_version: V, p_submission_id: sid, p_step_id: 'd01-concept', p_variant_id: 'd01-concept', p_answer_text: 'Time O(n), space O(1).', p_code: '', p_mode: 'practice', p_kind: 'text' };
  const [r1, r2] = await Promise.all([store.userRpc(ctxA, 'bootcamp_submit', args), store.userRpc(ctxA, 'bootcamp_submit', args)]);
  assert.equal(r1.attempt.id, r2.attempt.id);
  assert.ok(r1.duplicate !== r2.duplicate || r1.duplicate === true);
  assert.equal(sqlAs('authenticated', A, `select count(*) from public.attempts where submission_id = '${sid}';`), '1');
  sqlFails('authenticated', A, `update public.attempts set answer_text = 'changed' where submission_id = '${sid}';`, /permission denied/);
  assert.throws(
    () => execFileSync('psql', [url, '-X', '-q', '-v', 'ON_ERROR_STOP=1', '-c', `update public.attempts set answer_text = 'changed' where submission_id = '${sid}'`], { stdio: 'pipe' }),
    /attempt_immutable/,
  );
  // B cannot claim A's attempt for grading.
  await assert.rejects(store.userRpc(ctxB, 'bootcamp_claim_evaluation', { p_attempt_id: r1.attempt.id, p_stale_seconds: 120 }), /not_found/);
  // A claims once; a concurrent second claim is refused while in progress.
  const c1 = await store.userRpc(ctxA, 'bootcamp_claim_evaluation', { p_attempt_id: r1.attempt.id, p_stale_seconds: 120 });
  const c2 = await store.userRpc(ctxA, 'bootcamp_claim_evaluation', { p_attempt_id: r1.attempt.id, p_stale_seconds: 120 });
  assert.equal(c1.claimed, true);
  assert.equal(c2.claimed, false);
  assert.equal(c2.reason, 'in_progress');
  // Grading failure keeps the attempt and allows a retry of the same attempt.
  const failed = await store.userRpc(ctxA, 'bootcamp_evaluation_failed', { p_attempt_id: r1.attempt.id, p_error: 'ai_timeout' });
  assert.equal(failed.review_status, 'grading_failed');
  const c3 = await store.userRpc(ctxA, 'bootcamp_claim_evaluation', { p_attempt_id: r1.attempt.id, p_stale_seconds: 120 });
  assert.equal(c3.claimed, true);
  assert.equal(c3.attempt.answer_text, 'Time O(n), space O(1).');
});

test('continue needs feedback; recording feedback is service-only; continue never double-advances', async () => {
  await assert.rejects(store.userRpc(ctxA, 'bootcamp_step_action', { p_version: V, p_step_id: 'd01-concept', p_action: 'continue' }), /feedback_not_ready/);
  const att = JSON.parse(sqlAs('authenticated', A, `select to_jsonb(a) from public.attempts a where step_id = 'd01-concept' limit 1;`));
  sqlFails('authenticated', A, `insert into public.feedback (attempt_id, user_id, rubric_version, verdict, outcome, scores, body, provider, model) values ('${att.id}', '${A}', 'x', 'correct', 'independent', '{}', '{}', 'fake', 'fake');`, /permission denied/);
  const fb = await store.serviceRpc('service_record_feedback', {
    p_user_id: A, p_attempt_id: att.id,
    p_feedback: { rubric_version: 'r1', verdict: 'correct', outcome: 'independent', scores: { understanding: 7 }, body: { explanation_vi: 'ok' }, provider: 'anthropic', model: 'test-model' },
    p_review: [],
  });
  assert.equal(fb.duplicate, false);
  const again = await store.serviceRpc('service_record_feedback', {
    p_user_id: A, p_attempt_id: att.id,
    p_feedback: { rubric_version: 'r1', verdict: 'incorrect', outcome: 'attempted', scores: {}, body: {}, provider: 'x', model: 'y' }, p_review: [],
  });
  assert.equal(again.duplicate, true);
  const p1 = await store.userRpc(ctxA, 'bootcamp_step_action', { p_version: V, p_step_id: 'd01-concept', p_action: 'continue' });
  const p2 = await store.userRpc(ctxA, 'bootcamp_step_action', { p_version: V, p_step_id: 'd01-concept', p_action: 'continue' });
  assert.equal(p1.progress.current_step_id, 'd01-q01');
  assert.equal(p2.progress.current_step_id, 'd01-q01', 'second continue must not advance again');
  assert.equal(p2.progress.revision, p1.progress.revision);
});

test('hints are recorded one level at a time; solution requires an attempt', async () => {
  await assert.rejects(store.serviceRpc('service_record_hint', { p_user_id: A, p_version: V, p_step_id: 'd01-code', p_variant_id: 'd01-code', p_level: 2, p_in_mock: false }), /hint_out_of_order/);
  const h1 = await store.serviceRpc('service_record_hint', { p_user_id: A, p_version: V, p_step_id: 'd01-code', p_variant_id: 'd01-code', p_level: 1, p_in_mock: false });
  assert.equal(h1.new, true);
  const h1b = await store.serviceRpc('service_record_hint', { p_user_id: A, p_version: V, p_step_id: 'd01-code', p_variant_id: 'd01-code', p_level: 1, p_in_mock: false });
  assert.equal(h1b.new, false);
  await assert.rejects(store.serviceRpc('service_record_solution_view', { p_user_id: A, p_version: V, p_step_id: 'd01-code', p_variant_id: 'd01-code' }), /attempt_required/);
  const sub = await store.userRpc(ctxA, 'bootcamp_submit', { p_version: V, p_submission_id: randomUUID(), p_step_id: 'd01-code', p_variant_id: 'd01-code', p_answer_text: '', p_code: 'def count_frequencies(nums):\n    return {}', p_mode: 'no_ai', p_kind: 'code' });
  assert.equal(sub.attempt.hints_used, 1, 'hints used are taken from server records, not the browser');
  assert.equal(sub.attempt.review_status, 'pending_review');
  const sol = await store.serviceRpc('service_record_solution_view', { p_user_id: A, p_version: V, p_step_id: 'd01-code', p_variant_id: 'd01-code' });
  assert.equal(sol.ok, true);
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

test('mock attempts stay queued until the mock ends', async () => {
  await store.userRpc(ctxA, 'bootcamp_mock', { p_version: V, p_day: 13, p_action: 'start' });
  const sub = await store.userRpc(ctxA, 'bootcamp_submit', { p_version: V, p_submission_id: randomUUID(), p_step_id: 'd13-m2', p_variant_id: 'd13-m2', p_answer_text: 'A list is mutable.', p_code: '', p_mode: 'mock_strict', p_kind: 'text' });
  assert.equal(sub.attempt.review_status, 'queued_mock');
  const early = await store.userRpc(ctxA, 'bootcamp_claim_evaluation', { p_attempt_id: sub.attempt.id, p_stale_seconds: 120 });
  assert.equal(early.claimed, false);
  assert.equal(early.reason, 'mock_in_progress');
  await store.userRpc(ctxA, 'bootcamp_mock', { p_version: V, p_day: 13, p_action: 'end' });
  const after = await store.userRpc(ctxA, 'bootcamp_claim_evaluation', { p_attempt_id: sub.attempt.id, p_stale_seconds: 120 });
  assert.equal(after.claimed, true);
});

test('export contains only the caller\'s rows', async () => {
  const exA = await store.userRpc(ctxA, 'bootcamp_export', { p_version: V });
  const exB = await store.userRpc(ctxB, 'bootcamp_export', { p_version: V });
  assert.ok(exA.attempts.length >= 2);
  assert.equal(exB.attempts.length, 0);
  assert.ok(exA.attempts.every((a) => a.user_id === A));
});
