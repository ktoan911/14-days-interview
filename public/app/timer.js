// Active study timer. Counts only while the learner has pressed Start, the tab
// is visible, and the app is not waiting for AI grading. Elapsed time is
// measured with performance.now() deltas (no drift from setInterval), sent to
// the server in heartbeats; the server credits at most the real elapsed time
// and only for the tab that owns the session, so two tabs cannot double-count.
import { uuid } from './dom.js';

const HEARTBEAT_MS = 15000;

export class StudyTimer {
  constructor({ backend, storageKey, tabId, getPhase, onChange }) {
    this.backend = backend;
    this.storageKey = storageKey;
    this.tabId = tabId;
    this.getPhase = getPhase;
    this.onChange = onChange;
    this.session = null; // { id, day }
    this.running = false; // learner pressed Start and has not paused
    this.holds = new Set(); // e.g. 'ai', 'hidden', 'mock-ended'
    this.confirmedMs = 0;
    this.confirmedPhase = {};
    this.unsentMs = 0;
    this.unsentPhase = null;
    this.lastTick = null;
    this.owner = true;
    this.ticker = setInterval(() => this.tick(), 1000);
    this.beat = setInterval(() => this.heartbeat(), HEARTBEAT_MS);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.hold('hidden');
      else this.release('hidden');
    });
    window.addEventListener('pagehide', () => this.heartbeat({ final: true }));
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (saved?.id) {
        this.session = saved;
        this.confirmedMs = saved.confirmedMs || 0;
        this.confirmedPhase = saved.confirmedPhase || {};
      }
    } catch {
      /* ignore */
    }
  }

  get counting() {
    return this.running && this.holds.size === 0 && this.owner;
  }
  get elapsedMs() {
    return this.confirmedMs + this.unsentMs;
  }
  phaseMs(phase) {
    return (this.confirmedPhase[phase] || 0) + (this.unsentPhase === phase ? this.unsentMs : 0);
  }

  persist() {
    if (!this.session) return;
    try {
      localStorage.setItem(this.storageKey, JSON.stringify({ ...this.session, confirmedMs: this.confirmedMs, confirmedPhase: this.confirmedPhase }));
    } catch {
      /* ignore */
    }
  }

  tick() {
    const now = performance.now();
    if (this.counting && this.lastTick !== null) {
      const phase = this.getPhase();
      if (this.unsentPhase && phase !== this.unsentPhase && this.unsentMs > 0) this.heartbeat();
      this.unsentPhase = phase;
      this.unsentMs += Math.min(5000, now - this.lastTick);
    }
    this.lastTick = now;
    this.onChange?.(this);
  }

  async start(day) {
    if (!this.session || this.session.day !== day || this.session.ended) {
      this.session = { id: uuid(), day };
      this.confirmedMs = 0;
      this.confirmedPhase = {};
    }
    this.running = true;
    this.lastTick = performance.now();
    this.persist();
    await this.heartbeat({ takeover: true });
    this.onChange?.(this);
  }
  pause() {
    this.tick();
    this.running = false;
    this.heartbeat();
    this.onChange?.(this);
  }
  resume() {
    this.running = true;
    this.lastTick = performance.now();
    this.heartbeat({ takeover: !this.owner });
    this.onChange?.(this);
  }
  hold(reason) {
    this.tick();
    this.holds.add(reason);
    this.onChange?.(this);
  }
  release(reason) {
    this.holds.delete(reason);
    this.lastTick = performance.now();
    this.onChange?.(this);
  }

  async heartbeat({ takeover = false, final = false } = {}) {
    if (!this.session) return;
    if (!this.running && this.unsentMs === 0 && !takeover) return;
    const delta = Math.round(this.unsentMs);
    const phase = this.unsentPhase || this.getPhase();
    this.unsentMs = 0;
    try {
      const r = await this.backend.heartbeat({
        session_id: this.session.id, day: this.session.day, tab_id: this.tabId,
        delta_ms: delta, phase, paused: !this.counting, takeover,
      });
      this.owner = r.owner !== false;
      if (r.session) {
        this.confirmedMs = Number(r.session.active_ms) || 0;
        this.confirmedPhase = Object.fromEntries(Object.entries(r.session.phase_ms || {}).map(([k, v]) => [k, Number(v)]));
      }
      if (r.reason === 'ended') this.session.ended = true;
      this.persist();
    } catch (e) {
      // Keep the time locally and retry on the next heartbeat.
      if (!final) {
        this.unsentMs += delta;
        this.unsentPhase = phase;
      }
    }
    this.onChange?.(this);
  }

  async end(summary) {
    if (!this.session) return null;
    this.tick();
    this.running = false;
    await this.heartbeat();
    const id = this.session.id;
    let res = null;
    try {
      res = await this.backend.endSession(id, summary);
    } catch {
      /* summary stays local */
    }
    this.session = { ...this.session, ended: true };
    this.persist();
    try {
      localStorage.removeItem(this.storageKey);
    } catch {
      /* ignore */
    }
    this.session = null;
    this.confirmedMs = 0;
    this.confirmedPhase = {};
    this.onChange?.(this);
    return res;
  }
}
