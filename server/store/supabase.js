// Supabase data access through the documented PostgREST RPC endpoint
// (POST /rest/v1/rpc/<function>). User calls carry the user's access token so
// Postgres row-level security applies; service calls use the service key and
// are only made after the server has verified the user.
import { AppError } from '../http.js';
import { mapDbError } from './errors.js';

export function createSupabaseStore(cfg) {
  const base = `${cfg.supabase.url}/rest/v1/rpc`;

  async function call(name, args, { apiKey, bearer }) {
    let res;
    try {
      res = await fetch(`${base}/${encodeURIComponent(name)}`, {
        method: 'POST',
        headers: {
          apikey: apiKey,
          // New-format keys (sb_...) are not JWTs and must not be sent as a
          // bearer token; the user's JWT or a legacy JWT key may be.
          ...(bearer && !bearer.startsWith('sb_') ? { authorization: `Bearer ${bearer}` } : {}),
          'content-type': 'application/json',
          accept: 'application/json',
        },
        body: JSON.stringify(args),
        signal: AbortSignal.timeout(15000),
      });
    } catch (e) {
      throw new AppError(503, 'storage_unreachable', 'Không kết nối được tới Supabase. Bản nháp vẫn được giữ trên trình duyệt.', { retryable: true });
    }
    const text = await res.text();
    let body = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = null;
    }
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        // Expired/invalid JWT or missing grant.
        if (body?.code === 'PGRST301' || /JWT/i.test(body?.message || '')) {
          throw new AppError(401, 'session_expired', 'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại; bản nháp vẫn được giữ.');
        }
      }
      throw mapDbError(body?.message || `http_${res.status}`, res.status);
    }
    return body;
  }

  return {
    kind: 'supabase',
    userRpc(ctx, name, args) {
      if (!ctx?.accessToken) throw new AppError(401, 'not_authenticated', 'Bạn cần đăng nhập.');
      return call(name, args, { apiKey: cfg.supabase.anonKey, bearer: ctx.accessToken });
    },
    serviceRpc(name, args) {
      return call(name, args, { apiKey: cfg.supabase.serviceKey, bearer: cfg.supabase.serviceKey });  // bearer dropped for sb_secret_ keys
    },
  };
}
