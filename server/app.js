// The whole API as one Web-standard fetch handler: used by the Vercel Function
// (api/index.js) and by the local dev server (scripts/dev-server.mjs).
import { loadConfig, describeCapabilities } from './config.js';
import {
  AppError, json, errorResponse, readJson, assertSameOriginMutation, isUuid, str, oneOf,
} from './http.js';
import { resolveSession, requireUser, sessionCookies, clearCookies } from './auth/session.js';
import { curriculum, CURRICULUM_VERSION, getStep, resolveVariant, dayInfo, createSpecSource } from './content.js';
import { createAnthropicClient } from './ai/anthropic.js';
import { FEEDBACK_TOOL, CLARIFY_TOOL, buildGradingRequest, validateFeedback, buildClarifyRequest, validateClarify } from './ai/tutor.js';
import { validateBackup, BACKUP_APP } from './services/backup.js';
import { outcomeFor, reviewItemsFor } from '../public/app/shared/scoring.js';

const V = CURRICULUM_VERSION;
const dbOutdated = () => new AppError(409, 'db_outdated',
  'Cơ sở dữ liệu chưa được cập nhật cho lộ trình mới (chỉ đọc lý thuyết). Hãy chạy trên Supabase SQL Editor: supabase/seed/01_curriculum.sql rồi supabase/migrations/20261215000000_reading_only.sql.');
// Reading-only lessons have no question: drafts, submissions, hints, solutions and grading do not apply.
const questionStep = (step) => {
  if (step.lesson_only) throw new AppError(409, 'reading_only', 'Bài này chỉ để đọc, không có câu hỏi để trả lời.');
  return step;
};
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

export async function createApp(overrides = {}) {
  const cfg = overrides.config || loadConfig();
  let store = null;
  let auth = null;
  if (cfg.storage === 'supabase') {
    const { createSupabaseStore } = await import('./store/supabase.js');
    const { createSupabaseAuth } = await import('./auth/supabase.js');
    store = createSupabaseStore(cfg);
    auth = createSupabaseAuth(cfg);
  } else if (cfg.storage === 'dev_postgres') {
    const { createPsqlStore } = await import('./store/psql.js');
    const { createDevAuth } = await import('./auth/dev.js');
    store = createPsqlStore(cfg.dev.databaseUrl);
    auth = createDevAuth(cfg, store);
  }
  const ai = cfg.ai.mode === 'anthropic' ? overrides.aiClient || createAnthropicClient(cfg.ai) : null;
  const getSpec = createSpecSource(store);
  const secureCookies = cfg.production || overrides.secureCookies === true;

  // -------------------------------------------------------------------------
  const routes = [];
  const route = (method, pattern, handler, opts = {}) => routes.push({ method, pattern, handler, opts });

  function needStorage() {
    if (!store) throw new AppError(503, 'storage_not_configured', 'Chưa cấu hình lưu trữ (Supabase). Ứng dụng đang ở chế độ xem trước cục bộ.');
  }
  function needAi() {
    if (!ai) throw new AppError(503, 'ai_not_configured', 'Chưa cấu hình AI. Bài được lưu ở trạng thái chờ chấm; bạn có thể tự đánh giá và tiếp tục.');
  }
  async function aiQuota(ctx, kind) {
    const q = await store.serviceRpc('service_ai_quota', { p_user_id: ctx.userId, p_kind: kind, p_limit_per_hour: cfg.ai.maxCallsPerHour });
    if (!q?.allowed) {
      throw new AppError(429, 'ai_quota', `Đã đạt giới hạn ${cfg.ai.maxCallsPerHour} lượt gọi AI mỗi giờ. Bài đã lưu; hãy chấm lại sau.`, { retryable: true });
    }
  }
  async function mockState(ctx, day) {
    const ov = await store.userRpc(ctx, 'bootcamp_overview', { p_version: V });
    return (ov.mock_sessions || []).find((m) => m.day === day) || null;
  }
  function inStrictMock(mock) {
    return mock && mock.status === 'active' && mock.mode === 'strict';
  }

  // ---- Public ---------------------------------------------------------------
  route('GET', /^\/api\/status$/, async () =>
    json({ capabilities: describeCapabilities(cfg), curriculum_version: V, rubric_version: curriculum.rubric_version }),
  );

  route('GET', /^\/api\/curriculum$/, async () =>
    json(curriculum, 200, { 'cache-control': 'public, max-age=300' }),
  );

  // ---- Auth -----------------------------------------------------------------
  route('POST', /^\/api\/auth\/(signup|signin)$/, async (req, m) => {
    needStorage();
    const body = await readJson(req, 4096);
    const email = str(body.email, { max: 254, allowEmpty: false, field: 'email' }).trim().toLowerCase();
    const password = str(body.password, { max: 200, allowEmpty: false, field: 'password' });
    if (!EMAIL_RE.test(email)) throw new AppError(400, 'bad_email', 'Email không hợp lệ.');
    let session;
    if (m[1] === 'signup') {
      const r = await auth.signUp(email, password);
      if (r.confirmationRequired) return json({ confirmation_required: true });
      session = r.session;
    } else {
      session = await auth.signIn(email, password);
    }
    const res = json({ user: session.user });
    for (const c of sessionCookies(session, secureCookies)) res.headers.append('set-cookie', c);
    return res;
  });

  route('POST', /^\/api\/auth\/signout$/, async (req) => {
    if (auth) {
      const sess = await resolveSession(req, auth, secureCookies).catch(() => null);
      if (sess?.accessToken) await auth.signOut(sess.accessToken);
    }
    const res = json({ ok: true });
    for (const c of clearCookies(secureCookies)) res.headers.append('set-cookie', c);
    return res;
  });

  route('GET', /^\/api\/auth\/session$/, async (req, m, ctx) => json({ user: ctx.user ? { id: ctx.user.id, email: ctx.user.email } : null, expired: Boolean(ctx.expired) }), { session: 'optional' });

  // ---- Learning state -------------------------------------------------------
  route('GET', /^\/api\/me\/overview$/, async (req, m, ctx) => {
    const ov = await store.userRpc(ctx, 'bootcamp_overview', { p_version: V });
    // New code against a database that still has the old seed/migrations: say so
    // instead of sending the learner to a step this curriculum does not have.
    if (ov?.progress?.current_step_id && !curriculum.steps.some((s) => s.id === ov.progress.current_step_id)) throw dbOutdated();
    return json({ ...ov, email: ctx.user.email });
  }, { session: 'required' });

  route('GET', /^\/api\/steps\/([a-z0-9-]+)$/, async (req, m, ctx) => {
    const step = getStep(m[1]);
    const detail = await store.userRpc(ctx, 'bootcamp_step', { p_version: V, p_step_id: step.id });
    // Attach the texts of hints the learner has already revealed, and the
    // solution only if it was explicitly requested after an attempt.
    const revealed = [];
    for (const h of detail.hints || []) {
      const spec = await getSpec(h.variant_id);
      revealed.push({ variant_id: h.variant_id, level: h.level, text: spec.hints[h.level - 1] });
    }
    const solutions = [];
    for (const sv of detail.solution_views || []) {
      const spec = await getSpec(sv.variant_id);
      solutions.push({ variant_id: sv.variant_id, ...spec.solution });
    }
    return json({ ...detail, hints: revealed, solutions });
  }, { session: 'required' });

  route('PUT', /^\/api\/steps\/([a-z0-9-]+)\/draft$/, async (req, m, ctx) => {
    const step = getStep(m[1]);
    questionStep(step);
    const body = await readJson(req);
    const { specId } = resolveVariant(step, body.variant_id || null);
    const r = await store.userRpc(ctx, 'bootcamp_save_draft', {
      p_version: V, p_step_id: step.id, p_variant_id: specId,
      p_answer_text: str(body.answer_text, { field: 'answer_text' }), p_code: str(body.code, { field: 'code' }),
      p_base_revision: Number.isInteger(body.base_revision) ? body.base_revision : 0,
      p_client_id: str(body.client_id, { max: 80, field: 'client_id' }), p_force: body.force === true,
    });
    return json(r, r.status === 'conflict' ? 409 : 200);
  }, { session: 'required' });

  route('POST', /^\/api\/steps\/([a-z0-9-]+)\/submit$/, async (req, m, ctx) => {
    const step = getStep(m[1]);
    questionStep(step);
    const body = await readJson(req);
    if (!isUuid(body.submission_id)) throw new AppError(400, 'bad_submission_id', 'Thiếu mã nộp bài (submission_id).');
    const { specId, kind } = resolveVariant(step, body.variant_id || null);
    let mode;
    if (step.phase === 'mock') {
      const mock = await store.userRpc(ctx, 'bootcamp_mock', { p_version: V, p_day: step.day, p_action: 'start' });
      mode = mock.mode === 'assisted' ? 'assisted' : mock.status === 'ended' ? (ai ? 'practice' : 'no_ai') : 'mock_strict';
    } else {
      mode = ai && body.mode !== 'no_ai' ? 'practice' : 'no_ai';
    }
    const r = await store.userRpc(ctx, 'bootcamp_submit', {
      p_version: V, p_submission_id: body.submission_id, p_step_id: step.id, p_variant_id: specId,
      p_answer_text: str(body.answer_text, { field: 'answer_text' }), p_code: str(body.code, { field: 'code' }),
      p_mode: mode, p_kind: kind,
    });
    return json({ ...r, ai_available: Boolean(ai) });
  }, { session: 'required' });

  route('POST', /^\/api\/attempts\/([0-9a-f-]{36})\/evaluate$/, async (req, m, ctx) => {
    needAi();
    if (!isUuid(m[1])) throw new AppError(400, 'bad_attempt', 'Mã lần nộp không hợp lệ.');
    const claim = await store.userRpc(ctx, 'bootcamp_claim_evaluation', { p_attempt_id: m[1], p_stale_seconds: 90 });
    if (!claim.claimed) return json({ status: claim.reason, attempt: claim.attempt }, claim.reason === 'already_graded' ? 200 : 409);
    const attempt = claim.attempt;
    try {
      await aiQuota(ctx, 'grade');
      const step = questionStep(getStep(attempt.step_id));
      const { variant, specId, rubricId } = resolveVariant(step, attempt.variant_id);
      const spec = await getSpec(specId);
      const rubric = curriculum.rubrics[rubricId];
      const mock = step.phase === 'mock';
      const reqBody = buildGradingRequest({ step, variant, spec, rubric, attempt, mock });
      const result = await ai.callTool({ system: reqBody.system, user: reqBody.user, tool: FEEDBACK_TOOL });
      const fb = validateFeedback(result.input, reqBody.assessed);
      const outcome = outcomeFor({ verdict: fb.verdict, hintsUsed: attempt.hints_used, solutionViewed: attempt.solution_viewed, mode: attempt.mode });
      const review = reviewItemsFor({
        step, topicId: specId, verdict: fb.verdict, hintsUsed: attempt.hints_used, solutionViewed: attempt.solution_viewed, correction: fb.body.correction_vi,
      });
      const saved = await store.serviceRpc('service_record_feedback', {
        p_user_id: ctx.userId, p_attempt_id: attempt.id,
        p_feedback: {
          rubric_version: curriculum.rubric_version, verdict: fb.verdict, outcome,
          scores: fb.scores, body: { ...fb.body, rubric_id: rubric.id, help: { hints_used: attempt.hints_used, solution_viewed: attempt.solution_viewed, mode: attempt.mode } },
          provider: ai.provider, model: result.model,
        },
        p_review: review,
      });
      return json({ status: 'feedback_ready', feedback: saved.feedback });
    } catch (e) {
      await store.userRpc(ctx, 'bootcamp_evaluation_failed', { p_attempt_id: attempt.id, p_error: e?.code || 'error' }).catch(() => {});
      throw e;
    }
  }, { session: 'required' });

  route('POST', /^\/api\/attempts\/([0-9a-f-]{36})\/self-assess$/, async (req, m, ctx) => {
    if (!isUuid(m[1])) throw new AppError(400, 'bad_attempt', 'Mã lần nộp không hợp lệ.');
    const body = await readJson(req, 8192);
    const assessment = oneOf(body.assessment, ['attempted', 'assisted', 'independent'], 'assessment');
    const row = await store.userRpc(ctx, 'bootcamp_self_assess', { p_attempt_id: m[1], p_assessment: assessment, p_note: str(body.note, { max: 4000, field: 'note' }) });
    if (assessment !== 'independent') {
      const step = getStep(row.step_id);
      const items = reviewItemsFor({ step, topicId: row.variant_id || row.step_id, verdict: 'partially_correct', hintsUsed: row.hints_used, solutionViewed: row.solution_viewed, correction: 'Tự đánh giá: chưa làm được độc lập.' })
        .map((i) => ({ ...i, reason: 'self_reported' }));
      if (items.length) await store.serviceRpc('service_schedule_review', { p_user_id: ctx.userId, p_version: V, p_attempt_id: row.id, p_review: items });
    }
    return json({ attempt: row });
  }, { session: 'required' });

  route('POST', /^\/api\/steps\/([a-z0-9-]+)\/hint$/, async (req, m, ctx) => {
    const step = getStep(m[1]);
    questionStep(step);
    const body = await readJson(req, 4096);
    const { specId } = resolveVariant(step, body.variant_id || null);
    const level = Number(body.level);
    if (![1, 2, 3].includes(level)) throw new AppError(400, 'bad_level', 'Cấp gợi ý phải là 1, 2 hoặc 3.');
    let inMock = false;
    if (step.phase === 'mock') {
      const mock = await mockState(ctx, step.day);
      if (!mock || inStrictMock(mock)) {
        throw new AppError(403, 'hints_disabled_in_mock', 'Mock nghiêm túc không có gợi ý. Bạn có thể tiếp tục mock, hoặc chuyển sang luyện tập có hướng dẫn (sẽ được ghi là có hỗ trợ).');
      }
      inMock = true;
    }
    await store.userRpc(ctx, 'bootcamp_ensure_progress', { p_version: V });
    await store.serviceRpc('service_record_hint', { p_user_id: ctx.userId, p_version: V, p_step_id: step.id, p_variant_id: specId, p_level: level, p_in_mock: inMock });
    const spec = await getSpec(specId);
    return json({ level, text: spec.hints[level - 1], total: spec.hints.length });
  }, { session: 'required' });

  route('POST', /^\/api\/steps\/([a-z0-9-]+)\/solution$/, async (req, m, ctx) => {
    const step = getStep(m[1]);
    questionStep(step);
    const body = await readJson(req, 4096);
    const { specId } = resolveVariant(step, body.variant_id || null);
    if (step.phase === 'mock') {
      const mock = await mockState(ctx, step.day);
      if (inStrictMock(mock)) throw new AppError(403, 'solution_locked_in_mock', 'Lời giải mock chỉ mở sau khi kết thúc buổi mock.');
    }
    await store.serviceRpc('service_record_solution_view', { p_user_id: ctx.userId, p_version: V, p_step_id: step.id, p_variant_id: specId });
    const spec = await getSpec(specId);
    return json({ variant_id: specId, solution: spec.solution });
  }, { session: 'required' });

  route('POST', /^\/api\/steps\/([a-z0-9-]+)\/action$/, async (req, m, ctx) => {
    const step = getStep(m[1]);
    const body = await readJson(req, 1024);
    const action = oneOf(body.action, ['continue', 'skip', 'retry', 'reopen', 'lesson_done'], 'action');
    // A reading lesson is either read ("lesson_done") or reopened; it cannot be answered or skipped.
    if (step.lesson_only && ['continue', 'skip'].includes(action)) questionStep(step);
    const r = await store.userRpc(ctx, 'bootcamp_step_action', { p_version: V, p_step_id: step.id, p_action: action });
    // The reading-only SQL function reports "completed"; the old one never completes a lesson.
    if (action === 'lesson_done' && step.lesson_only && r?.completed !== true) throw dbOutdated();
    return json(r);
  }, { session: 'required' });

  route('POST', /^\/api\/review\/outcome$/, async (req, m, ctx) => {
    const body = await readJson(req, 4096);
    const ids = Array.isArray(body.item_ids) ? body.item_ids.filter(isUuid).slice(0, 10) : [];
    if (!ids.length) throw new AppError(400, 'bad_input', 'Thiếu mục ôn tập.');
    const outcome = oneOf(body.outcome, ['done', 'failed'], 'outcome');
    const day = Number(body.day);
    if (!Number.isInteger(day) || day < 1 || day > 14) throw new AppError(400, 'bad_day', 'Ngày không hợp lệ.');
    await store.serviceRpc('service_review_outcome', { p_user_id: ctx.userId, p_version: V, p_item_ids: ids, p_outcome: outcome, p_next_day: Math.min(28, day + 1) });
    return json({ ok: true });
  }, { session: 'required' });

  // ---- Timer ----------------------------------------------------------------
  route('POST', /^\/api\/sessions\/heartbeat$/, async (req, m, ctx) => {
    const b = await readJson(req, 2048);
    if (!isUuid(b.session_id)) throw new AppError(400, 'bad_session', 'Mã phiên học không hợp lệ.');
    const day = Number(b.day);
    if (!Number.isInteger(day) || day < 1 || day > 14) throw new AppError(400, 'bad_day', 'Ngày không hợp lệ.');
    const r = await store.userRpc(ctx, 'bootcamp_heartbeat', {
      p_session_id: b.session_id, p_day: day, p_tab_id: str(b.tab_id, { max: 80, allowEmpty: false, field: 'tab_id' }),
      p_delta_ms: Math.max(0, Math.min(600000, Math.floor(Number(b.delta_ms) || 0))),
      p_phase: b.phase ? oneOf(b.phase, ['algorithms', 'ai', 'se', 'english', 'mock', 'repair'], 'phase') : null,
      p_paused: b.paused === true, p_takeover: b.takeover === true,
    });
    return json(r);
  }, { session: 'required' });

  route('POST', /^\/api\/sessions\/([0-9a-f-]{36})\/end$/, async (req, m, ctx) => {
    if (!isUuid(m[1])) throw new AppError(400, 'bad_session', 'Mã phiên học không hợp lệ.');
    const b = await readJson(req, 8192);
    const summary = b.summary && typeof b.summary === 'object' ? b.summary : {};
    const r = await store.userRpc(ctx, 'bootcamp_end_session', { p_session_id: m[1], p_summary: summary });
    return json(r);
  }, { session: 'required' });

  // ---- Mock -----------------------------------------------------------------
  route('POST', /^\/api\/mock\/(13|14)\/(start|switch_assisted|end)$/, async (req, m, ctx) => {
    const r = await store.userRpc(ctx, 'bootcamp_mock', { p_version: V, p_day: Number(m[1]), p_action: m[2] });
    return json({ mock: r, ai_available: Boolean(ai) });
  }, { session: 'required' });

  route('POST', /^\/api\/mock\/clarify$/, async (req, m, ctx) => {
    needAi();
    const b = await readJson(req, 4096);
    const step = getStep(b.step_id);
    if (step.phase !== 'mock') throw new AppError(400, 'not_mock', 'Chỉ dùng trong buổi mock.');
    const question = str(b.question, { max: 600, allowEmpty: false, field: 'question' });
    await aiQuota(ctx, 'clarify');
    const { variant } = resolveVariant(step, null);
    const rq = buildClarifyRequest({ step, variant, question });
    const result = await ai.callTool({ system: rq.system, user: rq.user, tool: CLARIFY_TOOL, maxTokens: 300 });
    return json(validateClarify(result.input));
  }, { session: 'required' });

  // ---- AI status check (real call) -----------------------------------------
  route('POST', /^\/api\/status\/check-ai$/, async (req, m, ctx) => {
    needAi();
    await aiQuota(ctx, 'check');
    const r = await ai.checkModel();
    return json(r);
  }, { session: 'required' });

  // ---- Backup ---------------------------------------------------------------
  route('GET', /^\/api\/export$/, async (req, m, ctx) => {
    const data = await store.userRpc(ctx, 'bootcamp_export', { p_version: V });
    return json(
      { schema_version: 1, app: BACKUP_APP, curriculum_version: V, rubric_version: curriculum.rubric_version, exported_at: new Date().toISOString(), source: 'cloud', data },
      200,
      { 'content-disposition': `attachment; filename="bootcamp-progress-${new Date().toISOString().slice(0, 10)}.json"` },
    );
  }, { session: 'required' });

  route('POST', /^\/api\/import$/, async (req, m, ctx) => {
    const doc = await readJson(req, 4 * 1024 * 1024);
    const clean = validateBackup(doc);
    await store.userRpc(ctx, 'bootcamp_ensure_progress', { p_version: V });
    const r = await store.serviceRpc('service_import', { p_user_id: ctx.userId, p_version: V, p_payload: clean });
    return json({ imported: r });
  }, { session: 'required' });

  // ---- Local preview (no storage configured) ---------------------------------
  route('POST', /^\/api\/local\/(hint|solution)$/, async (req, m) => {
    if (store) throw new AppError(404, 'not_found', 'Không có.');
    const b = await readJson(req, 2048);
    const step = questionStep(getStep(b.step_id));
    const { specId } = resolveVariant(step, b.variant_id || null);
    const spec = await getSpec(specId);
    if (m[1] === 'hint') {
      const level = Number(b.level);
      if (![1, 2, 3].includes(level)) throw new AppError(400, 'bad_level', 'Cấp gợi ý phải là 1, 2 hoặc 3.');
      return json({ level, text: spec.hints[level - 1], total: spec.hints.length });
    }
    if (b.attempted !== true) throw new AppError(409, 'attempt_required', 'Cần nộp ít nhất một lần thử trước.');
    return json({ variant_id: specId, solution: spec.solution });
  });

  // -------------------------------------------------------------------------
  async function handle(request) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    try {
      if (!path.startsWith('/api/')) throw new AppError(404, 'not_found', 'Không tìm thấy.');
      assertSameOriginMutation(request);
      for (const r of routes) {
        const match = path.match(r.pattern);
        if (!match) continue;
        if (r.method !== request.method) continue;
        let ctx = {};
        let setCookies = [];
        if (r.opts.session) {
          if (r.opts.session === 'required') needStorage();
          if (auth) {
            const sess = await resolveSession(request, auth, secureCookies);
            setCookies = sess.setCookies || [];
            ctx = sess;
          }
          if (r.opts.session === 'required') {
            try {
              requireUser(ctx);
            } catch (e) {
              const res = errorResponse(e);
              for (const c of setCookies) res.headers.append('set-cookie', c);
              return res;
            }
          }
        }
        const res = await r.handler(request, match, ctx);
        for (const c of setCookies) res.headers.append('set-cookie', c);
        return res;
      }
      const methodMismatch = routes.some((r) => r.pattern.test(path));
      throw new AppError(methodMismatch ? 405 : 404, methodMismatch ? 'method_not_allowed' : 'not_found', 'Không tìm thấy.');
    } catch (e) {
      return errorResponse(e);
    }
  }

  return { handle, config: cfg, dayInfo };
}
