// Validation for progress export/import files (schema_version 1).
// The same format is produced by the cloud export and by the local-only preview,
// so a learner can move from local preview to a synced account.
import { AppError, isUuid } from '../http.js';
import { getStep, CURRICULUM_VERSION } from '../content.js';

export const BACKUP_APP = 'ai-se-interview-bootcamp';
const MODES = ['practice', 'mock_strict', 'assisted', 'no_ai'];
const STATUSES = ['lesson', 'awaiting_answer', 'draft_saved', 'submitted', 'evaluating', 'feedback_ready', 'retry', 'completed', 'skipped'];
const SELF = ['attempted', 'assisted', 'independent', null, undefined];

function fail(msg) {
  return new AppError(400, 'bad_backup', `File sao lưu không hợp lệ: ${msg}`);
}
function s(v, max, field) {
  if (v === undefined || v === null) return '';
  if (typeof v !== 'string') throw fail(`${field} phải là chuỗi`);
  if (v.length > max) throw fail(`${field} quá dài`);
  return v;
}
function stepId(v, field) {
  try {
    return getStep(v).id;
  } catch {
    throw fail(`${field} không thuộc nội dung hiện tại (${String(v).slice(0, 40)})`);
  }
}

// Backups made before the reading-only update (same curriculum id) still mention
// removed question steps: those records are skipped instead of rejecting the file.
function knownStep(v) {
  try {
    return getStep(v);
  } catch {
    return null;
  }
}

export function validateBackup(doc) {
  if (!doc || typeof doc !== 'object') throw fail('không phải JSON object');
  if (doc.schema_version !== 1) throw fail('schema_version phải là 1');
  if (doc.app !== BACKUP_APP) throw fail('không phải file của ứng dụng này');
  const data = doc.data;
  if (!data || typeof data !== 'object') throw fail('thiếu data');
  if (doc.curriculum_version !== CURRICULUM_VERSION) throw fail(`phiên bản nội dung khác (${doc.curriculum_version})`);
  const attempts = Array.isArray(data.attempts) ? data.attempts : [];
  const drafts = Array.isArray(data.drafts) ? data.drafts : [];
  const states = Array.isArray(data.step_states) ? data.step_states : [];
  if (attempts.length > 3000 || drafts.length > 500 || states.length > 500) throw fail('quá nhiều bản ghi');
  const feedbackByAttempt = new Map((Array.isArray(data.feedback) ? data.feedback : []).map((f) => [f.attempt_id, f]));

  const out = { attempts: [], drafts: [], step_states: [] };
  for (const [i, a] of attempts.entries()) {
    if (!knownStep(a.step_id)) continue;
    if (!isUuid(a.submission_id)) throw fail(`attempts[${i}].submission_id`);
    if (!MODES.includes(a.mode)) throw fail(`attempts[${i}].mode`);
    if (!SELF.includes(a.self_assessment)) throw fail(`attempts[${i}].self_assessment`);
    const hints = Number.isInteger(a.hints_used) ? a.hints_used : 0;
    if (hints < 0 || hints > 3) throw fail(`attempts[${i}].hints_used`);
    if (a.created_at && Number.isNaN(Date.parse(a.created_at))) throw fail(`attempts[${i}].created_at`);
    const fb = feedbackByAttempt.get(a.id) || a.feedback || null;
    let feedback = null;
    if (fb && typeof fb === 'object') {
      if (!['correct', 'partially_correct', 'incorrect', 'not_assessed'].includes(fb.verdict)) throw fail(`feedback của attempts[${i}]`);
      feedback = {
        rubric_version: s(fb.rubric_version, 100, 'rubric_version'),
        verdict: fb.verdict,
        outcome: ['attempted', 'assisted', 'independent', 'not_assessed'].includes(fb.outcome) ? fb.outcome : 'not_assessed',
        scores: fb.scores && typeof fb.scores === 'object' ? fb.scores : {},
        body: fb.body && typeof fb.body === 'object' ? fb.body : {},
        provider: s(fb.provider, 50, 'provider') || 'unknown',
        model: s(fb.model, 100, 'model') || 'unknown',
        created_at: fb.created_at || null,
      };
      if (JSON.stringify(feedback).length > 20000) throw fail(`feedback của attempts[${i}] quá lớn`);
    }
    out.attempts.push({
      step_id: stepId(a.step_id, `attempts[${i}].step_id`),
      variant_id: a.variant_id ? s(a.variant_id, 80, 'variant_id') : null,
      submission_id: a.submission_id,
      answer_text: s(a.answer_text, 20000, 'answer_text'),
      code: s(a.code, 20000, 'code'),
      mode: a.mode,
      hints_used: hints,
      solution_viewed: Boolean(a.solution_viewed),
      review_status: feedback ? 'feedback_ready' : a.review_status === 'recorded' ? 'recorded' : 'pending_review',
      self_assessment: a.self_assessment || null,
      self_note: s(a.self_note, 4000, 'self_note'),
      created_at: a.created_at || null,
      feedback,
    });
  }
  for (const [i, d] of drafts.entries()) {
    if (!knownStep(d.step_id) || knownStep(d.step_id).lesson_only) continue; // lessons have no drafts
    out.drafts.push({
      step_id: stepId(d.step_id, `drafts[${i}].step_id`),
      variant_id: d.variant_id ? s(d.variant_id, 80, 'variant_id') : null,
      answer_text: s(d.answer_text, 20000, 'answer_text'),
      code: s(d.code, 20000, 'code'),
    });
  }
  for (const [i, st] of states.entries()) {
    if (!STATUSES.includes(st.status)) throw fail(`step_states[${i}].status`);
    const step = knownStep(st.step_id);
    if (!step) continue;
    // Transient grading states are restored as "submitted" so nothing looks graded;
    // a reading lesson is either read or not.
    const status = step.lesson_only
      ? (st.status === 'completed' ? 'completed' : 'lesson')
      : ['evaluating', 'feedback_ready'].includes(st.status) ? 'submitted' : st.status;
    out.step_states.push({ step_id: stepId(st.step_id, `step_states[${i}].step_id`), status, variant_id: st.variant_id ? s(st.variant_id, 80, 'variant_id') : null });
  }
  const cur = data.progress?.current_step_id;
  if (cur && knownStep(cur)) out.current_step_id = stepId(cur, 'progress.current_step_id');
  return out;
}
