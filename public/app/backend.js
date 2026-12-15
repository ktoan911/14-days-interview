// Two interchangeable backends with the same interface:
//  - CloudBackend: the server API (Supabase or local dev Postgres behind it).
//  - LocalBackend: browser-only preview when no storage is configured. It is
//    labeled "local" everywhere and never described as synchronization.
import { uuid } from './dom.js';

export class ApiError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
    this.network = status === 0;
  }
}

async function api(method, path, body, { timeoutMs = 20000 } = {}) {
  let res;
  try {
    res = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), 'x-bootcamp-request': '1' },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    const timeout = e?.name === 'TimeoutError';
    throw new ApiError(0, timeout ? 'timeout' : 'offline', timeout ? 'Máy chủ phản hồi quá lâu.' : 'Mất kết nối mạng.', { retryable: true });
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok && !(res.status === 409 && data && !data.error)) {
    const err = data?.error || {};
    throw new ApiError(res.status, err.code || `http_${res.status}`, err.message || `Lỗi ${res.status}`, { ...err, data });
  }
  return data;
}

export function getStatus() {
  return api('GET', '/api/status');
}
export function getCurriculum() {
  return api('GET', '/api/curriculum');
}

export class CloudBackend {
  constructor(caps) {
    this.kind = 'cloud';
    this.caps = caps;
    this.aiAvailable = caps.ai.configured;
  }
  session() { return api('GET', '/api/auth/session'); }
  signIn(email, password) { return api('POST', '/api/auth/signin', { email, password }); }
  signUp(email, password) { return api('POST', '/api/auth/signup', { email, password }); }
  signOut() { return api('POST', '/api/auth/signout', {}); }
  overview() { return api('GET', '/api/me/overview'); }
  step(stepId) { return api('GET', `/api/steps/${stepId}`); }
  saveDraft(stepId, payload) { return api('PUT', `/api/steps/${stepId}/draft`, payload); }
  submit(stepId, payload) { return api('POST', `/api/steps/${stepId}/submit`, payload); }
  evaluate(attemptId) { return api('POST', `/api/attempts/${attemptId}/evaluate`, {}, { timeoutMs: 75000 }); }
  selfAssess(attemptId, assessment, note) { return api('POST', `/api/attempts/${attemptId}/self-assess`, { assessment, note }); }
  hint(stepId, variantId, level) { return api('POST', `/api/steps/${stepId}/hint`, { variant_id: variantId, level }); }
  solution(stepId, variantId) { return api('POST', `/api/steps/${stepId}/solution`, { variant_id: variantId }); }
  action(stepId, action) { return api('POST', `/api/steps/${stepId}/action`, { action }); }
  reviewOutcome(itemIds, outcome, day) { return api('POST', '/api/review/outcome', { item_ids: itemIds, outcome, day }); }
  heartbeat(payload) { return api('POST', '/api/sessions/heartbeat', payload); }
  endSession(sessionId, summary) { return api('POST', `/api/sessions/${sessionId}/end`, { summary }); }
  mock(day, action) { return api('POST', `/api/mock/${day}/${action}`, {}); }
  clarify(stepId, question) { return api('POST', '/api/mock/clarify', { step_id: stepId, question }, { timeoutMs: 60000 }); }
  checkAi() { return api('POST', '/api/status/check-ai', {}, { timeoutMs: 30000 }); }
  exportData() { return api('GET', '/api/export'); }
  importData(doc) { return api('POST', '/api/import', doc, { timeoutMs: 60000 }); }
}

// ---------------------------------------------------------------------------
const LOCAL_KEY = 'bc-local-v1';

export class LocalBackend {
  constructor(caps, curriculum) {
    this.kind = 'local';
    this.caps = caps;
    this.aiAvailable = false;
    this.c = curriculum;
    this.order = [...curriculum.steps].sort((a, b) => a.day - b.day || a.order - b.order).map((s) => s.id);
    this.byId = new Map(curriculum.steps.map((s) => [s.id, s]));
    this.load();
  }
  load() {
    let d = null;
    try {
      d = JSON.parse(localStorage.getItem(LOCAL_KEY) || 'null');
    } catch {
      d = null;
    }
    if (!d || d.curriculum_version !== this.c.curriculum_version) {
      const first = this.c.initial_state.question_id;
      d = {
        curriculum_version: this.c.curriculum_version,
        progress: { current_step_id: first, revision: 1, status: 'active', started_at: new Date().toISOString() },
        step_states: { [first]: { status: this.initialStatus(first), variant_id: null, updated_at: new Date().toISOString() } },
        drafts: {}, attempts: [], hints: [], solution_views: [], review_items: [], sessions: [], mock_sessions: [],
      };
    }
    // Data saved by the older question curriculum with the same id: migrate once,
    // like supabase/migrations/20261215000000_reading_only.sql does.
    if (this.c.reading_only && !d.reading_only_v1) {
      const changed = new Set(['d07-concept', 'd07-ai', 'd10-se', 'd11-concept', 'd11-se', 'd12-concept']);
      const hadOldSteps = Object.keys(d.step_states).some((id) => !this.byId.has(id)) || !this.byId.has(d.progress.current_step_id);
      if (hadOldSteps) {
        for (const id of Object.keys(d.step_states)) {
          const st = d.step_states[id];
          if (!this.byId.has(id) || (changed.has(id) && st.status === 'completed')) delete d.step_states[id];
          else if (st.status !== 'completed') st.status = 'lesson';
        }
        d.attempts = (d.attempts || []).filter((x) => this.byId.has(x.step_id));
        Object.assign(d, { drafts: {}, hints: [], solution_views: [], review_items: [], mock_sessions: [] });
        const next = this.order.find((id) => d.step_states[id]?.status !== 'completed');
        d.progress.current_step_id = next || this.order[this.order.length - 1];
        d.progress.status = next ? 'active' : 'finished';
        d.progress.revision += 1;
        d.step_states[d.progress.current_step_id] ||= { status: this.initialStatus(d.progress.current_step_id), variant_id: null, updated_at: new Date().toISOString() };
      }
      d.reading_only_v1 = true;
    }
    this.d = d;
  }
  save() {
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(this.d));
    } catch (e) {
      throw new ApiError(507, 'local_storage_full', 'Bộ nhớ trình duyệt đầy hoặc bị chặn; không lưu được.');
    }
  }
  now() { return new Date().toISOString(); }
  initialStatus(id) { return this.byId.get(id)?.lesson_first ? 'lesson' : 'awaiting_answer'; }
  state(id) { return (this.d.step_states[id] ||= { status: this.initialStatus(id), variant_id: null, updated_at: this.now() }); }
  async session() { return { user: { id: 'local', email: 'Chỉ trên trình duyệt này' } }; }
  async overview() {
    const sum = {};
    for (const a of this.d.attempts) {
      const s = (sum[a.step_id] ||= { step_id: a.step_id, attempts: 0, max_hints: 0, solution_viewed: false });
      s.attempts += 1;
      s.max_hints = Math.max(s.max_hints, a.hints_used);
      s.solution_viewed ||= a.solution_viewed;
      s.latest_review_status = a.review_status;
      s.latest_outcome = a.self_assessment ? `self:${a.self_assessment}` : null;
      s.latest_mode = a.mode;
      s.latest_scores = null;
    }
    return {
      user_id: 'local',
      email: 'Chỉ trên trình duyệt này',
      progress: this.d.progress,
      step_states: Object.entries(this.d.step_states).map(([step_id, s]) => ({ step_id, ...s })),
      attempt_summary: Object.values(sum),
      review_items: this.d.review_items.filter((r) => r.status === 'due' || r.status === 'failed'),
      mock_sessions: this.d.mock_sessions,
      sessions: this.d.sessions.slice(-30).reverse(),
    };
  }
  async step(stepId) {
    const attempts = this.d.attempts.filter((a) => a.step_id === stepId).slice().reverse();
    return {
      state: { step_id: stepId, ...this.state(stepId) },
      draft: this.d.drafts[stepId] || null,
      attempts: attempts.map((a) => ({ ...a, feedback: null })),
      hints: this.d.hints.filter((x) => x.step_id === stepId),
      solutions: this.d.solution_views.filter((x) => x.step_id === stepId),
    };
  }
  async saveDraft(stepId, p) {
    const cur = this.d.drafts[stepId];
    if (cur && cur.revision !== (p.base_revision || 0) && !p.force) return { status: 'conflict', server: cur };
    const draft = { step_id: stepId, variant_id: p.variant_id, answer_text: p.answer_text || '', code: p.code || '', revision: (cur?.revision || 0) + 1, updated_at: this.now() };
    this.d.drafts[stepId] = draft;
    const st = this.state(stepId);
    if (['lesson', 'awaiting_answer', 'retry', 'draft_saved'].includes(st.status)) st.status = 'draft_saved';
    st.variant_id = p.variant_id || st.variant_id;
    this.save();
    return { status: 'saved', draft };
  }
  async submit(stepId, p) {
    const dup = this.d.attempts.find((a) => a.submission_id === p.submission_id);
    if (dup) return { duplicate: true, attempt: dup, ai_available: false };
    if (!(p.answer_text || '').trim() && !(p.code || '').trim()) throw new ApiError(400, 'empty_answer', 'Câu trả lời đang trống.');
    const step = this.byId.get(stepId);
    const variantId = p.variant_id || stepId;
    const kind = step.variants ? step.variants.find((v) => v.variant_id === variantId)?.kind || step.kind : step.kind;
    const mock = this.d.mock_sessions.find((m) => m.day === step.day);
    const mode = step.phase === 'mock' ? (mock?.mode === 'assisted' ? 'assisted' : mock?.status === 'ended' ? 'no_ai' : 'mock_strict') : 'no_ai';
    const hints = this.d.hints.filter((x) => x.step_id === stepId && x.variant_id === variantId).length;
    const attempt = {
      id: uuid(), submission_id: p.submission_id, step_id: stepId, variant_id: variantId,
      attempt_number: this.d.attempts.filter((a) => a.step_id === stepId).length + 1,
      answer_text: p.answer_text || '', code: p.code || '', mode, hints_used: hints,
      solution_viewed: this.d.solution_views.some((x) => x.step_id === stepId && x.variant_id === variantId),
      review_status: kind === 'reflection' ? 'recorded' : mode === 'mock_strict' ? 'queued_mock' : 'pending_review',
      self_assessment: null, self_note: '', created_at: this.now(), imported: false,
    };
    this.d.attempts.push(attempt);
    this.state(stepId).status = 'submitted';
    this.save();
    return { duplicate: false, attempt, ai_available: false };
  }
  async evaluate() { throw new ApiError(503, 'ai_not_configured', 'Chế độ cục bộ không có AI chấm bài.'); }
  async selfAssess(attemptId, assessment, note) {
    const a = this.d.attempts.find((x) => x.id === attemptId);
    if (!a) throw new ApiError(404, 'not_found', 'Không tìm thấy.');
    a.self_assessment = assessment;
    a.self_note = note || '';
    const step = this.byId.get(a.step_id);
    if (assessment !== 'independent' && step.phase !== 'mock' && step.kind !== 'reflection') {
      for (const interval of [1, 3, 7]) {
        this.d.review_items.push({ id: uuid(), topic_id: a.variant_id || a.step_id, source_attempt_id: a.id, reason: 'self_reported', evidence: 'Tự đánh giá: chưa làm được độc lập.', origin_day: step.day, due_day: Math.min(28, step.day + interval), interval_days: interval, status: 'due', created_at: this.now() });
      }
    }
    this.save();
    return { attempt: a };
  }
  async hint(stepId, variantId, level) {
    const have = this.d.hints.filter((x) => x.step_id === stepId && x.variant_id === variantId).length;
    if (level > have + 1) throw new ApiError(409, 'hint_out_of_order', 'Gợi ý được mở lần lượt từng cấp.');
    const r = await api('POST', '/api/local/hint', { step_id: stepId, variant_id: variantId, level });
    if (level === have + 1) this.d.hints.push({ step_id: stepId, variant_id: variantId, level, text: r.text, created_at: this.now() });
    this.save();
    return r;
  }
  async solution(stepId, variantId) {
    const attempted = this.d.attempts.some((a) => a.step_id === stepId && (a.variant_id || stepId) === variantId);
    if (!attempted) throw new ApiError(409, 'attempt_required', 'Cần nộp ít nhất một lần thử trước.');
    const r = await api('POST', '/api/local/solution', { step_id: stepId, variant_id: variantId, attempted: true });
    if (!this.d.solution_views.some((x) => x.step_id === stepId && x.variant_id === variantId)) {
      this.d.solution_views.push({ step_id: stepId, variant_id: variantId, ...r.solution, created_at: this.now() });
    }
    this.save();
    return r;
  }
  nextAfter(stepId) {
    const done = (id) => ['completed', 'skipped'].includes(this.d.step_states[id]?.status);
    const i = this.order.indexOf(stepId);
    return this.order.slice(i + 1).find((id) => !done(id)) || this.order.find((id) => !done(id)) || null;
  }
  async action(stepId, action) {
    const st = this.state(stepId);
    const lessonOnly = Boolean(this.byId.get(stepId)?.lesson_only);
    if (action === 'lesson_done' && !lessonOnly) {
      if (st.status === 'lesson') st.status = 'awaiting_answer';
      this.save();
      return { progress: this.d.progress };
    }
    const latest = this.d.attempts.filter((a) => a.step_id === stepId).pop();
    if (action === 'lesson_done') {
      // Reading step: done once read; the cursor moves like for 'continue'.
      st.status = 'completed';
    } else if (action === 'continue' && !['completed', 'skipped'].includes(st.status)) {
      if (!latest) throw new ApiError(409, 'attempt_required', 'Cần nộp ít nhất một lần thử trước.');
      st.status = 'completed';
    } else if (action === 'skip' && !['completed', 'skipped'].includes(st.status)) {
      st.status = 'skipped';
    } else if (action === 'retry' || action === 'reopen') {
      if (action === 'retry' || ['completed', 'skipped'].includes(st.status)) st.status = lessonOnly ? 'lesson' : 'retry';
      this.d.progress.current_step_id = stepId;
      this.d.progress.revision += 1;
      this.save();
      return { progress: this.d.progress };
    }
    if (this.d.progress.current_step_id === stepId) {
      const next = this.nextAfter(stepId);
      this.d.progress.current_step_id = next || stepId;
      this.d.progress.status = next ? 'active' : 'finished';
      this.d.progress.revision += 1;
      if (next) this.state(next);
    }
    st.updated_at = this.now();
    this.save();
    return { progress: this.d.progress, completed: st.status === 'completed' };
  }
  async reviewOutcome(ids, outcome, day) {
    for (const r of this.d.review_items) {
      if (!ids.includes(r.id)) continue;
      r.status = outcome === 'done' ? 'done' : 'failed';
      if (outcome !== 'done') r.due_day = Math.min(28, day + 1);
    }
    this.save();
    return { ok: true };
  }
  async heartbeat(p) {
    let s = this.d.sessions.find((x) => x.id === p.session_id);
    if (!s) {
      s = { id: p.session_id, day: p.day, active_ms: 0, phase_ms: {}, owner_tab: p.tab_id, last_heartbeat_at: Date.now(), started_at: this.now(), ended_at: null };
      this.d.sessions.push(s);
    }
    const allowed = Date.now() - (s.last_heartbeat_at || Date.now()) + 2000;
    const delta = s.owner_tab === p.tab_id ? Math.max(0, Math.min(p.delta_ms, allowed, 120000)) : 0;
    s.active_ms += delta;
    if (p.phase && delta) s.phase_ms[p.phase] = (s.phase_ms[p.phase] || 0) + delta;
    s.owner_tab = p.tab_id;
    s.last_heartbeat_at = Date.now();
    this.save();
    return { accepted: true, owner: true, credited_ms: delta, session: s };
  }
  async endSession(id, summary) {
    const s = this.d.sessions.find((x) => x.id === id);
    if (s) {
      s.ended_at ||= this.now();
      s.summary = summary;
    }
    this.save();
    return s;
  }
  async mock(day, action) {
    let m = this.d.mock_sessions.find((x) => x.day === day);
    if (action === 'start' && !m) {
      m = { day, mode: 'strict', status: 'active', started_at: this.now() };
      this.d.mock_sessions.push(m);
    } else if (m && action === 'switch_assisted') {
      m.mode = 'assisted';
      m.switched_at ||= this.now();
    } else if (m && action === 'end') {
      m.status = 'ended';
      m.ended_at ||= this.now();
    }
    if (!m) throw new ApiError(409, 'mock_not_started', 'Buổi mock chưa bắt đầu.');
    this.save();
    return { mock: m, ai_available: false };
  }
  async clarify() { throw new ApiError(503, 'ai_not_configured', 'Chế độ cục bộ không có AI để trả lời câu hỏi làm rõ.'); }
  async checkAi() { throw new ApiError(503, 'ai_not_configured', 'Chưa cấu hình AI.'); }
  async exportData() {
    const d = this.d;
    return {
      schema_version: 1, app: 'ai-se-interview-bootcamp', curriculum_version: this.c.curriculum_version,
      rubric_version: this.c.rubric_version, exported_at: this.now(), source: 'local-browser',
      data: {
        progress: d.progress,
        step_states: Object.entries(d.step_states).map(([step_id, s]) => ({ step_id, status: s.status, variant_id: s.variant_id })),
        drafts: Object.values(d.drafts),
        attempts: d.attempts,
        feedback: [],
        hint_events: d.hints.map(({ text, ...x }) => x),
        solution_views: d.solution_views.map(({ step_id, variant_id, created_at }) => ({ step_id, variant_id, created_at })),
        review_items: d.review_items,
        study_sessions: d.sessions,
        mock_sessions: d.mock_sessions,
      },
    };
  }
  async importData(doc) {
    if (!doc || doc.schema_version !== 1 || doc.app !== 'ai-se-interview-bootcamp' || doc.curriculum_version !== this.c.curriculum_version || !doc.data) {
      throw new ApiError(400, 'bad_backup', 'File sao lưu không hợp lệ hoặc khác phiên bản nội dung.');
    }
    const data = doc.data;
    let n = 0;
    for (const a of data.attempts || []) {
      if (!this.byId.has(a.step_id) || typeof a.submission_id !== 'string') continue;
      if (this.d.attempts.some((x) => x.submission_id === a.submission_id)) continue;
      this.d.attempts.push({ ...a, id: a.id || uuid(), imported: true, review_status: a.review_status === 'recorded' ? 'recorded' : 'pending_review' });
      n += 1;
    }
    for (const dr of data.drafts || []) if (this.byId.has(dr.step_id) && !this.d.drafts[dr.step_id]) this.d.drafts[dr.step_id] = { ...dr, revision: 1 };
    for (const s of data.step_states || []) {
      if (!this.byId.has(s.step_id)) continue;
      const cur = this.state(s.step_id);
      if (this.byId.get(s.step_id).lesson_only) {
        if (s.status === 'completed') cur.status = 'completed';
      } else if (!['completed', 'skipped'].includes(cur.status)) cur.status = ['evaluating', 'feedback_ready'].includes(s.status) ? 'submitted' : s.status;
    }
    if (data.progress?.current_step_id && this.byId.has(data.progress.current_step_id)) this.d.progress.current_step_id = data.progress.current_step_id;
    this.save();
    return { imported: { attempts: n } };
  }
}
