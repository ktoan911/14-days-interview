// Small HTTP helpers built on the Web Fetch API (Request/Response), which both
// Vercel Functions and Node 22 provide natively.

export class AppError extends Error {
  constructor(status, code, messageVi, extra = {}) {
    super(code);
    this.status = status;
    this.code = code;
    this.messageVi = messageVi;
    this.extra = extra;
  }
}

const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'same-origin',
  'cache-control': 'no-store',
};

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...SECURITY_HEADERS, ...headers },
  });
}

export function errorResponse(err) {
  if (err instanceof AppError) {
    return json({ error: { code: err.code, message: err.messageVi, ...err.extra } }, err.status);
  }
  // Never leak internals; log server-side without request bodies or secrets.
  console.error('[bootcamp] unexpected error:', err?.message || err);
  return json({ error: { code: 'internal', message: 'Lỗi máy chủ không mong muốn. Bài làm đã nhập vẫn được giữ trên trình duyệt; hãy thử lại.' } }, 500);
}

export const MAX_BODY_BYTES = 64 * 1024;

export async function readJson(request, maxBytes = MAX_BODY_BYTES) {
  const len = Number(request.headers.get('content-length') || '0');
  if (len > maxBytes) throw new AppError(413, 'too_large', 'Nội dung gửi lên quá lớn.');
  const ct = request.headers.get('content-type') || '';
  if (!ct.includes('application/json')) throw new AppError(415, 'bad_content_type', 'Yêu cầu phải là JSON.');
  const reader = request.body?.getReader();
  if (!reader) return {};
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      throw new AppError(413, 'too_large', 'Nội dung gửi lên quá lớn.');
    }
    chunks.push(value);
  }
  const text = Buffer.concat(chunks.map((c) => Buffer.from(c))).toString('utf8');
  if (!text) return {};
  try {
    const parsed = JSON.parse(text);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not object');
    return parsed;
  } catch {
    throw new AppError(400, 'bad_json', 'JSON không hợp lệ.');
  }
}

export function parseCookies(request) {
  const out = {};
  const raw = request.headers.get('cookie') || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (k) {
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
  }
  return out;
}

export function serializeCookie(name, value, { maxAge, secure = true, httpOnly = true, sameSite = 'Lax', path = '/' } = {}) {
  let c = `${name}=${encodeURIComponent(value)}; Path=${path}; SameSite=${sameSite}`;
  if (httpOnly) c += '; HttpOnly';
  if (secure) c += '; Secure';
  if (maxAge !== undefined) c += `; Max-Age=${Math.max(0, Math.floor(maxAge))}`;
  return c;
}

// Mutating requests must carry a custom header (not sendable cross-site without
// CORS preflight) and, when present, a same-origin Origin header.
export function assertSameOriginMutation(request) {
  if (request.method === 'GET' || request.method === 'HEAD') return;
  if (request.headers.get('x-bootcamp-request') !== '1') {
    throw new AppError(403, 'csrf', 'Yêu cầu không hợp lệ (thiếu header bảo vệ).');
  }
  const origin = request.headers.get('origin');
  if (origin) {
    const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
    let originHost = null;
    try {
      originHost = new URL(origin).host;
    } catch {
      /* ignore */
    }
    if (!host || originHost !== host) throw new AppError(403, 'csrf', 'Yêu cầu khác nguồn bị từ chối.');
  }
}

// Validation helpers -------------------------------------------------------
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const isUuid = (v) => typeof v === 'string' && UUID_RE.test(v);
export const ID_RE = /^[a-z0-9][a-z0-9-]{1,60}$/;

export function str(v, { max = 20000, allowEmpty = true, field = 'value' } = {}) {
  if (v === undefined || v === null) v = '';
  if (typeof v !== 'string') throw new AppError(400, 'bad_input', `Trường ${field} phải là chuỗi.`);
  if (v.length > max) throw new AppError(413, 'too_large', `Trường ${field} quá dài (tối đa ${max} ký tự).`);
  if (!allowEmpty && !v.trim()) throw new AppError(400, 'bad_input', `Trường ${field} đang trống.`);
  return v;
}

export function oneOf(v, allowed, field) {
  if (!allowed.includes(v)) throw new AppError(400, 'bad_input', `Giá trị ${field} không hợp lệ.`);
  return v;
}
