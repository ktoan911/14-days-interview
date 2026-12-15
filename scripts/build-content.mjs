#!/usr/bin/env node
// Builds the reading-only curriculum (learner request, 2026-12-15) from
//   content/authoring/plan.mjs   – day titles, goals, LeetCode example, lesson titles, sources
//   content/lessons/<step>.md    – the lesson texts (one per step)
//   content/source/Bootcamp_curriculum.json – curriculum id, title and context
// into:
//   server/generated/public-curriculum.js – the learner curriculum
//   server/generated/private-specs.js     – empty: there are no graded questions any more
//   supabase/seed/01_curriculum.sql       – the same curriculum for Postgres
// Run: node scripts/build-content.mjs [--check]
// --check validates and verifies the generated files are up to date.

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

import { RUBRICS, RUBRIC_VERSION, DAILY_WEIGHTS, ASSESSMENT_STATES } from '../content/authoring/rubrics.mjs';
import plan, { MINUTES } from '../content/authoring/plan.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHECK_ONLY = process.argv.includes('--check');

const source = JSON.parse(readFileSync(join(ROOT, 'content/source/Bootcamp_curriculum.json'), 'utf8'));
export const CURRICULUM_VERSION = `bootcamp-${source.document_version}`;

const errors = [];
const fail = (msg) => errors.push(msg);

const LESSON_DIR = join(ROOT, 'content/lessons');
const lessonFiles = Object.fromEntries(
  readdirSync(LESSON_DIR).filter((f) => f.endsWith('.md')).map((f) => [f.slice(0, -3), readFileSync(join(LESSON_DIR, f), 'utf8').trim()]),
);

// Phrases that only make sense when the app asks questions; lessons must not use them.
const EXERCISE_PHRASES = [/bài code hôm nay/i, /bài coding hôm nay/i, /nộp bài/i, /buổi mock/i, /Bắt đầu mock/i,/câu hỏi của bước/i, /tự áp dụng vào bài code/i, /Đã đọc xong/];

const BLOCKS = [
  { key: 'algo', slot: 'concept', phase: 'algorithms', suffix: 'concept' },
  { key: 'ai', slot: 'ai', phase: 'ai', suffix: 'ai' },
  { key: 'se', slot: 'se', phase: 'se', suffix: 'se' },
];
const DAILY_MINUTES = Object.values(MINUTES).reduce((a, b) => a + b, 0);
if (DAILY_MINUTES !== 60) fail(`Minutes per day ${DAILY_MINUTES}, expected 60`);

const publicSteps = [];
const publicDays = [];
const seenIds = new Set();

if (plan.length !== 14) fail(`Plan must have 14 days, found ${plan.length}`);
plan.forEach((d, i) => {
  if (d.day !== i + 1) fail(`Plan day ${i + 1} is numbered ${d.day}`);
  if (!d.title || !d.goal_vi) fail(`Day ${d.day}: missing title or goal`);
  if (!d.leetcode || d.leetcode.difficulty !== 'Easy') fail(`Day ${d.day}: the LeetCode example must be Easy`);
  const pad = String(d.day).padStart(2, '0');
  const stepIds = [];
  BLOCKS.forEach((b, j) => {
    const a = d[b.key];
    const id = `d${pad}-${b.suffix}`;
    if (seenIds.has(id)) fail(`Duplicate step id ${id}`);
    seenIds.add(id);
    if (!a?.title_vi) fail(`${id}: missing title`);
    const lesson = lessonFiles[id];
    if (!lesson) fail(`${id}: missing lesson file content/lessons/${id}.md`);
    else {
      if (lesson.length < 1500) fail(`${id}: lesson is too short (${lesson.length} chars)`);
      for (const re of EXERCISE_PHRASES) if (re.test(lesson)) fail(`${id}: lesson refers to an in-app exercise (${re})`);
      if (b.key === 'algo' && !lesson.includes(d.leetcode.url)) fail(`${id}: lesson must link the LeetCode example ${d.leetcode.url}`);
    }
    publicSteps.push({
      id,
      day: d.day,
      order: j + 1,
      phase: b.phase,
      slot: b.slot,
      kind: 'text', // the database only knows text/code/reflection; lesson_only marks a reading step
      minutes: MINUTES[b.phase],
      title_vi: a?.title_vi,
      rubric: null,
      counts_toward_day: false,
      lesson_vi: lesson || null,
      lesson_first: true,
      lesson_only: true,
      prompt_en: null,
      topics: a?.topics || null,
      leetcode: b.key === 'algo' ? d.leetcode : null,
      sources: a?.sources || [],
    });
    stepIds.push(id);
  });
  publicDays.push({
    day: d.day,
    title: d.title,
    goal_vi: d.goal_vi,
    timing: publicSteps.filter((s) => s.day === d.day).map((s) => ({ minutes: s.minutes, activity: s.title_vi, step_id: s.id })),
    phase_budget: { ...MINUTES },
    leetcode: d.leetcode,
    mock: null,
    scenario_en: null,
    sources: [...new Map(BLOCKS.flatMap((b) => d[b.key]?.sources || []).map((s) => [s.url, s])).values()],
    step_ids: stepIds,
  });
});

for (const id of Object.keys(lessonFiles)) {
  if (!seenIds.has(id)) fail(`Lesson file ${id}.md does not match any step`);
}

const publicCurriculum = {
  schema_version: 1,
  curriculum_version: CURRICULUM_VERSION,
  rubric_version: RUBRIC_VERSION,
  reading_only: true,
  title: source.title,
  confirmed_context: source.confirmed_context,
  daily_budget_minutes: { reading_days_1_to_14: { ...MINUTES }, total_per_day: DAILY_MINUTES },
  // Kept so the dormant grading code and old backups still find these keys.
  assessment: { states: ASSESSMENT_STATES, daily_weights: DAILY_WEIGHTS },
  rubrics: RUBRICS,
  initial_state: { question_id: publicSteps[0]?.id, note_vi: 'Day 1 mở bằng bài lý thuyết thuật toán.' },
  days: publicDays,
  steps: publicSteps,
};

if (errors.length) {
  console.error(`Content validation failed (${errors.length}):\n- ` + errors.join('\n- '));
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Emit.
const banner = '// GENERATED by scripts/build-content.mjs — do not edit by hand.\n';
const publicJs = `${banner}export default ${JSON.stringify(publicCurriculum, null, 1)};\n`;
const privateJs = `${banner}// SERVER-ONLY. The curriculum is reading-only, so there are no answer specifications.\nexport const CURRICULUM_VERSION = ${JSON.stringify(CURRICULUM_VERSION)};\nexport default {};\n`;

function sqlLiteral(obj) {
  const json = JSON.stringify(obj);
  let tag = 'j';
  while (json.includes(`$${tag}$`)) tag += 'x';
  return `$${tag}$${json}$${tag}$::jsonb`;
}
const contentHash = createHash('sha256').update(publicJs).digest('hex').slice(0, 16);
let seed = `-- GENERATED by scripts/build-content.mjs — do not edit by hand.\n-- Curriculum ${CURRICULUM_VERSION}, content hash ${contentHash}\n`;
seed += '-- Reading-only curriculum. When UPDATING an existing project, run\n-- migrations/20261215000000_reading_only.sql AFTER this file (it removes the old question steps).\nbegin;\n';
seed += `-- Move existing positions out of the way so re-ordered steps never collide on (day, position).\nupdate public.curriculum_steps set position = position + 1000 where curriculum_version = '${CURRICULUM_VERSION}';\n`;
seed += `insert into public.curriculum_versions (id, rubric_version, content_hash, document)\nvalues ('${CURRICULUM_VERSION}', '${RUBRIC_VERSION}', '${contentHash}', ${sqlLiteral({ ...publicCurriculum, days: undefined, steps: undefined })})\non conflict (id) do update set rubric_version = excluded.rubric_version, content_hash = excluded.content_hash, document = excluded.document;\n`;
for (const d of publicDays) {
  seed += `insert into public.curriculum_days (curriculum_version, day, title, data) values ('${CURRICULUM_VERSION}', ${d.day}, ${sqlLiteral(d.title)}, ${sqlLiteral(d)})\non conflict (curriculum_version, day) do update set title = excluded.title, data = excluded.data;\n`;
}
for (const s of publicSteps) {
  seed += `insert into public.curriculum_steps (curriculum_version, step_id, day, position, phase, kind, minutes, data) values ('${CURRICULUM_VERSION}', '${s.id}', ${s.day}, ${s.order}, '${s.phase}', '${s.kind}', ${s.minutes}, ${sqlLiteral(s)})\non conflict (curriculum_version, step_id) do update set day = excluded.day, position = excluded.position, phase = excluded.phase, kind = excluded.kind, minutes = excluded.minutes, data = excluded.data;\n`;
}
seed += 'commit;\n';

const outputs = [
  [join(ROOT, 'server/generated/public-curriculum.js'), publicJs],
  [join(ROOT, 'server/generated/private-specs.js'), privateJs],
  [join(ROOT, 'supabase/seed/01_curriculum.sql'), seed],
];

if (CHECK_ONLY) {
  const stale = outputs.filter(([p, c]) => !existsSync(p) || readFileSync(p, 'utf8') !== c).map(([p]) => p);
  if (existsSync(join(ROOT, 'supabase/seed/02_answer_specs.sql'))) stale.push('supabase/seed/02_answer_specs.sql (no longer generated: delete it)');
  if (stale.length) {
    console.error('Generated files are out of date. Run: npm run build:content\n' + stale.join('\n'));
    process.exit(1);
  }
} else {
  mkdirSync(join(ROOT, 'supabase/seed'), { recursive: true });
  for (const [p, c] of outputs) writeFileSync(p, c);
}

console.log(
  `Content OK: ${publicDays.length} days, ${publicSteps.length} reading steps, version ${CURRICULUM_VERSION}, hash ${contentHash}${CHECK_ONLY ? ' (check only)' : ''}`,
);
