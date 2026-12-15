// App controller: boot, authentication, the one-question learning screen,
// grading flow, mock mode, and the progress/history/settings panels.
import { h, clear, md, plain, fmtClock, fmtMinutes, fmtDateTime, uuid, toast } from './dom.js';
import { getStatus, getCurriculum, CloudBackend, LocalBackend, ApiError } from './backend.js';
import { Autosaver, readRecovery, clearRecovery } from './autosave.js';
import { StudyTimer } from './timer.js';
import { createCodeEditor, createTextAnswer } from './editor.js';
import { dailySummary, pickDueReviews } from './shared/scoring.js';
import {
  STATUS_VI, PHASE_VI, VERDICT_VI, OUTCOME_VI, REVIEW_STATUS_VI, MODE_VI, SAVE_VI, NEXT_ACTION_VI, REASON_VI,
} from './labels.js';

const $ = (id) => document.getElementById(id);
const S = {
  caps: null,
  c: null, // curriculum
  backend: null,
  user: null,
  overview: null,
  stepId: null,
  detail: null,
  variantId: null,
  busy: false,
  evaluating: new Set(),
  ui: {},
  lastError: null,
  dismissedCheckpoints: new Set(),
};
const tabId = (() => {
  try {
    let t = sessionStorage.getItem('bc-tab');
    if (!t) sessionStorage.setItem('bc-tab', (t = uuid()));
    return t;
  } catch {
    return uuid();
  }
})();

// ---------------------------------------------------------------------------
// Helpers over the curriculum
const stepById = (id) => S.c.steps.find((s) => s.id === id);
const dayOf = (d) => S.c.days.find((x) => x.day === d);
const stepsOfDay = (d) => S.c.steps.filter((s) => s.day === d).sort((a, b) => a.order - b.order);
const orderedSteps = () => [...S.c.steps].sort((a, b) => a.day - b.day || a.order - b.order);
const stateOf = (id) => S.overview?.step_states?.find((s) => s.step_id === id) || null;
const summaryOf = (id) => S.overview?.attempt_summary?.find((s) => s.step_id === id) || null;
const mockOf = (day) => S.overview?.mock_sessions?.find((m) => m.day === day) || null;
const noAiPref = () => localStorage.getItem('bc-no-ai') === '1';
const aiOn = () => S.backend.aiAvailable && !noAiPref();

function variantOf(step, variantId) {
  if (!step.variants) return null;
  return step.variants.find((v) => v.variant_id === variantId) || null;
}
function questionOf(step) {
  return variantOf(step, S.variantId) || step;
}
function kindOf(step) {
  return variantOf(step, S.variantId)?.kind || step.kind;
}
function latestAttempt() {
  return S.detail?.attempts?.[0] || null;
}
function isStrictMock(step) {
  if (step.phase !== 'mock') return false;
  const m = mockOf(step.day);
  return !m || (m.status === 'active' && m.mode === 'strict');
}

function errMsg(e) {
  if (e instanceof ApiError) return e.message;
  return 'Có lỗi không mong muốn. Hãy thử lại.';
}

// ---------------------------------------------------------------------------
// Boot
async function boot() {
  try {
    const [status, curriculum] = await Promise.all([getStatus(), getCurriculum()]);
    S.caps = status.capabilities;
    S.c = curriculum;
  } catch (e) {
    clear($('main')).append(h('section', { class: 'panel' }, h('h1', {}, 'Không tải được ứng dụng'), h('p', {}, errMsg(e)), h('button', { class: 'btn', onclick: () => location.reload() }, 'Tải lại')));
    return;
  }
  S.backend = S.caps.storage === 'none' ? new LocalBackend(S.caps, S.c) : new CloudBackend(S.caps);
  if (S.backend.kind === 'cloud') {
    const sess = await S.backend.session().catch(() => ({ user: null }));
    if (!sess.user) return renderAuth(sess.expired);
    S.user = sess.user;
  } else {
    S.user = { id: 'local', email: 'Chỉ trên trình duyệt này' };
  }
  await startLearning();
}

async function startLearning() {
  const userKey = S.user.id;
  S.autosaver = new Autosaver({
    backend: S.backend,
    userKey,
    clientId: tabId,
    onStatus: renderSaveStatus,
    onConflict: showConflict,
  });
  S.timer = new StudyTimer({
    backend: S.backend,
    storageKey: `bc-session:${userKey}`,
    tabId,
    getPhase: () => stepById(S.stepId)?.phase || 'algorithms',
    onChange: renderTimer,
  });
  window.addEventListener('beforeunload', (e) => {
    if (S.autosaver?.pending) {
      S.autosaver.flush();
      e.preventDefault();
    }
  });
  try {
    S.overview = await S.backend.overview();
  } catch (e) {
    return handleFatal(e);
  }
  renderBanner();
  const target = S.overview.progress.current_step_id;
  await openStep(target, { focus: false });
}

function handleFatal(e) {
  if (e.status === 401) return renderAuth(true);
  clear($('main')).append(h('section', { class: 'panel' }, h('h1', {}, 'Không tải được tiến độ'), h('p', {}, errMsg(e)), h('button', { class: 'btn', onclick: () => location.reload() }, 'Thử lại')));
}

async function refreshOverview() {
  try {
    S.overview = await S.backend.overview();
  } catch (e) {
    if (e.status === 401) return renderAuth(true);
  }
  renderTopbar();
}

// ---------------------------------------------------------------------------
// Auth screen
function renderAuth(expired = false) {
  clear($('topbar')).append(h('div', { class: 'appbar' }, h('div', { class: 'brand' }, h('span', { class: 'logo', 'aria-hidden': 'true' }, 'IB'), h('span', { class: 'brand-text' }, 'Interview Bootcamp'))));
  const msg = h('p', { class: 'form-msg', role: 'alert' }, expired ? 'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại — bản nháp chưa lưu vẫn được giữ trên trình duyệt này.' : '');
  const email = h('input', { id: 'auth-email', type: 'email', autocomplete: 'email', required: true });
  const pw = h('input', { id: 'auth-pw', type: 'password', autocomplete: 'current-password', required: true, minlength: '8' });
  let mode = 'signin';
  const submitBtn = h('button', { class: 'btn primary', type: 'submit' }, 'Đăng nhập');
  const toggle = h('button', { class: 'btn link', type: 'button' }, 'Chưa có tài khoản? Tạo tài khoản');
  toggle.addEventListener('click', () => {
    mode = mode === 'signin' ? 'signup' : 'signin';
    submitBtn.textContent = mode === 'signin' ? 'Đăng nhập' : 'Tạo tài khoản';
    toggle.textContent = mode === 'signin' ? 'Chưa có tài khoản? Tạo tài khoản' : 'Đã có tài khoản? Đăng nhập';
    pw.setAttribute('autocomplete', mode === 'signin' ? 'current-password' : 'new-password');
  });
  const form = h('form', { class: 'auth-form' },
    h('label', { for: 'auth-email' }, 'Email'), email,
    h('label', { for: 'auth-pw' }, 'Mật khẩu (tối thiểu 8 ký tự)'), pw,
    submitBtn, toggle, msg);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    submitBtn.disabled = true;
    msg.textContent = '';
    try {
      const r = mode === 'signin' ? await S.backend.signIn(email.value, pw.value) : await S.backend.signUp(email.value, pw.value);
      if (r.confirmation_required) {
        msg.textContent = 'Đã tạo tài khoản. Hãy mở email xác nhận từ Supabase rồi quay lại đăng nhập.';
        return;
      }
      S.user = r.user;
      await startLearning();
    } catch (err) {
      msg.textContent = errMsg(err);
    } finally {
      submitBtn.disabled = false;
    }
  });
  clear($('main')).append(
    h('section', { class: 'panel auth' },
      h('h1', {}, 'Đăng nhập'),
      h('p', { class: 'help' }, 'Lộ trình 14 ngày ôn phỏng vấn AI & Software Engineer — mỗi ngày 60 phút đọc 3 bài: Thuật toán (kèm 1 ví dụ LeetCode Easy), AI và Software Engineering. Tiến độ được lưu theo tài khoản và đồng bộ giữa các thiết bị.'),
      form),
  );
  email.focus();
}

// ---------------------------------------------------------------------------
// Banner: honest configuration state
function renderBanner() {
  const el = clear($('banner'));
  if (S.backend.kind === 'local') {
    el.append(h('div', { class: 'banner warn' },
      h('strong', {}, 'Chế độ xem trước cục bộ. '),
      'Chưa cấu hình Supabase nên tiến độ chỉ lưu trên trình duyệt này, không đồng bộ sang thiết bị khác. Hãy xuất file sao lưu thường xuyên (Cài đặt → Xuất tiến độ).'));
  } else if (!S.backend.aiAvailable && !S.c.reading_only) {
    el.append(h('div', { class: 'banner info' },
      h('strong', {}, 'Chế độ tự học (chưa cấu hình AI). '),
      'Bài học, câu hỏi, bản nháp và tiến độ vẫn hoạt động và được đồng bộ. Bài nộp được lưu ở trạng thái chờ chấm; không có điểm AI giả.'));
  }
  if (S.caps.problems?.length) el.append(h('div', { class: 'banner warn' }, S.caps.problems.join(' ')));
}

// ---------------------------------------------------------------------------
// Top bar
const SLOT_LABEL = { concept: 'Thuật toán', code: 'Code', ai: 'AI', se: 'SE', english: 'English', review: 'Ôn bài cũ' };
function stepShortLabel(st) {
  if (st.id === 'd01-q01') return 'Big O';
  if (st.phase === 'mock') {
    const mocks = stepsOfDay(st.day).filter((x) => x.phase === 'mock');
    return `Mock ${mocks.indexOf(st) + 1}`;
  }
  if (st.phase === 'repair') {
    const rep = stepsOfDay(st.day).filter((x) => x.phase === 'repair');
    return `Chữa bài ${rep.indexOf(st) + 1}`;
  }
  return SLOT_LABEL[st.slot] || st.title_vi;
}
function stepIcon(status) {
  if (status === 'completed') return '✓';
  if (status === 'skipped') return '↷';
  if (['submitted', 'evaluating', 'feedback_ready'].includes(status)) return '●';
  return '';
}

function renderTopbar() {
  const step = stepById(S.stepId);
  const bar = clear($('topbar'));
  if (!step) return;
  const day = dayOf(step.day);
  const daySteps = stepsOfDay(step.day);
  const done = daySteps.filter((x) => (S.c.reading_only ? ['completed'] : ['completed', 'skipped']).includes(stateOf(x.id)?.status)).length;
  const cursor = S.overview?.progress?.current_step_id;

  const stepper = h('ol', { class: 'stepper', 'aria-label': `Các bước của Day ${step.day}` });
  for (const st of daySteps) {
    const status = stateOf(st.id)?.status;
    const btn = h('button', {
      class: `step-chip ${st.id === step.id ? 'active' : ''} ${status ? `st-${status}` : ''} ${st.id === cursor ? 'is-cursor' : ''}`,
      'aria-current': st.id === step.id ? 'step' : null,
      title: `${st.title_vi} · ${st.minutes} phút${status ? ` · ${STATUS_VI[status]}` : ''}`,
      onclick: () => st.id !== S.stepId && openStep(st.id),
    },
    h('span', { class: 'step-dot', 'aria-hidden': 'true' }, stepIcon(status) || String(st.order)),
    h('span', { class: 'step-label' }, stepShortLabel(st)),
    h('span', { class: 'step-min' }, `${st.minutes}′`));
    stepper.append(h('li', {}, btn));
  }

  bar.append(
    h('div', { class: 'appbar' },
      h('div', { class: 'brand' },
        h('span', { class: 'logo', 'aria-hidden': 'true' }, 'IB'),
        h('span', { class: 'brand-text' }, 'Interview Bootcamp')),
      h('div', { class: 'timer', id: 'timer-slot' }),
      h('nav', { class: 'menu', 'aria-label': 'Bảng phụ' },
        h('button', { class: 'btn text', onclick: openProgress }, 'Lộ trình'),
        h('button', { class: 'btn text', onclick: openHistory }, 'Lịch sử'),
        h('button', { class: 'btn text', onclick: openSettings }, 'Cài đặt'))),
    h('div', { class: 'daybar' },
      h('div', { class: 'day-head' },
        h('span', { class: 'chip primary' }, `Day ${step.day} / 14`),
        h('span', { class: 'day-name' }, day.title),
        h('span', { class: 'day-count' }, `${done}/${daySteps.length} ${S.c.reading_only ? 'bài đã học' : 'bước xong'}`)),
      h('div', { class: 'progress-track', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(daySteps.length), 'aria-valuenow': String(done), 'aria-label': 'Tiến độ trong ngày' },
        h('div', { class: 'progress-fill', dataset: { pct: String(Math.round((done / daySteps.length) * 100)) } })),
      stepper),
  );
  // Width is set via CSSOM (allowed under the CSP), not an inline style attribute.
  const fill = bar.querySelector('.progress-fill');
  if (fill) fill.style.width = `${fill.dataset.pct}%`;
  renderTimer();
}

function renderTimer() {
  const slot = $('timer-slot');
  if (!slot || !S.timer) return;
  const t = S.timer;
  const step = stepById(S.stepId);
  const mockDay = step && dayOf(step.day)?.mock;
  const budgetMs = 60 * 60000;
  const label = t.session
    ? t.counting ? 'Đang tính giờ học tích cực' : t.holds.has('ai') ? 'Tạm dừng khi chờ AI chấm' : t.holds.has('hidden') ? 'Tạm dừng vì rời tab' : !t.owner ? 'Đang đếm giờ ở tab khác' : 'Đã tạm dừng'
    : 'Chưa bắt đầu';
  const control = !t.session || t.session.ended ? 'start' : !t.owner ? 'takeover' : t.running ? 'pause' : 'resume';
  const shape = `${label}|${control}|${Boolean(t.session && !t.session.ended)}`;
  if (slot.dataset.shape !== shape) {
    slot.dataset.shape = shape;
    const hadFocus = slot.contains(document.activeElement);
    clear(slot);
    slot.append(
      h('span', { class: 'clock', id: 'timer-clock' }),
      h('span', { class: 'timer-state' }, label),
    );
    const btn = {
      start: () => h('button', { class: 'btn small primary', onclick: () => step && S.timer.start(step.day) }, 'Bắt đầu'),
      takeover: () => h('button', { class: 'btn small', onclick: () => S.timer.resume() }, 'Đếm ở tab này'),
      pause: () => h('button', { class: 'btn small', onclick: () => S.timer.pause() }, 'Tạm dừng'),
      resume: () => h('button', { class: 'btn small primary', onclick: () => S.timer.resume() }, 'Tiếp tục'),
    }[control]();
    slot.append(btn);
    if (t.session && !t.session.ended) slot.append(h('button', { class: 'btn small ghost', onclick: endSessionDialog }, 'Kết thúc buổi'));
    if (hadFocus) btn.focus();
  }
  const clock = $('timer-clock');
  clock.textContent = `${fmtClock(t.elapsedMs)} / 60:00`;
  clock.classList.toggle('on', t.counting);
  clock.setAttribute('aria-label', `Thời gian học tích cực ${fmtClock(t.elapsedMs)} trên 60 phút`);
  // Phase checkpoint: gentle, never discards work or reveals anything.
  if (step && t.session) {
    const day = dayOf(step.day);
    const budget = (day.phase_budget[step.phase] || 0) * 60000;
    const used = t.phaseMs(step.phase);
    const key = `${t.session.id}:${step.phase}`;
    if (budget && used >= budget && !S.dismissedCheckpoints.has(key)) {
      S.dismissedCheckpoints.add(key);
      showPhaseCheckpoint(step, used, budget, mockDay);
    }
    if (t.elapsedMs >= budgetMs && !S.dismissedCheckpoints.has(`${t.session.id}:total`)) {
      S.dismissedCheckpoints.add(`${t.session.id}:total`);
      toast('Đã đủ 60 phút học tích cực hôm nay. Bài đang đọc dở vẫn ở đúng chỗ để hôm sau tiếp tục.');
    }
  }
}

// ---------------------------------------------------------------------------
// Learning screen
async function openStep(stepId, { focus = true } = {}) {
  if (S.autosaver) await S.autosaver.detach();
  const step = stepById(stepId);
  if (!step) return;
  S.stepId = stepId;
  clear($('main')).append(h('p', { class: 'loading' }, 'Đang tải bài học…'));
  try {
    S.detail = await S.backend.step(stepId);
  } catch (e) {
    return handleFatal(e);
  }
  const draft = S.detail.draft;
  S.variantId = S.detail.state?.variant_id || draft?.variant_id || (step.variants ? null : step.id);
  if (step.variants && S.variantId && !variantOf(step, S.variantId)) S.variantId = null;
  let values = { answer_text: draft?.answer_text || '', code: draft?.code || '' };
  let revision = draft?.revision || 0;

  // Reading lessons have nothing to type: no draft recovery, no autosave.
  if (step.lesson_only) {
    renderTopbar();
    renderLearn(step, values);
    if (focus) $('step-title')?.focus();
    return;
  }

  // Recovery copy from a lost connection or an expired session.
  const rec = readRecovery(S.user.id, stepId);
  let recovered = false;
  let conflict = null;
  if (rec && !rec.synced && (rec.answer_text !== values.answer_text || rec.code !== values.code)) {
    if (!draft || rec.base_revision === draft.revision) {
      values = { answer_text: rec.answer_text || '', code: rec.code || '' };
      if (rec.variant_id) S.variantId = rec.variant_id;
      recovered = true;
    } else {
      conflict = { server: draft, local: { answer_text: rec.answer_text, code: rec.code } };
    }
  }
  renderTopbar();
  renderLearn(step, values);
  S.autosaver.attach({ stepId, variantId: S.variantId, revision, read: readAnswer });
  if (recovered) {
    toast('Đã khôi phục bản nháp chưa kịp lưu từ trình duyệt này.');
    S.autosaver.changed();
  }
  if (conflict) showConflict(conflict);
  if (focus) $('step-title')?.focus();
  // Resume an in-flight grading for this step (e.g. after a refresh).
  const la = latestAttempt();
  if (!step.lesson_only && la && la.review_status === 'submitted' && aiOn() && la.mode !== 'no_ai') evaluate(la.id);
}

function readAnswer() {
  return {
    answer_text: S.ui.text?.value ?? '',
    code: S.ui.code?.value ?? '',
  };
}

function lessonPending() {
  const st = S.detail?.state?.status;
  return (!st || st === 'lesson') && !S.detail?.draft && !(S.detail?.attempts || []).length;
}

function lessonTextFor(step) {
  if (step.lesson_first) return step.lesson_vi;
  const ref = step.lesson_ref ? stepById(step.lesson_ref) : null;
  return [ref?.lesson_vi, step.lesson_vi ? `## Mẹo cho bước này\n\n${step.lesson_vi}` : null].filter(Boolean).join('\n\n') || null;
}

function renderLessonPage(step) {
  const main = clear($('main'));
  S.ui = {};
  const doneBtn = h('button', { class: 'btn filled large', id: 'btn-lesson-done' }, 'Đã đọc xong — làm câu hỏi');
  doneBtn.addEventListener('click', () => guard(async () => {
    await S.backend.action(step.id, 'lesson_done');
    S.detail = await S.backend.step(step.id);
    await refreshOverview();
    S.busy = false;
    renderLearn(step, { answer_text: '', code: '' });
    window.scrollTo({ top: 0 });
    $('step-title')?.focus();
  }));
  const page = h('article', { class: 'lesson-page card', 'aria-labelledby': 'step-title' },
    h('div', { class: 'lesson-meta' },
      h('span', { class: 'chip tonal' }, `${PHASE_VI[step.phase]} · Lý thuyết`),
      h('span', { class: 'chip outline' }, `${step.minutes} phút cho cả bước`)),
    h('h1', { id: 'step-title', tabindex: '-1' }, step.title_vi),
    h('p', { class: 'lesson-intro' }, 'Đọc kỹ phần lý thuyết và ví dụ. Câu hỏi của bước này sẽ hiện ra sau khi bạn bấm nút ở cuối trang.'),
    step.focus_vi ? h('div', { class: 'note' }, step.focus_vi) : null,
    h('div', { class: 'lesson-body' }, md(step.lesson_vi)),
    step.sources?.length ? h('div', { class: 'lesson-sources' }, h('h3', {}, 'Tài liệu chính thức để tra thêm'), h('ul', {}, step.sources.map((x) => h('li', {}, h('a', { href: x.url, target: '_blank', rel: 'noopener noreferrer' }, x.title))))) : null,
    h('div', { class: 'lesson-actions' }, doneBtn, h('p', { class: 'help' }, 'Bạn luôn có thể mở lại bài này bằng nút “Xem lại lý thuyết”.')));
  main.append(page);
}

// Reading-only curriculum: a step is a lesson; "Đã học xong" completes it.
function renderReadingPage(step) {
  const main = clear($('main'));
  S.ui = {};
  const done = S.detail?.state?.status === 'completed';
  const order = orderedSteps();
  const i = order.findIndex((x) => x.id === step.id);
  const prev = order[i - 1] || null;
  const next = order[i + 1] || null;
  const navBtn = (target, label, cls) => h('button', { class: `btn ${cls}`, onclick: () => openStep(target.id) }, label);
  const doneBtn = h('button', { class: 'btn filled large', id: 'btn-lesson-done' }, next ? 'Đã học xong — sang bài tiếp' : 'Đã học xong');
  doneBtn.addEventListener('click', () => onLessonDone(step));
  const leetcode = step.leetcode
    ? h('div', { class: 'note' },
      h('strong', {}, 'Ví dụ LeetCode của bài: '),
      h('a', { href: step.leetcode.url, target: '_blank', rel: 'noopener noreferrer' }, `${step.leetcode.id}. ${step.leetcode.title} (${step.leetcode.difficulty || 'Easy'}) ↗`),
      ' — đọc lời giải trong bài, rồi tự làm lại trên LeetCode mà không nhìn.')
    : null;
  const page = h('article', { class: 'lesson-page card', 'aria-labelledby': 'step-title' },
    h('div', { class: 'lesson-meta' },
      h('span', { class: 'chip tonal' }, `Day ${step.day} · ${PHASE_VI[step.phase]}`),
      h('span', { class: 'chip outline' }, `khoảng ${step.minutes} phút`),
      done ? h('span', { class: 'chip primary' }, '✓ Đã học') : null),
    h('h1', { id: 'step-title', tabindex: '-1' }, step.title_vi),
    step.topics?.length ? h('p', { class: 'help' }, `Chủ đề: ${step.topics.join(' · ')}`) : null,
    leetcode,
    h('div', { class: 'lesson-body' }, md(step.lesson_vi)),
    step.sources?.length ? h('div', { class: 'lesson-sources' }, h('h3', {}, 'Tài liệu chính thức để tra thêm'), h('ul', {}, step.sources.map((x) => h('li', {}, h('a', { href: x.url, target: '_blank', rel: 'noopener noreferrer' }, x.title))))) : null,
    h('div', { class: 'lesson-actions' },
      done
        ? h('p', { class: 'help' }, 'Bạn đã học xong bài này. Có thể đọc lại bất cứ lúc nào.')
        : doneBtn,
      h('div', { class: 'row' },
        prev ? navBtn(prev, `← ${stepShortLabel(prev)} · Day ${prev.day}`, 'ghost') : null,
        done && next ? navBtn(next, `Bài tiếp: Day ${next.day} · ${stepShortLabel(next)} →`, 'tonal') : null)));
  main.append(page);
}

async function onLessonDone(step) {
  await guard(async () => {
    await S.backend.action(step.id, 'lesson_done');
    await refreshOverview();
    // Reading flow: always the next lesson in order (also when reading ahead of the cursor).
    const order = orderedSteps();
    const nextStep = order[order.findIndex((x) => x.id === step.id) + 1] || null;
    S.busy = false;
    // The page behind any summary is the lesson the learner goes to next.
    await openStep(nextStep ? nextStep.id : step.id);
    window.scrollTo({ top: 0 });
    if (!nextStep || nextStep.day !== step.day) showDaySummary(step.day, nextStep);
  });
}

function renderLearn(step, values) {
  if (step.lesson_only) return renderReadingPage(step);
  if (step.lesson_first && lessonPending()) return renderLessonPage(step);
  const q = questionOf(step);
  const main = clear($('main'));
  S.ui = {};
  const qPane = h('section', { class: 'question-pane', 'aria-labelledby': 'step-title' });
  const aPane = h('section', { class: 'answer-pane', 'aria-label': 'Trả lời' });
  main.append(h('div', { class: 'learn' }, qPane, aPane));

  // --- Question side
  const meta = h('p', { class: 'meta' }, `${PHASE_VI[step.phase]} · ${step.minutes} phút · ${step.title_vi}`);
  qPane.append(meta, h('h1', { id: 'step-title', tabindex: '-1', lang: q.title_en ? 'en' : null }, q.title_en || step.title_vi));
  if (step.phase === 'mock' || step.phase === 'repair') qPane.append(renderMockPanel(step));
  if (dayOf(step.day).scenario_en && (step.phase === 'mock')) qPane.append(h('div', { class: 'scenario', lang: 'en' }, md(dayOf(step.day).scenario_en)));
  if (step.practiced_note_vi) qPane.append(h('p', { class: 'note' }, step.practiced_note_vi));
  if (step.variants) qPane.append(renderVariantPicker(step));
  if (step.variants && !S.variantId) {
    aPane.append(h('div', { class: 'panel muted' }, h('p', {}, 'Hãy chọn một bài ở bên trái trước khi trả lời. Chỉ làm một bài.')));
    return;
  }
  qPane.append(h('div', { class: 'prompt', lang: 'en' }, md(q.prompt_en)));
  if (step.context_en) qPane.append(h('p', { class: 'context', lang: 'en' }, step.context_en));
  if (step.code) qPane.append(h('pre', { class: 'code-block', tabindex: '0', 'aria-label': 'Code của câu hỏi' }, h('code', {}, step.code)));
  if (q.signature) qPane.append(h('p', { class: 'sig' }, h('span', { class: 'label' }, 'Signature: '), h('code', {}, q.signature)));
  if (q.examples?.length) {
    qPane.append(h('div', { class: 'table-wrap', tabindex: '0' }, h('table', { class: 'examples' },
      h('caption', {}, 'Examples'),
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Input'), h('th', { scope: 'col' }, 'Output'))),
      h('tbody', {}, q.examples.map((e) => h('tr', {}, h('td', {}, h('code', {}, e.input)), h('td', {}, h('code', {}, e.output))))))));
  }
  if (q.constraints) qPane.append(h('p', { class: 'constraints', lang: 'en' }, h('span', { class: 'label' }, 'Constraints: '), q.constraints));
  if (q.edge_cases?.length) qPane.append(h('details', { class: 'edge' }, h('summary', {}, 'Edge cases nên tự kiểm tra'), h('ul', { lang: 'en' }, q.edge_cases.map((x) => h('li', {}, x)))));
  if (q.criteria_public_vi?.length) qPane.append(h('details', { class: 'edge' }, h('summary', {}, 'Tiêu chí đạt'), h('ul', {}, q.criteria_public_vi.map((x) => h('li', {}, x)))));
  if (step.exit_ticket_vi) qPane.append(h('div', { class: 'note' }, h('strong', {}, 'Checkpoint cuối buổi: '), step.exit_ticket_vi));
  if (step.slot === 'review' && step.review_of?.length) qPane.append(renderDueReviews(step));
  const extras = h('div', { class: 'extras' });
  if (lessonTextFor(step)) extras.append(h('button', { class: 'btn tonal', onclick: () => openLesson(step) }, 'Xem lại lý thuyết'));
  if (step.leetcode && (!step.variants || variantOf(step, S.variantId)?.is_default)) {
    extras.append(h('a', { class: 'btn ghost', href: step.leetcode.url, target: '_blank', rel: 'noopener noreferrer' }, `LeetCode ${step.leetcode.id}: ${step.leetcode.title} ↗`));
  }
  qPane.append(extras);
  if (step.leetcode?.use_vi && (!step.variants || variantOf(step, S.variantId)?.is_default)) qPane.append(h('p', { class: 'help' }, step.leetcode.use_vi + ' Đề trên LeetCode có thể khác điều kiện; hãy làm theo đề ở đây.'));

  // --- Answer side
  const kind = kindOf(step);
  if (kind === 'code') {
    S.ui.code = createCodeEditor({ id: 'answer-code', label: 'Python', value: values.code || q.starter_code || '', onInput: () => S.autosaver.changed() });
    S.ui.text = createTextAnswer({ id: 'answer-text', label: 'Giải thích ngắn bằng tiếng Anh (approach, complexity, edge cases)', value: values.answer_text, rows: 4, onInput: () => S.autosaver.changed() });
    aPane.append(S.ui.code.element, S.ui.text.element);
  } else {
    const label = kind === 'reflection' ? 'Câu trả lời (tiếng Việt hoặc tiếng Anh)' : 'Your answer (English)';
    S.ui.text = createTextAnswer({ id: 'answer-text', label, value: values.answer_text, rows: 9, onInput: () => S.autosaver.changed() });
    aPane.append(S.ui.text.element);
  }
  S.ui.save = h('p', { class: 'save-status', role: 'status', 'aria-live': 'polite' });
  S.ui.controls = h('div', { class: 'controls' });
  S.ui.hints = h('div', { class: 'hints', 'aria-live': 'polite' });
  S.ui.feedback = h('div', { class: 'feedback-area', 'aria-live': 'polite' });
  aPane.append(S.ui.save, S.ui.controls, S.ui.hints, S.ui.feedback);
  renderSaveStatus(S.autosaver?.status || 'idle');
  renderControls();
  renderHints();
  renderFeedback();
}

function renderSaveStatus(status, detail) {
  if (!S.ui.save) return;
  S.ui.save.textContent = SAVE_VI[status] || '';
  S.ui.save.className = `save-status s-${status}`;
  if (status === 'saved' && detail) S.ui.save.title = fmtDateTime(detail);
  if (status === 'auth') {
    S.ui.save.append(' ', h('button', { class: 'btn link', onclick: () => renderAuth(true) }, 'Đăng nhập lại'));
  }
}

function renderVariantPicker(step) {
  const box = h('fieldset', { class: 'variants' }, h('legend', {}, 'Chọn một bài (chỉ làm một bài)'));
  if (step.variant_rule_vi) box.append(h('p', { class: 'help' }, step.variant_rule_vi));
  if (step.readiness_vi) box.append(h('p', { class: 'help' }, h('strong', {}, 'Điều kiện sẵn sàng: '), step.readiness_vi, ' ', readinessEvidence()));
  const suggestion = suggestVariant(step);
  for (const v of step.variants) {
    const id = `variant-${v.variant_id}`;
    const input = h('input', { type: 'radio', name: 'variant', id, value: v.variant_id, checked: S.variantId === v.variant_id });
    input.addEventListener('change', () => chooseVariant(step, v.variant_id));
    box.append(h('div', { class: 'variant' }, input,
      h('label', { for: id },
        h('span', { lang: 'en' }, v.title_en),
        v.pattern_vi ? h('span', { class: 'muted' }, ` — ${v.pattern_vi}`) : v.is_default ? h('span', { class: 'muted' }, ' — đề của ngày') : null,
        v.optional ? h('span', { class: 'pill' }, 'Mở rộng, tùy chọn') : null,
        suggestion === v.variant_id ? h('span', { class: 'pill good' }, 'Gợi ý theo nhật ký') : null)));
  }
  return box;
}

// Evidence-based suggestion: the pattern with the most observed help/errors.
function suggestVariant(step) {
  const scores = new Map();
  const add = (day, w) => scores.set(day, (scores.get(day) || 0) + w);
  for (const s of S.overview?.attempt_summary || []) {
    const st = stepById(s.step_id);
    if (!st || st.slot !== 'code' || st.day > 8) continue;
    add(st.day, (s.max_hints || 0) + (s.solution_viewed ? 2 : 0) + (s.latest_verdict && s.latest_verdict !== 'correct' ? 3 : 0) + (s.latest_outcome === 'attempted' ? 1 : 0));
  }
  for (const r of S.overview?.review_items || []) {
    const st = stepById(r.topic_id) || null;
    if (st && st.day <= 8) add(st.day, 1);
  }
  const ranked = [...scores.entries()].filter(([, w]) => w > 0).sort((a, b) => b[1] - a[1]);
  for (const [day] of ranked) {
    const v = step.variants.find((x) => x.pattern_day === day);
    if (v) return v.variant_id;
    if (day === 3) return step.variants.find((x) => x.is_default && step.day === 7)?.variant_id || null;
  }
  if (step.day === 12) return step.variants.find((x) => x.is_default)?.variant_id || null;
  return step.variants.find((x) => x.is_default)?.variant_id || null;
}

function readinessEvidence() {
  const core = S.c.steps.filter((s) => s.slot === 'code' && s.day <= 10).map((s) => s.id);
  const independent = (S.overview?.attempt_summary || []).filter((s) => core.includes(s.step_id) && s.latest_outcome === 'independent').length;
  return `Bằng chứng hiện có: ${independent} bài core được chấm "tự làm được".`;
}

async function chooseVariant(step, variantId) {
  const hasText = (S.ui.code?.value && S.ui.code.value !== questionOf(step).starter_code) || S.ui.text?.value?.trim();
  if (hasText && S.variantId && S.variantId !== variantId && !confirm('Đổi bài sẽ thay nội dung đang soạn bằng khung của bài mới (bản cũ vẫn có trong lịch sử nếu đã nộp). Tiếp tục?')) {
    renderLearn(step, readAnswer());
    return;
  }
  S.variantId = variantId;
  S.autosaver.setVariant(variantId);
  const v = variantOf(step, variantId);
  renderLearn(step, { answer_text: '', code: v.starter_code || '' });
  S.autosaver.changed();
}

function renderDueReviews(step) {
  const items = pickDueReviews(S.overview?.review_items || [], step.day);
  const box = h('div', { class: 'due-reviews' });
  if (!items.length) {
    box.append(h('p', { class: 'help' }, 'Không có mục ôn đến hạn từ nhật ký lỗi. Trả lời câu ôn bên trên.'));
    return box;
  }
  box.append(h('h2', {}, 'Mục ôn đến hạn (tối đa 2, ~1 phút mỗi mục)'));
  for (const it of items) {
    const st = stepById(it.topic_id);
    const title = st ? `Day ${st.day}: ${st.title_vi}` : it.topic_id;
    const row = h('div', { class: 'review-item' },
      h('p', {}, h('strong', {}, title), ` — ${REASON_VI[it.reason] || it.reason}`),
      h('p', { class: 'help' }, it.evidence),
      h('p', { class: 'help' }, 'Tự nói lại cách làm hoặc dry run 3–6 dòng, không mở code cũ, rồi chọn:'));
    const done = h('button', { class: 'btn small' }, 'Nhớ lại được');
    const fail = h('button', { class: 'btn small ghost' }, 'Vẫn chưa nhớ');
    const mark = async (outcome) => {
      done.disabled = fail.disabled = true;
      try {
        await S.backend.reviewOutcome([it.id], outcome, step.day);
        row.append(h('p', { class: 'help' }, outcome === 'done' ? 'Đã ghi: nhớ lại được (tự đánh giá).' : 'Đã ghi: cần ôn lại ở ngày học kế tiếp.'));
        await refreshOverview();
      } catch (e) {
        toast(errMsg(e));
        done.disabled = fail.disabled = false;
      }
    };
    done.addEventListener('click', () => mark('done'));
    fail.addEventListener('click', () => mark('failed'));
    row.append(h('div', { class: 'row' }, done, fail));
    box.append(row);
  }
  return box;
}

// ---------------------------------------------------------------------------
// Controls
function renderControls() {
  const step = stepById(S.stepId);
  const el = clear(S.ui.controls);
  const la = latestAttempt();
  const st = S.detail.state?.status || 'awaiting_answer';
  const strict = isStrictMock(step);
  const done = st === 'completed' || st === 'skipped';
  const hintsUsed = (S.detail.hints || []).filter((x) => x.variant_id === (S.variantId || step.id)).length;
  const evaluating = la && (la.review_status === 'evaluating' || S.evaluating.has(la.id));
  const continueReady = done || (la && ['feedback_ready', 'queued_mock', 'pending_review', 'recorded'].includes(la.review_status) && st !== 'retry');
  const answered = la && ['submitted', 'evaluating', 'feedback_ready', 'completed', 'skipped'].includes(st);

  const primary = h('div', { class: 'row primary-row' });
  const submit = h('button', { class: 'btn primary', id: 'btn-submit', disabled: S.busy || evaluating }, strict ? 'Nộp (chấm sau mock)' : 'Nộp bài');
  submit.addEventListener('click', onSubmit);
  const hintBtn = h('button', { class: 'btn', id: 'btn-hint', disabled: strict || hintsUsed >= 3 || S.busy }, hintsUsed >= 3 ? 'Đã mở hết gợi ý' : `Gợi ý (cấp ${hintsUsed + 1}/3)`);
  hintBtn.addEventListener('click', () => onHint(hintsUsed + 1));
  const retry = h('button', { class: 'btn', id: 'btn-retry', disabled: !la || S.busy || evaluating }, 'Làm lại');
  retry.addEventListener('click', onRetry);
  const cont = h('button', { class: 'btn primary', id: 'btn-continue', disabled: !continueReady || S.busy || evaluating }, 'Tiếp tục');
  cont.addEventListener('click', onContinue);
  if (answered && continueReady) primary.append(cont, retry, hintBtn);
  else primary.append(submit, hintBtn, retry, cont);
  el.append(primary);

  const secondary = h('div', { class: 'row secondary-row' });
  if (!done) {
    const skip = h('button', { class: 'btn ghost', disabled: S.busy }, 'Bỏ qua tạm thời');
    skip.addEventListener('click', onSkip);
    secondary.append(skip);
  } else {
    const reopen = h('button', { class: 'btn ghost' }, 'Học lại bước này');
    reopen.addEventListener('click', async () => {
      await guard(async () => {
        await S.backend.action(S.stepId, 'reopen');
        await refreshOverview();
        await openStep(S.stepId);
      });
    });
    secondary.append(reopen);
  }
  if (la && !strict) {
    const sol = h('button', { class: 'btn ghost', disabled: S.busy }, 'Xem lời giải');
    sol.addEventListener('click', onSolution);
    secondary.append(sol);
  }
  if (kindOf(step) === 'code') {
    secondary.append(h('button', { class: 'btn ghost', disabled: true, 'aria-describedby': 'run-note' }, 'Chạy test'));
  }
  if (step.phase === 'mock' && strict && mockOf(step.day)) {
    const help = h('button', { class: 'btn ghost' }, 'Tôi cần trợ giúp');
    help.addEventListener('click', () => mockHelpDialog(step));
    secondary.append(help);
  }
  el.append(secondary);
  if (kindOf(step) === 'code') {
    el.append(h('p', { id: 'run-note', class: 'help' }, 'Chạy test đang tắt: ứng dụng chưa có môi trường chạy Python cô lập an toàn. Phần nhận xét code là "AI review" (đọc code), không phải kết quả chạy test. Bạn có thể tự chạy code trên máy.'));
  }
  if (strict && step.phase === 'mock') el.append(h('p', { class: 'help' }, 'Mock nghiêm túc: không có gợi ý, lời giải hay nhận xét đúng/sai cho đến khi kết thúc mock. Bạn chỉ có thể hỏi làm rõ yêu cầu.'));
}

async function guard(fn) {
  if (S.busy) return;
  S.busy = true;
  if (S.ui.controls?.isConnected) renderControls();
  try {
    await fn();
  } catch (e) {
    if (e.status === 401) {
      toast(e.message);
      renderAuth(true);
      return;
    }
    toast(errMsg(e));
  } finally {
    S.busy = false;
    if (S.ui.controls?.isConnected) renderControls();
  }
}

async function onSubmit() {
  const step = stepById(S.stepId);
  const values = readAnswer();
  const starter = questionOf(step).starter_code || '';
  if (!values.answer_text.trim() && (!values.code.trim() || values.code === starter)) {
    toast('Hãy viết câu trả lời trước khi nộp.');
    return;
  }
  // One submission id per submit intent. It is stored before sending so a
  // refresh or network retry reuses it and can never create a second attempt.
  const pendKey = `bc-pending-submit:${S.user.id}:${S.stepId}`;
  let pending = null;
  try {
    pending = JSON.parse(localStorage.getItem(pendKey) || 'null');
  } catch {
    pending = null;
  }
  const sameContent = pending && pending.answer_text === values.answer_text && pending.code === values.code;
  const submissionId = sameContent ? pending.submission_id : uuid();
  try {
    localStorage.setItem(pendKey, JSON.stringify({ submission_id: submissionId, ...values }));
  } catch {
    /* ignore */
  }
  await guard(async () => {
    await S.autosaver.flush();
    let r;
    for (let attemptNo = 0; ; attemptNo += 1) {
      try {
        r = await S.backend.submit(S.stepId, {
          submission_id: submissionId, variant_id: S.variantId, answer_text: values.answer_text, code: values.code,
          mode: noAiPref() ? 'no_ai' : 'practice',
        });
        break;
      } catch (e) {
        if (e.network && attemptNo < 2) {
          await new Promise((res) => setTimeout(res, 1500 * (attemptNo + 1)));
          continue; // same submission id → idempotent
        }
        throw e;
      }
    }
    try {
      localStorage.removeItem(pendKey);
    } catch {
      /* ignore */
    }
    clearRecovery(S.user.id, S.stepId);
    S.detail = await S.backend.step(S.stepId);
    await refreshOverview();
    if (r.duplicate) toast('Lần nộp này đã được ghi trước đó; không tạo bản trùng.');
    renderFeedback();
    if (r.attempt.review_status === 'submitted' && aiOn()) setTimeout(() => evaluate(r.attempt.id), 0);
  });
}

async function evaluate(attemptId) {
  if (S.evaluating.has(attemptId)) return;
  S.evaluating.add(attemptId);
  S.timer?.hold('ai');
  if (S.ui.controls?.isConnected) {
    renderControls();
    renderFeedback();
  }
  const stepAtStart = S.stepId;
  try {
    const r = await S.backend.evaluate(attemptId);
    if (r.status === 'in_progress') toast('Lần nộp này đang được chấm ở nơi khác; đang chờ kết quả.');
  } catch (e) {
    S.lastError = { attemptId, message: errMsg(e), retryable: e.extra?.retryable !== false };
  } finally {
    S.evaluating.delete(attemptId);
    S.timer?.release('ai');
  }
  if (S.stepId === stepAtStart) {
    S.detail = await S.backend.step(S.stepId).catch(() => S.detail);
    await refreshOverview();
    renderControls();
    renderFeedback();
  }
}

async function onHint(level) {
  await guard(async () => {
    const r = await S.backend.hint(S.stepId, S.variantId || S.stepId, level);
    S.detail.hints = [...(S.detail.hints || []).filter((x) => !(x.variant_id === (S.variantId || S.stepId) && x.level === r.level)), { variant_id: S.variantId || S.stepId, level: r.level, text: r.text }];
    renderHints();
  });
}

function renderHints() {
  const el = clear(S.ui.hints);
  const hints = (S.detail.hints || []).filter((x) => x.variant_id === (S.variantId || S.stepId)).sort((a, b) => a.level - b.level);
  if (!hints.length) return;
  const names = ['Hướng suy nghĩ', 'Cấu trúc dữ liệu / khái niệm', 'Các bước'];
  el.append(h('h2', {}, `Gợi ý đã mở (${hints.length}/3) — được ghi nhận là có hỗ trợ`));
  for (const x of hints) el.append(h('div', { class: 'hint' }, h('strong', {}, `Cấp ${x.level} · ${names[x.level - 1]}: `), x.text));
}

async function onSolution() {
  const ok = await confirmDialog('Xem lời giải đầy đủ?', 'Việc xem lời giải sẽ được ghi nhận. Lần sau bạn nên làm lại bài này với một ví dụ khác (bài sẽ được đưa vào lịch ôn).', 'Xem lời giải');
  if (!ok) return;
  await guard(async () => {
    const r = await S.backend.solution(S.stepId, S.variantId || S.stepId);
    S.detail = await S.backend.step(S.stepId);
    showSolution(r.solution);
  });
}

function showSolution(sol) {
  const body = h('div', {},
    sol.code ? h('pre', { class: 'code-block', tabindex: '0' }, h('code', {}, sol.code)) : null,
    sol.answer_en ? h('div', { lang: 'en', class: 'model-answer' }, h('h3', {}, 'Model answer'), plain(sol.answer_en)) : null,
    sol.explanation_vi ? h('div', {}, h('h3', {}, 'Giải thích'), plain(sol.explanation_vi)) : null,
    h('p', { class: 'help' }, 'Đã ghi nhận việc xem lời giải. Hãy thử lại sau với một ví dụ khác.'));
  openDialog('Lời giải', body);
}

async function onRetry() {
  await guard(async () => {
    await S.backend.action(S.stepId, 'retry');
    S.detail = await S.backend.step(S.stepId);
    await refreshOverview();
    S.lastError = null;
    renderControls();
    renderFeedback();
    (S.ui.code?.textarea || S.ui.text?.textarea)?.focus();
  });
}

async function onSkip() {
  const ok = await confirmDialog('Bỏ qua tạm thời?', 'Bước này được ghi là "bỏ qua", không phải đã đạt. Bản nháp được giữ để bạn quay lại sau.', 'Bỏ qua');
  if (!ok) return;
  await advance('skip');
}

async function onContinue() {
  await advance('continue');
}

async function advance(action) {
  const before = stepById(S.stepId);
  await guard(async () => {
    await S.autosaver.flush();
    const r = await S.backend.action(S.stepId, action);
    await refreshOverview();
    let next = r.progress.current_step_id;
    // If the cursor points elsewhere (e.g. a carried-forward step), go to the
    // next unfinished step after this one instead of jumping back.
    if (next === before.id || !next) {
      next = nextUnfinishedAfter(before.id) || next;
    }
    const nextStep = stepById(next);
    if (before.phase === 'mock' && nextStep && nextStep.phase !== 'mock' && mockOf(before.day)?.status === 'active') {
      await endMock(before.day);
    }
    if (nextStep && nextStep.day !== before.day) {
      showDaySummary(before.day, nextStep);
      return;
    }
    S.busy = false;
    await openStep(next);
  });
}

function nextUnfinishedAfter(stepId) {
  const order = orderedSteps().map((s) => s.id);
  const i = order.indexOf(stepId);
  const done = (id) => ['completed', 'skipped'].includes(stateOf(id)?.status);
  return order.slice(i + 1).find((id) => !done(id)) || null;
}

// ---------------------------------------------------------------------------
// Feedback area (replaced in place, never appended as a transcript)
function renderFeedback() {
  const el = clear(S.ui.feedback);
  const la = latestAttempt();
  const step = stepById(S.stepId);
  if (!la) return;
  const st = S.detail.state?.status;
  if (st === 'retry') {
    el.append(h('p', { class: 'help' }, `Đang làm lại. Lần nộp trước (#${la.attempt_number}) vẫn được giữ trong "Lịch sử & ôn tập".`));
    return;
  }
  const head = h('div', { class: 'fb-head' },
    h('span', { class: 'pill' }, `Lần nộp #${la.attempt_number}`),
    h('span', { class: 'pill' }, MODE_VI[la.mode] || la.mode),
    h('span', { class: `pill rs-${la.review_status}` }, S.evaluating.has(la.id) ? 'Đang chấm…' : REVIEW_STATUS_VI[la.review_status] || la.review_status),
    la.hints_used ? h('span', { class: 'pill warn' }, `${la.hints_used} gợi ý`) : null,
    la.solution_viewed ? h('span', { class: 'pill warn' }, 'Đã xem lời giải') : null);
  el.append(head);

  if (S.evaluating.has(la.id) || la.review_status === 'evaluating') {
    el.append(h('p', { class: 'help' }, 'AI đang đọc câu trả lời. Đồng hồ tạm dừng trong lúc chờ. Bài đã được lưu an toàn.'));
    return;
  }
  if (la.review_status === 'grading_failed' || (S.lastError?.attemptId === la.id && la.review_status !== 'feedback_ready')) {
    const msg = S.lastError?.attemptId === la.id ? S.lastError.message : la.error_message || 'Chấm bài thất bại.';
    const again = h('button', { class: 'btn' }, 'Chấm lại lần nộp này');
    again.addEventListener('click', () => {
      S.lastError = null;
      evaluate(la.id);
    });
    el.append(h('div', { class: 'banner warn' }, h('p', {}, msg), h('p', {}, 'Câu trả lời đã nộp vẫn được giữ nguyên. Bạn có thể chấm lại, hoặc bỏ qua tạm thời.'), again));
    return;
  }
  if (la.review_status === 'submitted' && !aiOn()) {
    el.append(h('p', { class: 'help' }, 'Đã nộp. AI đang tắt nên bài ở trạng thái chờ chấm.'));
  }
  if (la.review_status === 'queued_mock') {
    el.append(h('p', { class: 'help' }, 'Đã ghi nhận câu trả lời. Nhận xét sẽ có sau khi kết thúc mock. Bấm "Tiếp tục" để sang câu tiếp theo.'));
    return;
  }
  if (la.review_status === 'recorded') {
    el.append(h('p', { class: 'help' }, 'Đã ghi nhận. Bước phản tư không chấm điểm.'));
    return;
  }
  if (la.review_status === 'pending_review' || (la.review_status === 'submitted' && !aiOn())) {
    el.append(renderSelfAssess(la));
    if (S.backend.aiAvailable && la.mode === 'no_ai') {
      const ask = h('button', { class: 'btn small' }, 'Nhờ AI chấm lần nộp này');
      ask.addEventListener('click', () => evaluate(la.id));
      el.append(ask);
    }
    return;
  }
  const fb = la.feedback;
  if (la.review_status === 'feedback_ready' && fb) el.append(renderFeedbackCard(fb, step));
}

function renderSelfAssess(la) {
  const box = h('div', { class: 'self-assess' },
    h('p', {}, h('strong', {}, 'Chưa đánh giá. '), 'Không có điểm AI. Bạn có thể tự đánh giá (chỉ để lên lịch ôn, không tạo điểm):'));
  const opts = [['independent', OUTCOME_VI.independent], ['assisted', OUTCOME_VI.assisted], ['attempted', OUTCOME_VI.attempted]];
  const group = h('fieldset', {}, h('legend', { class: 'sr-only' }, 'Tự đánh giá'));
  for (const [v, label] of opts) {
    const id = `sa-${v}`;
    group.append(h('div', { class: 'variant' }, h('input', { type: 'radio', name: 'self', id, value: v, checked: la.self_assessment === v }), h('label', { for: id }, label)));
  }
  const note = h('textarea', { rows: '2', class: 'text-input', 'aria-label': 'Ghi chú lỗi chính (tùy chọn)', placeholder: 'Lỗi chính hoặc điều cần nhớ (tùy chọn)' });
  note.value = la.self_note || '';
  const save = h('button', { class: 'btn small' }, 'Lưu tự đánh giá');
  save.addEventListener('click', async () => {
    const v = group.querySelector('input:checked')?.value;
    if (!v) return toast('Chọn một mức.');
    await guard(async () => {
      await S.backend.selfAssess(la.id, v, note.value);
      S.detail = await S.backend.step(S.stepId);
      await refreshOverview();
      toast('Đã lưu tự đánh giá.');
      renderFeedback();
    });
  });
  box.append(group, note, save);
  return box;
}

function renderFeedbackCard(fb, step) {
  const body = fb.body || {};
  const card = h('article', { class: `fb-card v-${fb.verdict}`, 'aria-label': 'Nhận xét' });
  card.append(
    h('div', { class: 'fb-verdict' },
      h('span', { class: `verdict v-${fb.verdict}` }, VERDICT_VI[fb.verdict]),
      h('span', { class: 'outcome' }, OUTCOME_VI[fb.outcome] || ''),
      fb.imported ? h('span', { class: 'pill' }, 'Nhập từ bản sao lưu') : null),
  );
  if (body.explanation_vi) card.append(h('section', {}, h('h3', {}, 'Nhận xét'), plain(body.explanation_vi)));
  if (body.correction_vi) card.append(h('section', {}, h('h3', {}, 'Sửa quan trọng nhất'), plain(body.correction_vi)));
  if (body.code_review_vi) card.append(h('section', {}, h('h3', {}, 'AI code review (đọc code, không chạy test)'), plain(body.code_review_vi)));
  if (body.english_improvement_en) {
    card.append(h('section', { class: 'english' }, h('h3', {}, 'Cách nói tiếng Anh gọn hơn'), h('blockquote', { lang: 'en' }, body.english_improvement_en), body.english_note_vi ? h('p', { class: 'help' }, body.english_note_vi) : null));
  }
  if (Array.isArray(body.criteria) && body.criteria.length) {
    const rows = body.criteria.map((c) => h('tr', {},
      h('th', { scope: 'row' }, c.label_vi),
      h('td', {}, c.score === null || c.score === undefined ? 'Chưa đánh giá' : `${c.score}/${c.max}`),
      h('td', {}, c.rationale_vi || '')));
    card.append(h('details', { class: 'criteria' }, h('summary', {}, 'Điểm theo tiêu chí (theo dõi nội bộ, không phải xác suất đỗ)'),
      h('div', { class: 'table-wrap', tabindex: '0' }, h('table', {}, h('tbody', {}, rows)))));
  }
  if (body.next_action) card.append(h('p', { class: 'next' }, h('strong', {}, 'Gợi ý bước tiếp: '), NEXT_ACTION_VI[body.next_action] || ''));
  card.append(h('p', { class: 'tiny' }, `${fb.provider} · ${fb.model} · ${fb.rubric_version}`));
  return card;
}

// ---------------------------------------------------------------------------
// Mock mode
function renderMockPanel(step) {
  const day = dayOf(step.day);
  const m = mockOf(step.day);
  const box = h('div', { class: 'mock-panel' });
  if (step.phase === 'repair') {
    if (m?.status !== 'ended') box.append(h('p', { class: 'help' }, 'Phần chữa bài dùng nhận xét của buổi mock. Hãy làm và kết thúc mock trước.'));
    else box.append(h('button', { class: 'btn small', onclick: () => showMockResults(step.day) }, 'Xem kết quả mock'));
    return box;
  }
  if (!m) {
    box.append(
      h('p', {}, h('strong', {}, `Mock ${day.day === 13 ? 'Software Engineer' : 'AI Engineer'} — 30 phút, bằng tiếng Anh. `), 'Một câu mỗi lần. Không có gợi ý, lời giải hay nhận xét đúng/sai cho đến cuối buổi.'),
      h('button', {
        class: 'btn primary',
        onclick: () => guard(async () => {
          await S.backend.mock(step.day, 'start');
          await refreshOverview();
          if (!S.timer.session || S.timer.session.ended) await S.timer.start(step.day);
          else if (!S.timer.running) S.timer.resume();
          S.busy = false;
          await openStep(S.stepId);
        }),
      }, 'Bắt đầu mock'));
    return box;
  }
  if (m.status === 'active') {
    box.append(h('p', {}, h('strong', {}, m.mode === 'strict' ? 'Đang trong mock nghiêm túc.' : 'Đã chuyển sang luyện tập có hướng dẫn (ghi nhận có hỗ trợ).')));
    if (S.backend.aiAvailable) box.append(renderClarify(step));
    box.append(h('button', { class: 'btn small', onclick: () => endMock(step.day, true) }, 'Kết thúc mock và xem nhận xét'));
  } else {
    box.append(h('p', {}, 'Buổi mock đã kết thúc.'), h('button', { class: 'btn small', onclick: () => showMockResults(step.day) }, 'Xem kết quả mock'));
  }
  return box;
}

function renderClarify(step) {
  const input = h('input', { type: 'text', id: 'clarify-q', maxlength: '600', lang: 'en', placeholder: 'e.g. Can the list be empty?' });
  const out = h('p', { class: 'clarify-answer', lang: 'en', 'aria-live': 'polite' });
  const btn = h('button', { class: 'btn small', type: 'submit' }, 'Hỏi');
  const form = h('form', { class: 'clarify' }, h('label', { for: 'clarify-q' }, 'Hỏi làm rõ yêu cầu (chỉ về đề bài)'), h('div', { class: 'row' }, input, btn), out);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!input.value.trim()) return;
    btn.disabled = true;
    S.timer.hold('ai');
    try {
      const r = await S.backend.clarify(step.id, input.value);
      out.textContent = r.answer_en;
    } catch (err) {
      out.textContent = errMsg(err);
    } finally {
      S.timer.release('ai');
      btn.disabled = false;
    }
  });
  return form;
}

function mockHelpDialog(step) {
  const body = h('div', {},
    h('p', {}, 'Trong mock nghiêm túc không có gợi ý. Bạn muốn làm gì?'),
    h('ul', {}, h('li', {}, 'Tiếp tục mock: giữ điều kiện phỏng vấn thật; bạn có thể nói giả định của mình và làm tiếp.'),
      h('li', {}, 'Chuyển sang luyện tập có hướng dẫn: mở gợi ý; các câu từ giờ được ghi là "có hỗ trợ", không báo cáo như làm độc lập.')));
  openDialog('Cần trợ giúp?', body, [
    { label: 'Tiếp tục mock', primary: true },
    {
      label: 'Chuyển sang luyện tập có hướng dẫn',
      onClick: () => guard(async () => {
        await S.backend.mock(step.day, 'switch_assisted');
        await refreshOverview();
        S.busy = false;
        await openStep(S.stepId);
        toast('Đã chuyển sang luyện tập có hướng dẫn. Từ giờ bài được ghi là có hỗ trợ.');
      }),
    },
  ]);
}

async function endMock(day, ask = false) {
  if (ask) {
    const ok = await confirmDialog('Kết thúc mock?', 'Các câu đã nộp được giữ nguyên. Câu chưa nộp sẽ không được chấm. Sau đó nhận xét sẽ được tạo cho từng câu đã nộp.', 'Kết thúc mock');
    if (!ok) return;
  }
  await S.autosaver.flush();
  await S.backend.mock(day, 'end');
  S.timer.pause();
  await refreshOverview();
  // Grade every queued attempt of this mock, one by one.
  if (aiOn()) {
    const steps = stepsOfDay(day).filter((s) => s.phase === 'mock');
    let n = 0;
    for (const s of steps) {
      const d = await S.backend.step(s.id).catch(() => null);
      const a = d?.attempts?.[0];
      if (a && ['queued_mock', 'submitted', 'grading_failed'].includes(a.review_status)) {
        n += 1;
        toast(`Đang chấm câu mock ${n}…`);
        await S.backend.evaluate(a.id).catch((e) => toast(errMsg(e)));
      }
    }
  }
  await refreshOverview();
  showMockResults(day);
  if (S.stepId) await openStep(S.stepId, { focus: false });
}

async function showMockResults(day) {
  const steps = stepsOfDay(day).filter((s) => s.phase === 'mock');
  const latest = {};
  const rows = [];
  for (const s of steps) {
    const d = await S.backend.step(s.id).catch(() => null);
    const a = d?.attempts?.[0];
    if (a?.feedback) latest[s.id] = { scores: a.feedback.scores, verdict: a.feedback.verdict };
    rows.push(h('div', { class: 'mock-row' },
      h('h3', {}, s.title_vi),
      a ? h('p', { class: 'help' }, `${MODE_VI[a.mode]} · ${REVIEW_STATUS_VI[a.review_status]}`) : h('p', { class: 'help' }, 'Không nộp câu này.'),
      a?.feedback ? renderFeedbackCard(a.feedback, s) : null));
  }
  const sum = dailySummary(S.c, day, latest);
  const rubric = S.c.rubrics[sum.rubric];
  const table = h('table', {}, h('tbody', {}, rubric.criteria.map((c) => h('tr', {}, h('th', { scope: 'row' }, c.label_vi), h('td', {}, sum.criteria[c.id] === null ? 'Chưa đánh giá' : `${sum.criteria[c.id]}/${c.max}`)))));
  const m = mockOf(day);
  openDialog(`Kết quả mock Day ${day}`, h('div', {},
    m?.mode === 'assisted' ? h('p', { class: 'banner warn' }, 'Buổi này đã chuyển sang luyện tập có hướng dẫn nên không phải lần làm độc lập.') : null,
    h('p', {}, h('strong', {}, 'Tổng mô phỏng: '), sum.total === null ? 'Chưa đánh giá đủ mọi tiêu chí' : `${sum.total}/${sum.max}`),
    h('p', { class: 'help' }, 'Đây là điểm luyện tập mô phỏng, không phải dự đoán quyết định tuyển dụng thật.'),
    h('div', { class: 'table-wrap', tabindex: '0' }, table),
    rows));
}

// ---------------------------------------------------------------------------
// Day summary & session end
function showDaySummary(day, nextStep) {
  if (S.c.reading_only) return showReadingDaySummary(day, nextStep);
  const latest = latestScores();
  const sum = dailySummary(S.c, day, latest);
  const t = S.timer;
  const planned = dayOf(day).phase_budget;
  const phaseRows = Object.entries(planned).map(([ph, min]) => h('tr', {}, h('th', { scope: 'row' }, PHASE_VI[ph]), h('td', {}, `${min} phút`), h('td', {}, t?.session ? fmtMinutes(t.phaseMs(ph)) : '—')));
  const body = h('div', {},
    h('p', {}, `Đã đi hết các bước của Day ${day}. Hoàn thành bước không đồng nghĩa với đã thành thạo.`),
    h('div', { class: 'table-wrap', tabindex: '0' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Phase'), h('th', {}, 'Kế hoạch'), h('th', {}, 'Thực tế (buổi này)'))), h('tbody', {}, phaseRows))),
    renderScoreSummary(sum),
    h('p', { class: 'help' }, dayOf(day).review.exit_ticket_vi));
  openDialog(`Tổng kết Day ${day}`, body, [
    { label: `Sang Day ${nextStep.day}`, primary: true, onClick: () => openStep(nextStep.id) },
    { label: 'Kết thúc buổi học', onClick: async () => { await endSessionNow(); await openStep(nextStep.id, { focus: false }); } },
  ]);
}

function showReadingDaySummary(day, nextStep) {
  const t = S.timer;
  const d = dayOf(day);
  const read = (st) => stateOf(st.id)?.status === 'completed';
  const daySteps = stepsOfDay(day);
  const readCount = daySteps.filter(read).length;
  const allRead = S.c.steps.every(read);
  const phaseRows = daySteps.map((st) => h('tr', {},
    h('th', { scope: 'row' }, `${read(st) ? '✓ ' : ''}${PHASE_VI[st.phase]}: ${st.title_vi}`),
    h('td', {}, `${st.minutes} phút`),
    h('td', {}, t?.session ? fmtMinutes(t.phaseMs(st.phase)) : '—')));
  const body = h('div', {},
    h('p', {}, readCount === daySteps.length
      ? `Đã học xong ${readCount}/${daySteps.length} bài của Day ${day}.`
      : `Đã học ${readCount}/${daySteps.length} bài của Day ${day}. Bài chưa học vẫn mở lại được từ thanh bước hoặc mục Lộ trình.`),
    h('div', { class: 'table-wrap', tabindex: '0' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Bài'), h('th', {}, 'Kế hoạch'), h('th', {}, 'Thực tế (buổi này)'))), h('tbody', {}, phaseRows))),
    d.leetcode ? h('p', {}, 'Tự luyện: làm lại ', h('a', { href: d.leetcode.url, target: '_blank', rel: 'noopener noreferrer' }, `LeetCode ${d.leetcode.id}. ${d.leetcode.title} ↗`), ' mà không nhìn lời giải, rồi nói to cách làm và Big O bằng tiếng Anh.') : null);
  const actions = nextStep
    ? [
      { label: `Sang Day ${nextStep.day}`, primary: true },
      { label: 'Kết thúc buổi học', onClick: endSessionNow },
    ]
    : [{ label: 'Đóng', primary: true }];
  openDialog(allRead ? 'Đã học xong cả 14 ngày' : `Xong Day ${day}`, body, actions);
}

function latestScores() {
  const out = {};
  for (const s of S.overview?.attempt_summary || []) if (s.latest_scores) out[s.step_id] = { scores: s.latest_scores, verdict: s.latest_verdict };
  return out;
}

function renderScoreSummary(sum) {
  if (sum.kind === 'mock') {
    return h('p', {}, h('strong', {}, 'Tổng mock: '), sum.total === null ? 'Chưa đánh giá đủ' : `${sum.total}/${sum.max}`);
  }
  const rows = Object.entries(sum.sections).map(([id, v]) => h('tr', {}, h('th', { scope: 'row' }, S.c.rubrics[id].label_vi), h('td', {}, v ? `${v.score}/${v.max}` : 'Chưa đánh giá')));
  return h('div', {},
    h('div', { class: 'table-wrap', tabindex: '0' }, h('table', {}, h('tbody', {}, rows))),
    h('p', {}, h('strong', {}, 'Tổng ngày: '), sum.total === null ? `Chưa đánh giá (cần chấm đủ cả ${Object.keys(sum.sections).length} phần)` : `${sum.total}/${sum.max}`),
    h('p', { class: 'help' }, 'Điểm chỉ để theo dõi nội bộ, không phải xác suất đỗ phỏng vấn.'));
}

async function endSessionNow() {
  if (!S.timer?.session) return;
  const day = S.timer.session.day;
  const planned = dayOf(day).phase_budget;
  const summary = {
    planned_minutes: 60,
    actual_active_ms: Math.round(S.timer.elapsedMs),
    phase_planned_minutes: planned,
    phase_actual_ms: Object.fromEntries(Object.keys(planned).map((p) => [p, Math.round(S.timer.phaseMs(p))])),
    cursor_step_id: S.overview?.progress?.current_step_id,
    ended_at: new Date().toISOString(),
  };
  await S.timer.end(summary);
  toast(`Đã lưu buổi học: ${fmtMinutes(summary.actual_active_ms)} học tích cực / 60 phút kế hoạch.`);
}

async function endSessionDialog() {
  const ok = await confirmDialog('Kết thúc buổi học?', `Thời gian học tích cực: ${fmtClock(S.timer.elapsedMs)} (kế hoạch 60 phút). Bài đang làm được giữ nguyên; lần sau mở ứng dụng sẽ quay lại đúng bước.`, 'Kết thúc buổi');
  if (ok) await endSessionNow();
}

function showPhaseCheckpoint(step, used, budget, mockDay) {
  const phaseName = PHASE_VI[step.phase];
  const body = h('div', {},
    h('p', {}, `Đã dùng ${fmtMinutes(used)} cho ${phaseName} (kế hoạch ${fmtMinutes(budget)}).`),
    h('p', {}, step.lesson_only
      ? 'Bạn có thể đọc nốt bài này, hoặc chuyển sang phần tiếp theo và quay lại đọc sau.'
      : mockDay && step.phase === 'mock'
        ? 'Hết thời gian mock 30 phút. Bạn có thể kết thúc mock để xem nhận xét; câu đang làm vẫn được giữ.'
        : 'Bài đang làm được giữ nguyên, không lộ lời giải. Bạn có thể làm nốt lần nộp này, hoặc lưu lại và chuyển sang phần tiếp theo — bài sẽ được mang sang lần học sau.'));
  const actions = [{ label: step.lesson_only ? 'Đọc nốt' : 'Làm nốt', primary: true }];
  if (mockDay && step.phase === 'mock') actions.push({ label: 'Kết thúc mock', onClick: () => endMock(step.day) });
  else {
    const next = stepsOfDay(step.day).find((s) => s.order > step.order && s.phase !== step.phase);
    if (next) actions.push({ label: step.lesson_only ? `Chuyển sang ${PHASE_VI[next.phase]}` : `Lưu và chuyển sang ${PHASE_VI[next.phase]}`, onClick: async () => { await S.autosaver.flush(); await openStep(next.id); } });
  }
  openDialog('Hết thời lượng phần này', body, actions);
}

// ---------------------------------------------------------------------------
// Conflict resolution (another device saved a newer draft)
function showConflict({ server, local }) {
  const show = (v) => h('pre', { class: 'code-block small', tabindex: '0' }, h('code', {}, [v?.code, v?.answer_text].filter(Boolean).join('\n\n— — —\n\n') || '(trống)'));
  const body = h('div', {},
    h('p', {}, 'Bản nháp trên máy chủ đã được sửa ở nơi khác sau lần lưu gần nhất của trang này. Chọn bản muốn giữ; bản còn lại vẫn được giữ trong bộ nhớ trình duyệt này để không mất.'),
    h('h3', {}, `Bản trên máy chủ (lưu ${fmtDateTime(server?.updated_at)})`), show(server),
    h('h3', {}, 'Bản trên trang này'), show(local));
  openDialog('Có hai phiên bản bản nháp', body, [
    {
      label: 'Dùng bản trên máy chủ',
      onClick: () => {
        try {
          localStorage.setItem(`bc-conflict-backup:${S.user.id}:${S.stepId}:${Date.now()}`, JSON.stringify(local));
        } catch { /* ignore */ }
        clearRecovery(S.user.id, S.stepId);
        S.autosaver.setRevision(server.revision);
        if (S.ui.code) S.ui.code.value = server.code || '';
        if (S.ui.text) S.ui.text.value = server.answer_text || '';
        S.autosaver.attach({ stepId: S.stepId, variantId: S.variantId, revision: server.revision, read: readAnswer });
        renderSaveStatus('saved');
      },
    },
    {
      label: 'Giữ bản trên trang này',
      primary: true,
      onClick: async () => {
        try {
          localStorage.setItem(`bc-conflict-backup:${S.user.id}:${S.stepId}:${Date.now()}`, JSON.stringify(server));
        } catch { /* ignore */ }
        if (S.ui.code && local.code !== undefined) S.ui.code.value = local.code;
        if (S.ui.text && local.answer_text !== undefined) S.ui.text.value = local.answer_text;
        S.autosaver.setRevision(server.revision);
        await S.autosaver.flush({ force: true });
      },
    },
  ]);
}

// ---------------------------------------------------------------------------
// Drawer and dialogs
function openLesson(step) {
  const root = clear($('drawer-root'));
  const close = () => {
    clear(root);
    $('step-title')?.focus();
  };
  const panel = h('aside', { class: 'drawer', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'lesson-title' },
    h('div', { class: 'drawer-head' }, h('h2', { id: 'lesson-title' }, `Lý thuyết: ${step.lesson_ref && !step.lesson_first ? stepById(step.lesson_ref)?.title_vi || step.title_vi : step.title_vi}`), h('button', { class: 'btn ghost', onclick: close }, 'Đóng')),
    step.topics?.length ? h('p', { class: 'help' }, `Chủ đề: ${step.topics.join(', ')}`) : null,
    step.focus_vi ? h('p', { class: 'note' }, step.focus_vi) : null,
    md(lessonTextFor(step)),
    step.sources?.length ? h('div', {}, h('h3', {}, 'Tra cứu chính thức'), h('ul', {}, step.sources.map((s) => h('li', {}, h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer' }, s.title))))) : null);
  const backdrop = h('div', { class: 'backdrop', onclick: close });
  root.append(backdrop, panel);
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });
  panel.querySelector('button')?.focus();
}

function openDialog(title, body, actions = [{ label: 'Đóng', primary: true }]) {
  const root = $('dialog-root');
  const dlg = h('dialog', { class: 'dialog', 'aria-labelledby': 'dlg-title' });
  const foot = h('div', { class: 'dialog-actions' });
  for (const a of actions) {
    const b = h('button', { class: `btn ${a.primary ? 'primary' : ''}` }, a.label);
    b.addEventListener('click', async () => {
      dlg.close();
      dlg.remove();
      await a.onClick?.();
    });
    foot.append(b);
  }
  dlg.append(h('div', { class: 'dialog-head' }, h('h2', { id: 'dlg-title' }, title)), h('div', { class: 'dialog-body' }, body), foot);
  dlg.addEventListener('close', () => dlg.remove());
  root.append(dlg);
  dlg.showModal();
  return dlg;
}

function confirmDialog(title, text, okLabel) {
  return new Promise((resolve) => {
    openDialog(title, h('p', {}, text), [
      { label: 'Hủy', onClick: () => resolve(false) },
      { label: okLabel, primary: true, onClick: () => resolve(true) },
    ]).addEventListener('cancel', () => resolve(false));
  });
}

// ---------------------------------------------------------------------------
// Panels: progress, history, settings
function openProgress() {
  const cursor = S.overview?.progress?.current_step_id;
  const latest = latestScores();
  const body = h('div', { class: 'progress' },
    h('p', { class: 'help' }, S.c.reading_only
      ? 'Mỗi ngày 3 bài đọc: Thuật toán (kèm 1 ví dụ LeetCode Easy), AI, SE. Mở một bài để đọc; bài chỉ được tính là đã học khi bạn bấm “Đã học xong”. Vị trí đang học được đánh dấu ★.'
      : 'Mở một bước để xem hoặc làm không đánh dấu bước đó là hoàn thành hay thành thạo. Vị trí đang học được đánh dấu ★.'));
  for (const d of S.c.days) {
    const sum = dailySummary(S.c, d.day, latest);
    const steps = stepsOfDay(d.day);
    const doneCount = steps.filter((s) => (S.c.reading_only ? ['completed'] : ['completed', 'skipped']).includes(stateOf(s.id)?.status)).length;
    const list = h('ol', { class: 'step-list' });
    for (const s of steps) {
      const st = stateOf(s.id);
      const sm = summaryOf(s.id);
      const outcome = S.c.reading_only ? null : sm?.latest_outcome && !String(sm.latest_outcome).startsWith('self:') ? OUTCOME_VI[sm.latest_outcome] : sm?.latest_outcome ? `Tự đánh giá: ${OUTCOME_VI[sm.latest_outcome.slice(5)]}` : sm ? REVIEW_STATUS_VI[sm.latest_review_status] : 'Chưa làm';
      const btn = h('button', { class: 'linkish' }, `${s.id === cursor ? '★ ' : ''}${PHASE_VI[s.phase]} · ${s.title_vi}`);
      btn.addEventListener('click', () => {
        document.querySelector('dialog')?.close();
        openStep(s.id);
      });
      list.append(h('li', { class: s.id === cursor ? 'cursor' : '' }, btn, h('span', { class: 'muted' }, ` — ${st ? STATUS_VI[st.status] : 'Chưa mở'}${outcome ? ` · ${outcome}` : ''}`)));
    }
    body.append(h('details', { class: 'day-block', open: steps.some((s) => s.id === cursor) },
      h('summary', {}, h('strong', {}, `Day ${d.day}: ${d.title}`), h('span', { class: 'muted' }, S.c.reading_only ? ` — ${doneCount}/${steps.length} bài đã học` : ` — ${doneCount}/${steps.length} bước · ${sum.total === null ? 'tổng: chưa đánh giá' : `tổng ${sum.total}/${sum.max}`}`)),
      h('p', { class: 'help' }, d.goal_vi),
      d.leetcode && S.c.reading_only ? h('p', { class: 'help' }, 'Ví dụ LeetCode: ', h('a', { href: d.leetcode.url, target: '_blank', rel: 'noopener noreferrer' }, `${d.leetcode.id}. ${d.leetcode.title} (Easy) ↗`)) : null,
      list,
      S.c.reading_only ? null : renderScoreSummary(sum)));
  }
  openDialog('Lộ trình 14 ngày', body);
}

async function openHistory() {
  const step = stepById(S.stepId);
  const attempts = S.detail?.attempts || [];
  const list = h('div', {});
  if (!attempts.length) list.append(h('p', { class: 'help' }, 'Chưa có lần nộp nào cho bước này.'));
  for (const a of attempts) {
    list.append(h('details', { class: 'attempt' },
      h('summary', {}, `#${a.attempt_number} · ${fmtDateTime(a.created_at)} · ${MODE_VI[a.mode]} · ${REVIEW_STATUS_VI[a.review_status] || a.review_status}${a.hints_used ? ` · ${a.hints_used} gợi ý` : ''}${a.solution_viewed ? ' · đã xem lời giải' : ''}${a.imported ? ' · nhập từ sao lưu' : ''}`),
      a.code ? h('pre', { class: 'code-block small', tabindex: '0' }, h('code', {}, a.code)) : null,
      a.answer_text ? h('blockquote', { lang: 'en' }, a.answer_text) : null,
      a.self_assessment ? h('p', { class: 'help' }, `Tự đánh giá: ${OUTCOME_VI[a.self_assessment]}${a.self_note ? ` — ${a.self_note}` : ''}`) : null,
      a.feedback ? renderFeedbackCard(a.feedback, step) : null));
  }
  const reviews = h('div', {});
  const items = S.overview?.review_items || [];
  if (!items.length) reviews.append(h('p', { class: 'help' }, 'Chưa có mục ôn nào từ lỗi hoặc gợi ý thực tế.'));
  else {
    reviews.append(h('ul', {}, items.map((r) => {
      const st = stepById(r.topic_id);
      return h('li', {}, `Day học ${r.due_day}: ${st ? st.title_vi : r.topic_id} — ${REASON_VI[r.reason] || r.reason}${r.status === 'failed' ? ' (lần ôn trước chưa nhớ)' : ''}. `, h('span', { class: 'muted' }, r.evidence));
    })));
    reviews.append(h('p', { class: 'help' }, 'Lịch ôn sau 1, 3 và 7 ngày học, chỉ dựa trên lỗi, gợi ý hoặc lời giải đã dùng thật. Mỗi buổi ôn tối đa 2 mục trong 3 phút đầu.'));
  }
  const sessions = (S.overview?.sessions || []).slice(0, 10);
  const sess = h('ul', {}, sessions.map((s) => h('li', {}, `${fmtDateTime(s.started_at)} · Day ${s.day} · ${fmtMinutes(Number(s.active_ms))} học tích cực / 60 phút kế hoạch${s.ended_at ? '' : ' (chưa kết thúc)'}`)));
  if (S.c.reading_only) {
    openDialog('Lịch sử học', h('div', {},
      h('h3', {}, 'Các buổi học gần đây'), sessions.length ? sess : h('p', { class: 'help' }, 'Chưa có buổi học nào được bấm giờ. Bấm “Bắt đầu” trên thanh trên cùng để tính giờ.')));
    return;
  }
  openDialog('Lịch sử & ôn tập', h('div', {},
    h('h3', {}, `Các lần nộp: ${step.title_vi}`), list,
    h('h3', {}, 'Mục cần ôn (đến hạn hoặc chưa nhớ)'), reviews,
    h('h3', {}, 'Các buổi học gần đây'), sessions.length ? sess : h('p', { class: 'help' }, 'Chưa có buổi học nào được bấm giờ.')));
}

function openSettings() {
  const caps = S.caps;
  const ai = caps.ai;
  const status = h('ul', { class: 'caps' },
    h('li', {}, h('strong', {}, 'Lưu trữ & đồng bộ: '), caps.storage === 'supabase' ? 'Supabase (đồng bộ theo tài khoản)' : caps.storage === 'dev_postgres' ? 'Postgres local (chế độ phát triển)' : 'Chưa cấu hình — chỉ lưu trên trình duyệt này'),
    h('li', {}, h('strong', {}, 'Tài khoản: '), S.user?.email || '—'),
    S.c.reading_only ? null : h('li', {}, h('strong', {}, 'AI chấm bài: '), ai.configured ? `${ai.provider} · ${ai.model} (đã cấu hình, chưa kiểm tra kết nối)` : 'Chưa cấu hình — chế độ tự học, không có điểm AI'),
    S.c.reading_only ? null : h('li', {}, h('strong', {}, 'Chạy Python: '), 'Tắt — chưa có môi trường thực thi cô lập an toàn; nhận xét code là AI review.'));
  const checkOut = h('p', { class: 'help', 'aria-live': 'polite' });
  const check = h('button', { class: 'btn small', disabled: !ai.configured }, 'Kiểm tra kết nối AI (gọi thật)');
  check.addEventListener('click', async () => {
    check.disabled = true;
    checkOut.textContent = 'Đang kiểm tra…';
    try {
      const r = await S.backend.checkAi();
      checkOut.textContent = `Kết nối thành công. Mô hình khả dụng: ${r.model}.`;
    } catch (e) {
      checkOut.textContent = `Không thành công: ${errMsg(e)}`;
    } finally {
      check.disabled = false;
    }
  });
  const noAi = h('input', { type: 'checkbox', id: 'pref-no-ai', checked: noAiPref(), disabled: !S.backend.aiAvailable });
  noAi.addEventListener('change', () => {
    localStorage.setItem('bc-no-ai', noAi.checked ? '1' : '0');
    toast(noAi.checked ? 'Lần nộp tiếp theo sẽ ở trạng thái chờ chấm, bạn tự đánh giá.' : 'AI sẽ chấm các lần nộp tiếp theo.');
  });
  const exportBtn = h('button', { class: 'btn small' }, 'Xuất tiến độ (JSON)');
  exportBtn.addEventListener('click', async () => {
    try {
      const doc = await S.backend.exportData();
      const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
      const a = h('a', { href: URL.createObjectURL(blob), download: `bootcamp-progress-${new Date().toISOString().slice(0, 10)}.json` });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch (e) {
      toast(errMsg(e));
    }
  });
  const fileIn = h('input', { type: 'file', accept: 'application/json,.json', id: 'import-file' });
  const importOut = h('p', { class: 'help', 'aria-live': 'polite' });
  fileIn.addEventListener('change', async () => {
    const f = fileIn.files?.[0];
    if (!f) return;
    if (f.size > 4 * 1024 * 1024) {
      importOut.textContent = 'File quá lớn (tối đa 4 MB).';
      return;
    }
    try {
      const doc = JSON.parse(await f.text());
      const r = await S.backend.importData(doc);
      importOut.textContent = `Đã nhập: ${r.imported.attempts ?? 0} lần nộp${r.imported.drafts !== undefined ? `, ${r.imported.drafts} bản nháp` : ''}. Bản ghi trùng được bỏ qua; dữ liệu nhập được gắn nhãn "nhập từ sao lưu".`;
      await refreshOverview();
    } catch (e) {
      importOut.textContent = e instanceof SyntaxError ? 'File không phải JSON hợp lệ.' : errMsg(e);
    }
  });
  const signOut = h('button', { class: 'btn small ghost' }, 'Đăng xuất');
  signOut.addEventListener('click', async () => {
    await S.autosaver?.flush().catch(() => {});
    await S.timer?.heartbeat().catch(() => {});
    await S.backend.signOut().catch(() => {});
    location.reload();
  });
  openDialog('Cài đặt & trạng thái', h('div', {},
    h('h3', {}, 'Kết nối'), status, S.c.reading_only ? null : check, S.c.reading_only ? null : checkOut,
    caps.problems?.length ? h('p', { class: 'banner warn' }, caps.problems.join(' ')) : null,
    S.c.reading_only ? null : h('h3', {}, 'Cách học'),
    S.c.reading_only ? null : h('div', { class: 'variant' }, noAi, h('label', { for: 'pref-no-ai' }, 'Tự học không dùng AI (bài nộp ở trạng thái chờ chấm)')),
    h('h3', {}, 'Sao lưu tiến độ'),
    h('p', { class: 'help' }, S.backend.kind === 'local'
      ? 'Dữ liệu chỉ nằm trong trình duyệt này. Xuất file thường xuyên; có thể nhập file này vào tài khoản Supabase sau khi cấu hình.'
      : 'Dữ liệu được lưu trong Supabase theo tài khoản. File xuất là bản sao lưu của riêng bạn (schema_version 1).'),
    h('div', { class: 'row' }, exportBtn, h('label', { for: 'import-file', class: 'btn small' }, 'Nhập từ file'), fileIn), importOut,
    S.backend.kind === 'cloud' ? h('div', {}, h('h3', {}, 'Tài khoản'), signOut) : null,
    S.c.reading_only ? null : h('h3', {}, 'Phím tắt trong trình soạn code'),
    S.c.reading_only ? null : h('p', { class: 'help' }, 'Tab: thụt lề · Shift+Tab: bỏ thụt lề · Esc rồi Tab: rời trình soạn thảo.')));
}

boot();
