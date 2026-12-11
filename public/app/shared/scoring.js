// Shared by the browser and the server. Pure functions, no DOM, no I/O.
// Rules: a section score exists only when every criterion of that section was
// assessed; the daily total exists only when every section the day has exists.
// Days without an SE block have three sections and are scored out of 85.
// Mock totals use the mock rubric; a criterion assessed in several mock steps
// is the average of its assessed fractions.

export function sectionScore(rubric, scores) {
  if (!rubric || !scores) return null;
  let total = 0;
  for (const c of rubric.criteria) {
    const v = scores[c.id];
    if (typeof v !== 'number') return null;
    total += v;
  }
  return { score: total, max: rubric.max };
}

// latestByStep: { [stepId]: { scores, verdict } } from the newest graded attempt of each step.
export function dailySummary(curriculum, day, latestByStep) {
  const steps = curriculum.steps.filter((s) => s.day === day);
  const dayInfo = curriculum.days.find((d) => d.day === day);
  if (dayInfo?.mock) return mockSummary(curriculum, day, latestByStep);
  const sections = {};
  let max = 0;
  for (const sectionId of Object.keys(curriculum.assessment.daily_weights)) {
    const step = steps.find((s) => s.counts_toward_day && s.rubric === sectionId);
    if (!step) continue; // this day has no block for the section
    const latest = latestByStep[step.id];
    // A variant may carry its own rubric (e.g. a code variant); scores are keyed by criteria ids.
    const rubric = curriculum.rubrics[sectionId];
    max += rubric.max;
    sections[sectionId] = latest?.scores ? sectionScore(rubric, latest.scores) : null;
  }
  const all = Object.values(sections).every((s) => s !== null);
  return {
    kind: 'daily',
    sections,
    total: all ? Object.values(sections).reduce((a, s) => a + s.score, 0) : null,
    max,
  };
}

export function mockSummary(curriculum, day, latestByStep) {
  const dayInfo = curriculum.days.find((d) => d.day === day);
  const rubric = curriculum.rubrics[dayInfo.mock.rubric];
  const steps = curriculum.steps.filter((s) => s.day === day && s.phase === 'mock');
  const fractions = {};
  for (const s of steps) {
    const latest = latestByStep[s.id];
    if (!latest?.scores) continue;
    for (const cid of s.mock_criteria || []) {
      const c = rubric.criteria.find((x) => x.id === cid);
      const v = latest.scores[cid];
      if (c && typeof v === 'number') (fractions[cid] ||= []).push(v / c.max);
    }
  }
  const criteria = {};
  for (const c of rubric.criteria) {
    const f = fractions[c.id];
    criteria[c.id] = f?.length ? Math.round((f.reduce((a, b) => a + b, 0) / f.length) * c.max) : null;
  }
  const all = Object.values(criteria).every((v) => v !== null);
  return {
    kind: 'mock',
    rubric: rubric.id,
    criteria,
    total: all ? Object.values(criteria).reduce((a, b) => a + b, 0) : null,
    max: rubric.max,
  };
}

// Outcome = what the evidence supports, kept separate from completion.
export function outcomeFor({ verdict, hintsUsed, solutionViewed, mode }) {
  if (verdict === 'not_assessed') return 'not_assessed';
  if (verdict === 'correct') {
    if (hintsUsed > 0 || solutionViewed || mode === 'assisted') return 'assisted';
    return 'independent';
  }
  return 'attempted';
}

// Learning-day based review scheduling from observed evidence only.
export const REVIEW_INTERVALS = [1, 3, 7];

export function reviewItemsFor({ step, topicId, verdict, hintsUsed, solutionViewed, correction }) {
  if (!step || step.phase === 'mock' || step.kind === 'reflection') return [];
  let reason = null;
  let evidence = '';
  if (verdict === 'incorrect' || verdict === 'partially_correct') {
    reason = 'error';
    evidence = correction ? `Lỗi: ${correction}` : 'Câu trả lời chưa đúng hoàn toàn.';
  } else if (solutionViewed) {
    reason = 'solution_viewed';
    evidence = 'Đã xem lời giải trước khi làm được.';
  } else if (hintsUsed > 0) {
    reason = 'hint_used';
    evidence = `Đã dùng ${hintsUsed} cấp gợi ý.`;
  }
  if (!reason) return [];
  return REVIEW_INTERVALS.map((interval) => ({
    topic_id: topicId,
    reason,
    evidence: evidence.slice(0, 600),
    origin_day: step.day,
    due_day: Math.min(28, step.day + interval),
    interval_days: interval,
  }));
}

// Pick at most two due items for a learning day: failed first, then errors,
// then solution views, then hints; oldest first. Others are postponed.
const REASON_RANK = { error: 0, solution_viewed: 1, hint_used: 2, self_reported: 3, skipped: 4 };
export function pickDueReviews(items, day, limit = 2) {
  const due = items.filter((i) => (i.status === 'due' || i.status === 'failed') && i.due_day <= day);
  // One item per topic: the most urgent interval.
  const byTopic = new Map();
  for (const it of due) {
    const prev = byTopic.get(it.topic_id);
    if (!prev || it.due_day < prev.due_day) byTopic.set(it.topic_id, it);
  }
  return [...byTopic.values()]
    .sort((a, b) =>
      (a.status === 'failed' ? 0 : 1) - (b.status === 'failed' ? 0 : 1) ||
      (REASON_RANK[a.reason] ?? 9) - (REASON_RANK[b.reason] ?? 9) ||
      a.due_day - b.due_day)
    .slice(0, limit);
}
