import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import curriculum from '../../server/generated/public-curriculum.js';
import { dailySummary, mockSummary, outcomeFor, reviewItemsFor, pickDueReviews } from '../../public/app/shared/scoring.js';
import { validateFeedback, buildGradingRequest } from '../../server/ai/tutor.js';
import { loadConfig } from '../../server/config.js';

const NO_SE_DAYS = [1, 2, 3, 4, 5, 6, 10];

test('generated content is current and valid', () => {
  const out = execFileSync('node', ['scripts/build-content.mjs', '--check'], { encoding: 'utf8' });
  assert.match(out, /Content OK: 14 days/);
});

test('every day has real content, 60 minutes, and the right phase budgets', () => {
  for (const d of curriculum.days) {
    const steps = curriculum.steps.filter((s) => s.day === d.day);
    assert.ok(steps.length >= (NO_SE_DAYS.includes(d.day) ? 5 : 6), `Day ${d.day} has ${steps.length} steps`);
    assert.equal(steps.reduce((a, s) => a + s.minutes, 0), 60);
    for (const s of steps) {
      assert.ok(s.prompt_en && s.prompt_en.length > 30, `${s.id} prompt`);
      assert.ok(!/coming soon/i.test(JSON.stringify(s)));
    }
  }
  // Day 7 is an intentional independent retry of Day 3 (new examples); nothing else repeats.
  const prompts = curriculum.steps.filter((s) => s.id !== 'd07-code').map((s) => s.prompt_en);
  assert.equal(new Set(prompts).size, prompts.length, 'no repeated generic questions');
  const d7 = curriculum.steps.find((s) => s.id === 'd07-code');
  const d3 = curriculum.steps.find((s) => s.id === 'd03-code');
  assert.notDeepEqual(d7.examples, d3.examples, 'retry uses different examples');
});

test('Day 1 opens with theory; the pending Big O question keeps its original code as step 2', () => {
  assert.equal(curriculum.initial_state.question_id, 'd01-concept');
  const first = curriculum.steps.find((x) => x.id === 'd01-concept');
  assert.equal(first.order, 1);
  assert.equal(first.lesson_first, true);
  const s = curriculum.steps.find((x) => x.id === 'd01-q01');
  assert.equal(s.order, 2);
  assert.match(s.code, /def calculate\(nums\):\n {4}total = 0\n\n {4}for num in nums:\n {8}total \+= num\n\n {4}return total/);
  assert.match(s.context_en, /excluding the input/);
});

test('every ordinary day teaches theory before each block, with detailed lessons', () => {
  for (let day = 1; day <= 12; day++) {
    const steps = curriculum.steps.filter((x) => x.day === day).sort((a, b) => a.order - b.order);
    assert.equal(steps[0].slot, 'concept', `Day ${day} starts with the algorithms lesson`);
    for (const slot of ['concept', 'ai', 'se']) {
      const st = steps.find((x) => x.slot === slot);
      if (!st && slot === 'se' && NO_SE_DAYS.includes(day)) continue;
      assert.equal(st.lesson_first, true, `${st.id} lesson first`);
      assert.ok(st.lesson_vi.length > 1800, `${st.id} lesson is detailed (${st.lesson_vi.length} chars)`);
      assert.match(st.lesson_vi, /```|\|/, `${st.id} lesson has examples or tables`);
    }
    const code = steps.find((x) => x.slot === 'code');
    assert.equal(code.lesson_ref, `d${String(day).padStart(2, '0')}-concept`);
  }
});

test('no graph / BFS / DFS content anywhere in the learner curriculum', () => {
  const text = JSON.stringify(curriculum.steps) + JSON.stringify(curriculum.days);
  assert.ok(!/\bBFS\b|\bDFS\b|flood fill|flood_fill/i.test(text));
  const d11 = curriculum.steps.find((x) => x.id === 'd11-code');
  assert.match(d11.signature, /group_anagrams/);
});

test('daily total only when all four sections are assessed', () => {
  const full = { scores: { correctness: 20, approach_complexity: 10, edge_tests: 5, clarity: 5 } };
  const latest = { 'd08-code': full, 'd08-ai': { scores: { core_idea: 10, application: 5 } }, 'd08-se': { scores: { explanation: 8, decision: 7 } } };
  let s = dailySummary(curriculum, 8, latest);
  assert.equal(s.total, null);
  assert.equal(s.max, 100);
  assert.equal(s.sections.algorithms.score, 40);
  assert.equal(s.sections.english, null);
  latest['d08-en'] = { scores: { followable: 7, terminology: null } };
  s = dailySummary(curriculum, 8, latest);
  assert.equal(s.sections.english, null, 'a null criterion leaves the section unassessed');
  latest['d08-en'] = { scores: { followable: 7, terminology: 3 } };
  s = dailySummary(curriculum, 8, latest);
  assert.equal(s.total, 40 + 15 + 15 + 10);
});

test('no Python syntax lessons: days without an SE block move its 10 minutes to AI and score out of 85', () => {
  for (const day of NO_SE_DAYS) {
    const steps = curriculum.steps.filter((x) => x.day === day);
    assert.ok(!steps.some((x) => x.phase === 'se'), `Day ${day} has no SE step`);
    assert.equal(steps.find((x) => x.phase === 'ai').minutes, 25, `Day ${day} AI block is 25 minutes`);
    assert.deepEqual(curriculum.days.find((d) => d.day === day).phase_budget, { algorithms: 30, ai: 25, english: 5 });
  }
  const d1 = curriculum.steps.find((x) => x.id === 'd01-concept');
  assert.doesNotMatch(d1.lesson_vi, /Python tối thiểu|Biến và kiểu dữ liệu/);
  assert.doesNotMatch(curriculum.steps.find((x) => x.id === 'd13-m2').prompt_en, /tuple|def add_tag/);
  const full = { scores: { correctness: 20, approach_complexity: 10, edge_tests: 5, clarity: 5 } };
  const latest = { 'd02-code': full, 'd02-ai': { scores: { core_idea: 10, application: 5 } } };
  let s = dailySummary(curriculum, 2, latest);
  assert.equal(s.total, null);
  assert.deepEqual(Object.keys(s.sections).sort(), ['ai', 'algorithms', 'english']);
  latest['d02-en'] = { scores: { followable: 7, terminology: 3 } };
  s = dailySummary(curriculum, 2, latest);
  assert.equal(s.total, 40 + 15 + 10);
  assert.equal(s.max, 85);
});

test('mock summary uses the mock rubric and averages repeated criteria', () => {
  const latest = {
    'd13-m1': { scores: { communication: 10 } },
    'd13-m2': { scores: { python_se: 20 } },
    'd13-m3': { scores: { correctness: 35, reasoning_complexity: 10 } },
    'd13-m4': { scores: { testing_debugging: 15 } },
    'd13-m5': { scores: { python_se: 10, communication: 6 } },
  };
  const s = mockSummary(curriculum, 13, latest);
  assert.equal(s.criteria.python_se, 15);
  assert.equal(s.criteria.communication, 8);
  assert.equal(s.total, 35 + 10 + 15 + 15 + 8);
  delete latest['d13-m4'];
  assert.equal(mockSummary(curriculum, 13, latest).total, null);
});

test('outcome separates independent, assisted and attempted', () => {
  assert.equal(outcomeFor({ verdict: 'correct', hintsUsed: 0, solutionViewed: false, mode: 'practice' }), 'independent');
  assert.equal(outcomeFor({ verdict: 'correct', hintsUsed: 1, solutionViewed: false, mode: 'practice' }), 'assisted');
  assert.equal(outcomeFor({ verdict: 'correct', hintsUsed: 0, solutionViewed: false, mode: 'assisted' }), 'assisted');
  assert.equal(outcomeFor({ verdict: 'partially_correct', hintsUsed: 0, solutionViewed: false, mode: 'practice' }), 'attempted');
  assert.equal(outcomeFor({ verdict: 'not_assessed', hintsUsed: 0, solutionViewed: false, mode: 'practice' }), 'not_assessed');
});

test('review items follow 1/3/7 learning days from real evidence only', () => {
  const step = curriculum.steps.find((s) => s.id === 'd03-code');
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
  const step = curriculum.steps.find((s) => s.id === 'd01-q01');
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
