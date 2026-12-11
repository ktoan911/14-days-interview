// Supabase Auth through its documented REST endpoints (/auth/v1/*).
// Tokens are kept in HttpOnly cookies by session.js; the browser never sees them.
import { AppError } from '../http.js';

export function createSupabaseAuth(cfg) {
  const base = `${cfg.supabase.url}/auth/v1`;

  async function request(path, { method = 'POST', body, bearer } = {}) {
    let res;
    try {
      res = await fetch(`${base}${path}`, {
        method,
        headers: {
          apikey: cfg.supabase.anonKey,
          'content-type': 'application/json',
          ...(bearer ? { authorization: `Bearer ${bearer}` } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      throw new AppError(503, 'auth_unreachable', 'Không kết nối được dịch vụ đăng nhập (Supabase Auth).', { retryable: true });
    }
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }
    return { status: res.status, ok: res.ok, data };
  }

  function authError(r) {
    const msg = String(r.data?.msg || r.data?.error_description || r.data?.message || r.data?.error || '');
    const code = String(r.data?.error_code || r.data?.code || '');
    if (r.status === 429) return new AppError(429, 'auth_rate_limited', 'Đăng nhập bị giới hạn tần suất. Hãy đợi một lúc rồi thử lại.');
    if (/email.*not.*confirmed/i.test(msg) || code === 'email_not_confirmed') {
      return new AppError(403, 'email_not_confirmed', 'Email chưa được xác nhận. Hãy mở thư xác nhận từ Supabase, hoặc tắt "Confirm email" trong Supabase (xem README).');
    }
    if (/invalid login credentials/i.test(msg) || code === 'invalid_credentials') {
      return new AppError(401, 'invalid_credentials', 'Email hoặc mật khẩu không đúng.');
    }
    if (/already registered|already exists/i.test(msg) || code === 'user_already_exists') {
      return new AppError(409, 'user_exists', 'Email này đã có tài khoản. Hãy đăng nhập.');
    }
    if (/password/i.test(msg) || code === 'weak_password') {
      return new AppError(422, 'weak_password', 'Mật khẩu chưa đạt yêu cầu của Supabase (thường tối thiểu 6–8 ký tự).');
    }
    if (/signups? not allowed|signup.*disabled/i.test(msg) || code === 'signup_disabled') {
      return new AppError(403, 'signup_disabled', 'Đăng ký tài khoản mới đang bị tắt trong Supabase.');
    }
    return new AppError(r.status >= 500 ? 503 : 400, 'auth_error', 'Dịch vụ đăng nhập báo lỗi. Hãy thử lại.');
  }

  const toSession = (d) =>
    d?.access_token
      ? { accessToken: d.access_token, refreshToken: d.refresh_token, expiresIn: d.expires_in || 3600, user: { id: d.user?.id, email: d.user?.email } }
      : null;

  return {
    kind: 'supabase',
    async signUp(email, password) {
      const r = await request('/signup', { body: { email, password } });
      if (!r.ok) throw authError(r);
      const session = toSession(r.data);
      return session ? { session } : { confirmationRequired: true };
    },
    async signIn(email, password) {
      const r = await request('/token?grant_type=password', { body: { email, password } });
      if (!r.ok) throw authError(r);
      return toSession(r.data);
    },
    async refresh(refreshToken) {
      const r = await request('/token?grant_type=refresh_token', { body: { refresh_token: refreshToken } });
      if (!r.ok) return null;
      return toSession(r.data);
    },
    async getUser(accessToken) {
      const r = await request('/user', { method: 'GET', bearer: accessToken });
      if (r.status === 401 || r.status === 403) return null;
      if (!r.ok) throw authError(r);
      return r.data?.id ? { id: r.data.id, email: r.data.email } : null;
    },
    async signOut(accessToken) {
      await request('/logout', { bearer: accessToken }).catch(() => {});
    },
  };
}
