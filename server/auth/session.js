// Cookie-based session on top of either auth provider. Access and refresh
// tokens live only in HttpOnly cookies; the browser never reads them.
import { AppError, parseCookies, serializeCookie } from '../http.js';

const AT = 'bc_at';
const RT = 'bc_rt';

function decodeExp(token) {
  try {
    const part = token.split('.')[token.split('.').length === 3 ? 1 : 0];
    const p = JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));
    return typeof p.exp === 'number' ? p.exp : null;
  } catch {
    return null;
  }
}

export function sessionCookies(session, secure) {
  return [
    serializeCookie(AT, session.accessToken, { maxAge: session.expiresIn, secure }),
    serializeCookie(RT, session.refreshToken, { maxAge: 30 * 86400, secure }),
  ];
}

export function clearCookies(secure) {
  return [serializeCookie(AT, '', { maxAge: 0, secure }), serializeCookie(RT, '', { maxAge: 0, secure })];
}

// Returns { user, accessToken, userId, setCookies } or null.
export async function resolveSession(request, auth, secure) {
  const cookies = parseCookies(request);
  let accessToken = cookies[AT] || null;
  const refreshToken = cookies[RT] || null;
  const setCookies = [];

  const exp = accessToken ? decodeExp(accessToken) : null;
  const expiringSoon = !accessToken || (exp !== null && exp * 1000 < Date.now() + 30_000);
  if (expiringSoon && refreshToken) {
    const fresh = await auth.refresh(refreshToken);
    if (fresh) {
      accessToken = fresh.accessToken;
      setCookies.push(...sessionCookies(fresh, secure));
    } else if (!accessToken) {
      return { user: null, setCookies: clearCookies(secure), expired: true };
    }
  }
  if (!accessToken) return { user: null, setCookies, expired: false };
  const user = await auth.getUser(accessToken);
  if (!user) return { user: null, setCookies: clearCookies(secure), expired: Boolean(refreshToken) };
  return { user, userId: user.id, accessToken, setCookies };
}

export function requireUser(sess) {
  if (!sess?.user) {
    throw new AppError(401, sess?.expired ? 'session_expired' : 'not_authenticated',
      sess?.expired ? 'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại; bản nháp vẫn được giữ trên trình duyệt.' : 'Bạn cần đăng nhập.');
  }
  return sess;
}
