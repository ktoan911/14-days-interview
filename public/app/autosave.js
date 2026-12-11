// Debounced autosave with visible status, a local recovery copy for temporary
// connection loss, and revision-checked conflict handling.

const RECOVERY_PREFIX = 'bc-recovery:';

export function recoveryKey(userKey, stepId) {
  return `${RECOVERY_PREFIX}${userKey}:${stepId}`;
}
export function readRecovery(userKey, stepId) {
  try {
    return JSON.parse(localStorage.getItem(recoveryKey(userKey, stepId)) || 'null');
  } catch {
    return null;
  }
}
function writeRecovery(userKey, stepId, data) {
  try {
    localStorage.setItem(recoveryKey(userKey, stepId), JSON.stringify(data));
  } catch {
    /* storage full or blocked: server save still proceeds */
  }
}
export function clearRecovery(userKey, stepId) {
  try {
    localStorage.removeItem(recoveryKey(userKey, stepId));
  } catch {
    /* ignore */
  }
}

export class Autosaver {
  constructor({ backend, userKey, clientId, onStatus, onConflict, delay = 900 }) {
    this.backend = backend;
    this.userKey = userKey;
    this.clientId = clientId;
    this.onStatus = onStatus;
    this.onConflict = onConflict;
    this.delay = delay;
    this.timer = null;
    this.retryTimer = null;
    this.retryDelay = 4000;
    this.inflight = null;
    this.pending = false;
    this.target = null;
    window.addEventListener('online', () => this.flush());
  }

  attach({ stepId, variantId, revision, read }) {
    this.target = { stepId, variantId, revision: revision || 0, read, lastSaved: JSON.stringify(read()) };
    this.setStatus('idle');
  }
  setVariant(variantId) {
    if (this.target) this.target.variantId = variantId;
  }
  setRevision(rev) {
    if (this.target) this.target.revision = rev;
  }
  setStatus(s, detail) {
    this.status = s;
    this.onStatus?.(s, detail);
  }

  changed() {
    if (!this.target) return;
    const values = this.target.read();
    writeRecovery(this.userKey, this.target.stepId, {
      ...values, variant_id: this.target.variantId, base_revision: this.target.revision, saved_at: Date.now(), synced: false,
    });
    this.pending = true;
    this.setStatus('dirty');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), this.delay);
  }

  async flush({ force = false } = {}) {
    clearTimeout(this.timer);
    clearTimeout(this.retryTimer);
    if (!this.target) return;
    if (this.inflight) {
      await this.inflight.catch(() => {});
      if (!this.pending && !force) return;
    }
    const t = this.target;
    const values = t.read();
    const snapshot = JSON.stringify(values);
    if (!force && !this.pending && snapshot === t.lastSaved) return;
    this.pending = false;
    this.setStatus('saving');
    this.inflight = (async () => {
      try {
        const r = await this.backend.saveDraft(t.stepId, {
          variant_id: t.variantId, answer_text: values.answer_text, code: values.code,
          base_revision: t.revision, client_id: this.clientId, force,
        });
        if (this.target !== t) return;
        if (r.status === 'conflict') {
          this.setStatus('conflict');
          this.onConflict?.({ server: r.server, local: values });
          return;
        }
        t.revision = r.draft.revision;
        t.lastSaved = snapshot;
        this.retryDelay = 4000;
        if (JSON.stringify(t.read()) === snapshot) {
          writeRecovery(this.userKey, t.stepId, { ...values, variant_id: t.variantId, base_revision: t.revision, saved_at: Date.now(), synced: true });
          this.setStatus('saved', r.draft.updated_at);
        } else {
          this.pending = true;
          this.changed();
        }
      } catch (e) {
        this.pending = true;
        if (e.network || e.status >= 500 || e.status === 429) {
          this.setStatus(e.network ? 'offline' : 'error', e.message);
          this.retryTimer = setTimeout(() => this.flush(), this.retryDelay);
          this.retryDelay = Math.min(60000, this.retryDelay * 2);
        } else if (e.status === 401) {
          this.setStatus('auth', e.message);
        } else {
          this.setStatus('error', e.message);
        }
      } finally {
        this.inflight = null;
      }
    })();
    return this.inflight;
  }

  async detach() {
    if (this.pending) await this.flush().catch(() => {});
    this.target = null;
    clearTimeout(this.timer);
    clearTimeout(this.retryTimer);
  }
}
