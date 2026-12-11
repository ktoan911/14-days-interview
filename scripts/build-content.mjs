#!/usr/bin/env node
// Converts the authoring input (content/source/Bootcamp_curriculum.json) plus
// the original teaching content in content/authoring/ into:
//   server/generated/public-curriculum.js  – sanitized learner curriculum
//   server/generated/private-specs.js      – server-only answer specifications
//   supabase/seed/*.sql                    – the same data for Postgres
// and validates the result. Run: node scripts/build-content.mjs [--check]
// --check validates and verifies the generated files are up to date.

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

import { RUBRICS, RUBRIC_VERSION, DAILY_WEIGHTS, ASSESSMENT_STATES } from '../content/authoring/rubrics.mjs';
import days0103 from '../content/authoring/days-01-03.mjs';
import days0406 from '../content/authoring/days-04-06.mjs';
import days0709 from '../content/authoring/days-07-09.mjs';
import days1012, { dayOverrides } from '../content/authoring/days-10-12.mjs';
import days1314, { extensionSpecs, d14CodeVariant, mockHints } from '../content/authoring/days-13-14.mjs';
import corePool from '../content/authoring/core-variants.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHECK_ONLY = process.argv.includes('--check');

const source = JSON.parse(readFileSync(join(ROOT, 'content/source/Bootcamp_curriculum.json'), 'utf8'));
const authored = [...days0103, ...days0406, ...days0709, ...days1012, ...days1314];
const poolById = Object.fromEntries(corePool.map((v) => [v.id, v]));

export const CURRICULUM_VERSION = `bootcamp-${source.document_version}`;

const errors = [];
const fail = (msg) => errors.push(msg);

// ---------------------------------------------------------------------------
// Theory-first layout (learner request, 2026-12-11): every day opens with a
// full lesson that must be read before its question. Long lessons live in
// content/lessons/<stepId>.md and replace the short inline lesson text.
const LESSON_DIR = join(ROOT, 'content/lessons');
const lessonFiles = Object.fromEntries(
  readdirSync(LESSON_DIR).filter((f) => f.endsWith('.md')).map((f) => [f.slice(0, -3), readFileSync(join(LESSON_DIR, f), 'utf8').trim()]),
);

// Learner request (2026-12-11): no Python syntax lessons. These days had a
// Python-basics SE block; it was removed and its 10 minutes moved to AI (15 → 25).
const NO_SE_DAYS = new Set([1, 2, 3, 4, 5, 6, 10]);

// New order and minutes inside the 30-minute algorithms block.
function reorderDay(day, steps) {
  const bySlot = (slot) => steps.filter((x) => x.slot === slot && x.phase === 'algorithms');
  if (day > 12) return steps;
  const rest = steps.filter((x) => x.phase !== 'algorithms');
  const [concept] = bySlot('concept');
  const [code] = bySlot('code');
  const [review] = bySlot('review');
  if (!concept || !code || !review) {
    fail(`Day ${day}: expected concept, code and review steps`);
    return steps;
  }
  const algo = day === 1
    ? [{ ...concept, minutes: 10 }, { ...review, minutes: 3 }, { ...code, minutes: 17 }]
    : [{ ...concept, minutes: 10 }, { ...code, minutes: 17 }, { ...review, minutes: 3 }];
  return [...algo, ...rest];
}

// Learner-requested day changes (Day 11: no graph/BFS/DFS).
function applyDayOverride(src) {
  const o = dayOverrides[src.day];
  if (!o) return src;
  return {
    ...src,
    title: o.title ?? src.title,
    goal_vi: o.goal_vi ?? src.goal_vi,
    algorithm_topics: o.algorithm_topics ?? src.algorithm_topics,
    leetcode: o.leetcode ?? src.leetcode,
    conditional: 'conditional' in o ? o.conditional : src.conditional,
    exercise: o.exercise ?? src.exercise,
    source_keys: o.source_keys ?? src.source_keys,
    reference_sources: o.reference_sources ?? src.reference_sources,
    english: o.english_prompt_en ? { ...src.english, prompt_en: o.english_prompt_en } : src.english,
    review: o.exit_ticket_vi ? { ...src.review, exit_ticket_vi: o.exit_ticket_vi } : src.review,
    lesson_focus_vi: o.lesson_focus_vi ?? (o.exercise ? 'Dạy sorted với key= và mẫu gom nhóm bằng dict bằng ví dụ khác đề; không đưa lời giải Group Anagrams trước lần thử.' : src.lesson_focus_vi),
  };
}

// ---------------------------------------------------------------------------
// 1. Validate the authoring input itself.
if (source.schema_version !== 1) fail('Unsupported schema_version in source JSON');
if (!Array.isArray(source.days) || source.days.length !== 14) fail('Source must contain 14 days');

const sourceExerciseIds = new Set();
for (const d of source.days) {
  const sum = d.timing.reduce((a, t) => a + t.minutes, 0);
  if (sum !== 60) fail(`Source Day ${d.day}: timing sums to ${sum}, expected 60`);
  for (const ex of [d.exercise, d.optional_extension?.exercise].filter(Boolean)) {
    if (sourceExerciseIds.has(ex.id)) fail(`Duplicate exercise id in source: ${ex.id}`);
    sourceExerciseIds.add(ex.id);
  }
  for (const key of d.source_keys || []) {
    if (!source.source_catalog[key]) fail(`Day ${d.day}: unknown source key ${key}`);
  }
}

// ---------------------------------------------------------------------------
// 2. Helpers.
const sourceFor = (keys) =>
  [...new Set(keys)].filter((k) => source.source_catalog[k]).map((k) => ({ key: k, ...source.source_catalog[k] }));

function starterFor(signature, prefix = '') {
  if (!signature) return '';
  return `${prefix}${signature}\n    # Your code here\n    pass\n`;
}

function splitChecks(checks = [], answerBearing = []) {
  const pub = [];
  const priv = [];
  checks.forEach((c, i) => (answerBearing.includes(i) ? priv : pub).push(c));
  return { pub, priv };
}

function privateSpec(base, extra = {}) {
  const p = base.private || {};
  return {
    key_points: p.key_points || [],
    common_mistakes: p.common_mistakes || [],
    hints: p.hints || [],
    solution: p.solution || null,
    reference_tests: p.reference_tests || null,
    ...extra,
  };
}

const publicSteps = [];
const privateSpecs = {};
const publicDays = [];
const allIds = new Set();
const claim = (id, what) => {
  if (allIds.has(id)) fail(`Duplicate id ${id} (${what})`);
  allIds.add(id);
};

function exerciseVariant(dayNum, ex, { variantId, kind = 'code', rubric = 'algorithms', starterPrefix = '', answerBearing = [], optional = false, pattern_vi = null, privateBase, extraPrivate = {} }) {
  const { pub, priv } = splitChecks(ex.checks_vi, answerBearing);
  privateSpecs[variantId] = privateSpec(privateBase, { answer_checks_vi: priv, ...extraPrivate });
  return {
    variant_id: variantId,
    kind,
    rubric,
    optional,
    pattern_vi,
    title_en: ex.title_en,
    prompt_en: ex.prompt_en,
    signature: ex.signature,
    starter_code: starterFor(ex.signature, starterPrefix),
    examples: ex.examples,
    edge_cases: ex.edge_cases,
    constraints: ex.constraints,
    criteria_public_vi: pub,
  };
}

function poolVariant(id) {
  const v = poolById[id];
  if (!v) {
    fail(`Unknown core variant ${id}`);
    return null;
  }
  privateSpecs[id] = privateSpec(v, { answer_checks_vi: [] });
  return {
    variant_id: id,
    kind: 'code',
    rubric: 'algorithms',
    optional: false,
    pattern_vi: v.pattern_vi,
    pattern_day: v.pattern_day,
    title_en: v.title_en,
    prompt_en: v.prompt_en,
    signature: v.signature,
    starter_code: starterFor(v.signature),
    examples: v.examples,
    edge_cases: v.edge_cases,
    constraints: v.constraints,
    criteria_public_vi: [],
  };
}

// ---------------------------------------------------------------------------
// 3. Merge per day.
for (const rawSrc of source.days) {
  const src = applyDayOverride(rawSrc);
  const auth = authored.find((a) => a.day === src.day);
  if (!auth) {
    fail(`No authored content for Day ${src.day}`);
    continue;
  }
  const isMockDay = Boolean(auth.mock);
  let order = 0;
  const dayStepIds = [];

  for (const a of reorderDay(src.day, auth.steps)) {
    claim(a.id, `step Day ${src.day}`);
    order += 1;
    const step = {
      id: a.id,
      day: src.day,
      order,
      phase: a.phase,
      slot: a.slot,
      kind: a.kind,
      minutes: a.minutes,
      title_vi: a.title_vi,
      rubric: a.rubric,
      counts_toward_day: Boolean(a.counts),
      lesson_vi: lessonFiles[a.id] || a.lesson_vi || null,
      lesson_first: Boolean(lessonFiles[a.id]),
      lesson_ref: a.slot === 'code' || a.slot === 'review' ? `d${String(src.day).padStart(2, '0')}-concept` : null,
      review_of: a.review_of || [],
      mock_criteria: a.mock_criteria || null,
      practiced_note_vi: a.practiced_note_vi || null,
      variant_rule_vi: a.variant_rule_vi || null,
      readiness_vi: a.readiness ? src.conditional?.readiness_vi || null : null,
      sources: [],
    };
    if (!RUBRICS[a.rubric]) fail(`${a.id}: unknown rubric ${a.rubric}`);

    let extraPrivate = { tutor_focus_vi: src.lesson_focus_vi || null };

    if (a.from === 'exercise') {
      const ex = src.exercise;
      Object.assign(step, {
        title_en: ex.title_en,
        prompt_en: ex.prompt_en,
        signature: ex.signature,
        starter_code: starterFor(ex.signature, a.starter_prefix || ''),
        examples: ex.examples,
        edge_cases: ex.edge_cases,
        constraints: ex.constraints,
        exercise_id: ex.id,
      });
      const { pub, priv } = splitChecks(ex.checks_vi, a.private?.answer_bearing_checks || []);
      step.criteria_public_vi = pub;
      extraPrivate.answer_checks_vi = priv;
      if (src.leetcode && a.slot === 'code') step.leetcode = src.leetcode;
      step.sources = sourceFor(src.source_keys || []);
    } else if (a.from === 'ai' || a.from === 'se') {
      const block = src[a.from];
      Object.assign(step, { prompt_en: block.question_en, topics: block.topics, focus_vi: block.focus_vi || null });
      extraPrivate.success_vi = block.success_vi || null;
      step.sources = sourceFor(
        (src.source_keys || []).filter((k) => (a.from === 'ai' ? /^(ml_|rag)/.test(k) : !/^(ml_|rag)/.test(k))).concat(a.sources_extra || []),
      );
    } else if (a.from === 'english') {
      Object.assign(step, {
        prompt_en: src.english.prompt_en + (a.prompt_suffix_en || ''),
        exit_ticket_vi: src.review.exit_ticket_vi,
      });
    } else {
      Object.assign(step, {
        prompt_en: a.prompt_en,
        code: a.code || null,
        context_en: a.context_en || null,
        title_en: a.title_en || null,
        signature: a.signature || null,
        starter_code: a.kind === 'code' ? starterFor(a.signature, a.starter_prefix || '') : null,
        examples: a.examples || null,
        edge_cases: a.edge_cases || null,
        constraints: a.constraints || null,
      });
      if (a.slot === 'concept' || a.slot === 'review') step.sources = sourceFor(src.source_keys || []).filter((s) => !/^(ml_|rag)/.test(s.key));
    }

    if (!step.prompt_en) fail(`${a.id}: missing prompt_en`);

    // Hints: three levels everywhere; mock questions get hints only for assisted practice.
    const hints = a.private?.hints?.length ? a.private.hints : mockHints[a.id] || [];
    if (hints.length !== 3) fail(`${a.id}: expected 3 hint levels, found ${hints.length}`);
    if (!a.private?.solution) fail(`${a.id}: missing solution`);
    if (a.kind === 'code' && !a.private?.solution?.code) fail(`${a.id}: code step without solution code`);
    if (a.kind === 'code' && !a.private?.reference_tests) fail(`${a.id}: code step without reference tests`);
    privateSpecs[a.id] = privateSpec({ private: { ...a.private, hints } }, extraPrivate);

    // Variants.
    if (a.variants) {
      step.variants = [];
      for (const v of a.variants) {
        if (v === 'default') {
          step.variants.push({
            variant_id: a.id,
            kind: a.kind,
            rubric: a.rubric,
            optional: false,
            pattern_vi: null,
            title_en: step.title_en || step.title_vi,
            prompt_en: step.prompt_en,
            signature: step.signature || null,
            starter_code: step.starter_code || null,
            examples: step.examples || null,
            edge_cases: step.edge_cases || null,
            constraints: step.constraints || null,
            criteria_public_vi: step.criteria_public_vi || [],
            is_default: true,
          });
        } else if (v === 'd12-code-dp') {
          const ext = src.optional_extension;
          claim(ext.exercise.id, 'optional extension');
          const spec = extensionSpecs[ext.exercise.id];
          step.variants.push({
            ...exerciseVariant(src.day, ext.exercise, {
              variantId: ext.exercise.id,
              optional: true,
              pattern_vi: spec.pattern_vi,
              answerBearing: spec.private.answer_bearing_checks,
              privateBase: spec,
              extraPrivate: { tutor_focus_vi: ext.eligibility_vi },
            }),
            eligibility_vi: ext.eligibility_vi,
            topics: ext.topics,
          });
        } else if (v === 'd14-code') {
          claim(d14CodeVariant.id, 'Day 14 coding repair');
          step.variants.push(
            exerciseVariant(src.day, src.exercise, {
              variantId: d14CodeVariant.id,
              pattern_vi: d14CodeVariant.pattern_vi,
              answerBearing: d14CodeVariant.private.answer_bearing_checks,
              privateBase: d14CodeVariant,
            }),
          );
        } else {
          const pv = poolVariant(v);
          if (pv) step.variants.push(pv);
        }
      }
      if (step.variants.filter((x) => !x.optional).length === 0) fail(`${a.id}: no required variant`);
    }

    publicSteps.push(step);
    dayStepIds.push(step.id);
  }

  // Budget checks.
  const steps = publicSteps.filter((s) => s.day === src.day);
  const total = steps.reduce((acc, s) => acc + s.minutes, 0);
  if (total !== 60) fail(`Day ${src.day}: step minutes total ${total}, expected 60`);
  const byPhase = {};
  for (const s of steps) byPhase[s.phase] = (byPhase[s.phase] || 0) + s.minutes;
  const expected = isMockDay ? { mock: 30, repair: 30 } : NO_SE_DAYS.has(src.day) ? { algorithms: 30, ai: 25, english: 5 } : { algorithms: 30, ai: 15, se: 10, english: 5 };
  if (!isMockDay && NO_SE_DAYS.has(src.day) !== !steps.some((x) => x.phase === 'se')) fail(`Day ${src.day}: SE block ${NO_SE_DAYS.has(src.day) ? 'should be removed' : 'is missing'}`);
  for (const [ph, m] of Object.entries(expected)) {
    if (byPhase[ph] !== m) fail(`Day ${src.day}: phase ${ph} has ${byPhase[ph] || 0} min, expected ${m}`);
  }

  publicDays.push({
    day: src.day,
    title: src.title,
    goal_vi: src.goal_vi,
    timing: steps.map((x) => ({ minutes: x.minutes, activity: x.title_vi, step_id: x.id })),
    algorithm_topics: src.algorithm_topics,
    phase_budget: expected,
    leetcode: src.leetcode,
    review: { due: src.review.due, retry_days: src.review.retry_days, exit_ticket_vi: src.review.exit_ticket_vi },
    conditional: src.conditional || null,
    mock: auth.mock || null,
    mock_rules: src.mock_rules ? src.mock_rules.filter((r) => !/^Rubric/.test(r)) : null,
    scenario_en: auth.scenario_en || null,
    sources: src.reference_sources,
    step_ids: dayStepIds,
  });
}

// Every day 1–12 opens each block with a full lesson.
for (const st of publicSteps) {
  if (st.day <= 12 && ['concept', 'ai', 'se'].includes(st.slot) && !st.lesson_first) fail(`${st.id}: missing lesson file content/lessons/${st.id}.md`);
  if (st.lesson_ref && !publicSteps.some((x) => x.id === st.lesson_ref)) st.lesson_ref = null;
}
for (const id of Object.keys(lessonFiles)) {
  if (!publicSteps.some((x) => x.id === id)) fail(`Lesson file ${id}.md does not match any step`);
}

// Mock hint arrays: make sure every mock step got one.
for (const s of publicSteps.filter((x) => x.phase === 'mock')) {
  if (!privateSpecs[s.id].hints.length) fail(`${s.id}: mock step without assisted-practice hints`);
}

// ---------------------------------------------------------------------------
// 4. Assemble public curriculum.
const publicCurriculum = {
  schema_version: 1,
  curriculum_version: CURRICULUM_VERSION,
  rubric_version: RUBRIC_VERSION,
  title: source.title,
  confirmed_context: source.confirmed_context,
  daily_budget_minutes: source.daily_budget_minutes,
  priorities: source.priorities,
  learning_rules: source.learning_rules,
  spaced_retrieval: source.spaced_retrieval,
  assessment: {
    states: ASSESSMENT_STATES,
    evidence_to_record: source.assessment.evidence_to_record,
    daily_weights: DAILY_WEIGHTS,
    partial_rule: source.assessment.partial_rule,
  },
  rubrics: RUBRICS,
  source_catalog: source.source_catalog,
  initial_state: { ...source.initial_state, question_id: publicSteps.find((x) => x.day === 1 && x.order === 1).id, note_vi: 'Theo yêu cầu học lý thuyết trước: Day 1 mở bằng bài lý thuyết Big O; câu Big O đang dở là bước 2, vẫn chưa có câu trả lời.' },
  days: publicDays,
  steps: publicSteps,
};

// ---------------------------------------------------------------------------
// 5. Leak check: no private text may appear in the public payload.
const publicText = JSON.stringify(publicCurriculum);
for (const [id, spec] of Object.entries(privateSpecs)) {
  const secrets = [
    ...(spec.hints || []),
    spec.solution?.answer_en,
    spec.solution?.code,
    spec.success_vi,
    ...(spec.answer_checks_vi || []),
    ...(spec.key_points || []),
  ].filter((s) => typeof s === 'string' && s.length > 24);
  for (const s of secrets) {
    if (publicText.includes(JSON.stringify(s).slice(1, -1))) fail(`Leak: private text of ${id} appears in public curriculum: ${s.slice(0, 60)}…`);
  }
}
// Every authored success_vi from the source must be private.
for (const d of source.days) {
  for (const block of [d.ai, d.se]) {
    if (block?.success_vi && publicText.includes(block.success_vi)) fail(`Leak: success_vi of Day ${d.day}`);
  }
}

if (errors.length) {
  console.error(`Content validation failed (${errors.length}):\n- ` + errors.join('\n- '));
  process.exit(1);
}

// ---------------------------------------------------------------------------
// 6. Emit.
const banner = '// GENERATED by scripts/build-content.mjs — do not edit by hand.\n';
const publicJs = `${banner}export default ${JSON.stringify(publicCurriculum, null, 1)};\n`;
const privateJs = `${banner}// SERVER-ONLY. Never import this file from browser code or serve it statically.\nexport const CURRICULUM_VERSION = ${JSON.stringify(CURRICULUM_VERSION)};\nexport default ${JSON.stringify(privateSpecs, null, 1)};\n`;

function sqlLiteral(obj) {
  const json = JSON.stringify(obj);
  let tag = 'j';
  while (json.includes(`$${tag}$`)) tag += 'x';
  return `$${tag}$${json}$${tag}$::jsonb`;
}
const contentHash = createHash('sha256').update(publicJs + privateJs).digest('hex').slice(0, 16);
const seedHead = `-- GENERATED by scripts/build-content.mjs — do not edit by hand.\n-- Curriculum ${CURRICULUM_VERSION}, content hash ${contentHash}\n`;
let seed = `${seedHead}-- Part 1/2: public curriculum (run after the migration).\nbegin;\n`;
seed += `-- Move existing positions out of the way so re-ordered steps never collide on (day, position).\nupdate public.curriculum_steps set position = position + 1000 where curriculum_version = '${CURRICULUM_VERSION}';\n`;
seed += `insert into public.curriculum_versions (id, rubric_version, content_hash, document)\nvalues ('${CURRICULUM_VERSION}', '${RUBRIC_VERSION}', '${contentHash}', ${sqlLiteral({ ...publicCurriculum, days: undefined, steps: undefined })})\non conflict (id) do update set rubric_version = excluded.rubric_version, content_hash = excluded.content_hash, document = excluded.document;\n`;
for (const d of publicDays) {
  seed += `insert into public.curriculum_days (curriculum_version, day, title, data) values ('${CURRICULUM_VERSION}', ${d.day}, ${sqlLiteral(d.title)}, ${sqlLiteral(d)})\non conflict (curriculum_version, day) do update set title = excluded.title, data = excluded.data;\n`;
}
for (const s of publicSteps) {
  seed += `insert into public.curriculum_steps (curriculum_version, step_id, day, position, phase, kind, minutes, data) values ('${CURRICULUM_VERSION}', '${s.id}', ${s.day}, ${s.order}, '${s.phase}', '${s.kind}', ${s.minutes}, ${sqlLiteral(s)})\non conflict (curriculum_version, step_id) do update set day = excluded.day, position = excluded.position, phase = excluded.phase, kind = excluded.kind, minutes = excluded.minutes, data = excluded.data;\n`;
}
seed += 'commit;\n';
let seed2 = `${seedHead}-- Part 2/2: server-only answer specifications (run after part 1).\nbegin;\n`;
for (const [id, spec] of Object.entries(privateSpecs)) {
  seed2 += `insert into public.answer_specs (curriculum_version, spec_id, rubric_version, spec) values ('${CURRICULUM_VERSION}', '${id}', '${RUBRIC_VERSION}', ${sqlLiteral(spec)})\non conflict (curriculum_version, spec_id) do update set rubric_version = excluded.rubric_version, spec = excluded.spec;\n`;
}
seed2 += 'commit;\n';

const outputs = [
  [join(ROOT, 'server/generated/public-curriculum.js'), publicJs],
  [join(ROOT, 'server/generated/private-specs.js'), privateJs],
  [join(ROOT, 'supabase/seed/01_curriculum.sql'), seed],
  [join(ROOT, 'supabase/seed/02_answer_specs.sql'), seed2],
];

if (CHECK_ONLY) {
  const stale = outputs.filter(([p, c]) => !existsSync(p) || readFileSync(p, 'utf8') !== c).map(([p]) => p);
  if (stale.length) {
    console.error('Generated files are out of date. Run: npm run build:content\n' + stale.join('\n'));
    process.exit(1);
  }
} else {
  mkdirSync(join(ROOT, 'supabase/seed'), { recursive: true });
  for (const [p, c] of outputs) writeFileSync(p, c);
}

const codeSteps = publicSteps.filter((s) => s.kind === 'code').length;
console.log(
  `Content OK: ${publicDays.length} days, ${publicSteps.length} steps (${codeSteps} coding), ${Object.keys(privateSpecs).length} private specs, version ${CURRICULUM_VERSION}, hash ${contentHash}${CHECK_ONLY ? ' (check only)' : ''}`,
);
