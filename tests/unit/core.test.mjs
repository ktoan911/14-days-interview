import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import curriculum from '../../server/generated/public-curriculum.js';
import { outcomeFor, reviewItemsFor, pickDueReviews } from '../../public/app/shared/scoring.js';
import { validateFeedback, buildGradingRequest } from '../../server/ai/tutor.js';
import { loadConfig } from '../../server/config.js';

const lessonOf = (id) => curriculum.steps.find((s) => s.id === id);

test('generated content is current and valid', () => {
  const out = execFileSync('node', ['scripts/build-content.mjs', '--check'], { encoding: 'utf8' });
  assert.match(out, /Content OK: 14 days, 42 reading steps/);
});

test('every day is three lessons in order: Algorithms, AI, SE — 60 minutes, both AI and SE every day', () => {
  assert.equal(curriculum.reading_only, true);
  assert.equal(curriculum.days.length, 14);
  for (const d of curriculum.days) {
    const steps = curriculum.steps.filter((s) => s.day === d.day).sort((a, b) => a.order - b.order);
    assert.deepEqual(steps.map((s) => s.phase), ['algorithms', 'ai', 'se'], `Day ${d.day} phases`);
    assert.deepEqual(steps.map((s) => s.id), ['concept', 'ai', 'se'].map((x) => `d${String(d.day).padStart(2, '0')}-${x}`));
    assert.equal(steps.reduce((a, s) => a + s.minutes, 0), 60);
    assert.deepEqual(d.phase_budget, { algorithms: 25, ai: 20, se: 15 });
    assert.equal(d.mock, null, `Day ${d.day} is an ordinary learning day`);
  }
  assert.equal(curriculum.initial_state.question_id, 'd01-concept');
});

test('no exercises: every step is a reading lesson with no question, grading or hints', () => {
  for (const s of curriculum.steps) {
    assert.equal(s.lesson_only, true, `${s.id} is reading-only`);
    assert.equal(s.lesson_first, true);
    assert.equal(s.kind, 'text', 'the database only accepts text/code/reflection');
    assert.equal(s.prompt_en, null, `${s.id} has no question`);
    assert.equal(s.counts_toward_day, false);
    assert.ok(!s.variants && !s.signature && !s.starter_code, `${s.id} has no coding exercise`);
    assert.ok(s.lesson_vi.length > 1800, `${s.id} lesson is detailed (${s.lesson_vi.length} chars)`);
    assert.match(s.lesson_vi, /```|\|/, `${s.id} lesson has examples or tables`);
    assert.doesNotMatch(s.lesson_vi, /bài code hôm nay|nộp bài|buổi mock|câu hỏi của bước/i, `${s.id} does not point to an in-app exercise`);
  }
});

test('each algorithms lesson works through exactly one LeetCode Easy problem and explains why', () => {
  const ids = new Set();
  for (const d of curriculum.days) {
    const algo = lessonOf(`d${String(d.day).padStart(2, '0')}-concept`);
    assert.equal(algo.leetcode.difficulty, 'Easy');
    assert.equal(d.leetcode.id, algo.leetcode.id);
    assert.ok(!ids.has(algo.leetcode.id), `LeetCode ${algo.leetcode.id} is used once`);
    ids.add(algo.leetcode.id);
    assert.ok(algo.lesson_vi.includes(algo.leetcode.url), `${algo.id} links its problem`);
    assert.match(algo.lesson_vi, /Vì sao/i, `${algo.id} explains why the solution works`);
    assert.match(algo.lesson_vi, /class (Solution|MyQueue)/, `${algo.id} shows the solution code`);
    for (const id of ['ai', 'se']) assert.equal(lessonOf(`d${String(d.day).padStart(2, '0')}-${id}`).leetcode, null);
  }
});

test('no graph / BFS / DFS content anywhere in the learner curriculum', () => {
  const text = JSON.stringify(curriculum.steps) + JSON.stringify(curriculum.days);
  assert.ok(!/\bBFS\b|\bDFS\b|flood fill|flood_fill/i.test(text));
});

test('outcome separates independent, assisted and attempted', () => {
  assert.equal(outcomeFor({ verdict: 'correct', hintsUsed: 0, solutionViewed: false, mode: 'practice' }), 'independent');
  assert.equal(outcomeFor({ verdict: 'correct', hintsUsed: 1, solutionViewed: false, mode: 'practice' }), 'assisted');
  assert.equal(outcomeFor({ verdict: 'correct', hintsUsed: 0, solutionViewed: false, mode: 'assisted' }), 'assisted');
  assert.equal(outcomeFor({ verdict: 'partially_correct', hintsUsed: 0, solutionViewed: false, mode: 'practice' }), 'attempted');
  assert.equal(outcomeFor({ verdict: 'not_assessed', hintsUsed: 0, solutionViewed: false, mode: 'practice' }), 'not_assessed');
});

test('review items follow 1/3/7 learning days from real evidence only', () => {
  // Grading code is dormant (reading-only curriculum); keep its rules tested on a synthetic step.
  const step = { id: 'x-code', day: 3, phase: 'algorithms', kind: 'code', slot: 'code' };
  assert.deepEqual(reviewItemsFor({ step, topicId: step.id, verdict: 'correct', hintsUsed: 0, solutionViewed: false }), []);
  const items = reviewItemsFor({ step, topicId: step.id, verdict: 'incorrect', hintsUsed: 0, solutionViewed: false, correction: 'check before insert' });
  assert.deepEqual(items.map((i) => i.due_day), [4, 6, 10]);
  const due = pickDueReviews([
    { id: '1', topic_id: 'a', reason: 'hint_used', due_day: 4, status: 'due' },
    { id: '2', topic_id: 'b', reason: 'error', due_day: 4, status: 'due' },
    { id: '3', topic_id: 'c', reason: 'hint_used', due_day: 3, status: 'failed' },
    { id: '4', topic_id: 'd', reason: 'error', due_day: 9, status: 'due' },
  ], 4);
  assert.deepEqual(due.map((d) => d.id), ['3', '2']);
});

test('feedback validation: scores bounded, unknown criteria ignored, long code hidden', () => {
  const step = { id: 'x-q', day: 1, phase: 'algorithms', kind: 'text', slot: 'review', title_vi: 'x', prompt_en: 'What is the time complexity of this function, and why?' };
  const rubric = curriculum.rubrics.formative;
  const { assessed } = buildGradingRequest({ step, variant: null, spec: { key_points: [], hints: [] }, rubric, attempt: { attempt_number: 1, hints_used: 0, solution_viewed: false, mode: 'practice', answer_text: '', code: '' } });
  assert.throws(() => validateFeedback({ verdict: 'correct', criteria: [{ id: 'understanding', score: 99 }], explanation_vi: '', correction_vi: '' }, assessed));
  const longCode = '```python\n' + 'x = 1\n'.repeat(12) + '```';
  const v = validateFeedback({ verdict: 'correct', criteria: [{ id: 'understanding', score: 7, rationale_vi: 'ok' }, { id: 'hack', score: 1000 }], explanation_vi: longCode, correction_vi: 'x', code_review_vi: '', next_action: 'continue', english_improvement_en: '', english_note_vi: '' }, assessed);
  assert.deepEqual(v.scores, { understanding: 7, expression: null });
  assert.ok(!v.body.explanation_vi.includes('x = 1'));
});

test('config never enables dev auth in production', () => {
  const saved = { ...process.env };
  Object.assign(process.env, { VERCEL: '1', BOOTCAMP_DEV_DATABASE_URL: 'postgres://x', BOOTCAMP_DEV_AUTH_SECRET: 'x'.repeat(40) });
  delete process.env.SUPABASE_URL;
  const cfg = loadConfig();
  process.env = saved;
  assert.equal(cfg.storage, 'none');
  assert.ok(cfg.problems.some((p) => p.includes('BOOTCAMP_DEV')));
});
