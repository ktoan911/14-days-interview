// TEST DOUBLE of the Supabase HTTP surface this app uses:
//   Auth:      POST /auth/v1/signup, POST /auth/v1/token?grant_type=password|refresh_token,
//              GET /auth/v1/user, POST /auth/v1/logout
//   PostgREST: POST /rest/v1/rpc/<function>
// RPCs run in the real local Postgres as `authenticated` (with JWT claims) or
// `service_role`, exactly like PostgREST, so RLS and grants are exercised.
// Like the hosted platform, it rejects new-format keys (sb_...) sent as a
// Bearer token, and it requires the apikey header.
import { createServer } from 'node:http';
import { createHmac, randomUUID, randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createPsqlStore } from '../../server/store/psql.js';

export const KEYS = { publishable: 'sb_publishable_testkey0000000000000_abcd1234', secret: 'sb_secret_testkey00000000000000000_abcd1234' };
const JWT_SECRET = 'emulator-jwt-secret-0123456789abcdef';

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function sign(payload) {
  const head = b64({ alg: 'HS256', typ: 'JWT' });
  const body = b64(payload);
  const sig = createHmac('sha256', JWT_SECRET).update(`${head}.${body}`).digest('base64url');
  return `${head}.${body}.${sig}`;
}
function verify(token) {
  const parts = String(token).split('.');
  if (parts.length !== 3) return { error: 'Invalid JWT' };
  const sig = createHmac('sha256', JWT_SECRET).update(`${parts[0]}.${parts[1]}`).digest('base64url');
  if (sig !== parts[2]) return { error: 'Invalid JWT' };
  const p = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
  if (p.exp * 1000 < Date.now()) return { error: 'JWT expired' };
  return { claims: p };
}

export async function startSupabaseEmulator(databaseUrl) {
  const store = createPsqlStore(databaseUrl);
  const users = new Map(); // email -> { id, password }
  const refresh = new Map(); // token -> user
  const session = (u) => {
    const ttl = Number(process.env.BOOTCAMP_DEV_ACCESS_TTL || 3600);
    const rt = randomBytes(16).toString('hex');
    refresh.set(rt, u);
    return { access_token: sign({ sub: u.id, email: u.email, role: 'authenticated', exp: Math.floor(Date.now() / 1000) + ttl }), refresh_token: rt, expires_in: ttl, token_type: 'bearer', user: { id: u.id, email: u.email } };
  };
  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : {};
    const send = (status, data) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(data));
    };
    const apikey = req.headers.apikey;
    if (![KEYS.publishable, KEYS.secret].includes(apikey)) return send(401, { message: 'Invalid API key' });
    const auth = req.headers.authorization;
    if (auth && auth.startsWith('Bearer sb_')) return send(401, { code: 'PGRST301', message: 'Invalid JWT' });
    const url = new URL(req.url, 'http://x');
    try {
      if (url.pathname === '/auth/v1/signup') {
        if (users.has(body.email)) return send(422, { error_code: 'user_already_exists', msg: 'User already registered' });
        if ((body.password || '').length < 8) return send(422, { error_code: 'weak_password', msg: 'Password should be at least 8 characters.' });
        const u = { id: randomUUID(), email: body.email, password: body.password };
        execFileSync('psql', [databaseUrl, '-q', '-c', `insert into auth.users (id, email) values ('${u.id}', '${u.email.replace(/'/g, "''")}')`]);
        users.set(u.email, u);
        return send(200, session(u));
      }
      if (url.pathname === '/auth/v1/token') {
        if (url.searchParams.get('grant_type') === 'password') {
          const u = users.get(body.email);
          if (!u || u.password !== body.password) return send(400, { error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
          return send(200, session(u));
        }
        const u = refresh.get(body.refresh_token);
        if (!u) return send(400, { error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' });
        refresh.delete(body.refresh_token);
        return send(200, session(u));
      }
      if (url.pathname === '/auth/v1/user') {
        const v = verify((auth || '').replace(/^Bearer /, ''));
        if (v.error) return send(401, { msg: v.error });
        return send(200, { id: v.claims.sub, email: v.claims.email });
      }
      if (url.pathname === '/auth/v1/logout') return send(204, {});
      const m = url.pathname.match(/^\/rest\/v1\/rpc\/([a-z_]+)$/);
      if (m && req.method === 'POST') {
        let role = 'anon';
        let sub = null;
        if (auth) {
          const v = verify(auth.replace(/^Bearer /, ''));
          if (v.error) return send(401, { code: 'PGRST301', message: v.error });
          role = v.claims.role;
          sub = v.claims.sub;
        } else if (apikey === KEYS.secret) role = 'service_role';
        try {
          return send(200, await store.rawCall(m[1], body, role, sub));
        } catch (e) {
          const status = /permission denied/.test(e.message) ? 403 : 400;
          return send(status, { code: 'P0001', message: e.message });
        }
      }
      return send(404, { message: 'not found' });
    } catch (e) {
      return send(500, { message: String(e.message) });
    }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((r) => { server.closeAllConnections(); server.close(r); }) };
}
