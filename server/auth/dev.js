// LOCAL DEVELOPMENT/TEST ONLY: email + password accounts stored in the local
// Postgres (dev_auth schema) with scrypt hashes, and HMAC-signed tokens.
// config.js refuses to enable this in production or on Vercel.
import { createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { AppError } from '../http.js';

const b64 = (buf) => Buffer.from(buf).toString('base64url');

export function createDevAuth(cfg, store) {
  const secret = cfg.dev.authSecret;

  function sign(payload) {
    const body = b64(JSON.stringify(payload));
    const mac = createHmac('sha256', secret).update(body).digest('base64url');
    return `${body}.${mac}`;
  }
  function verify(token) {
    if (typeof token !== 'string' || !token.includes('.')) return null;
    const [body, mac] = token.split('.');
    const expected = createHmac('sha256', secret).update(body).digest('base64url');
    if (mac.length !== expected.length || !timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return null;
    try {
      const p = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
      if (typeof p.exp !== 'number' || p.exp * 1000 < Date.now()) return null;
      return p;
    } catch {
      return null;
    }
  }
  function issue(user) {
    const now = Math.floor(Date.now() / 1000);
    const accessTtl = Number(process.env.BOOTCAMP_DEV_ACCESS_TTL || 3600);
    return {
      accessToken: sign({ sub: user.id, email: user.email, typ: 'access', exp: now + accessTtl, jti: randomUUID() }),
      refreshToken: sign({ sub: user.id, email: user.email, typ: 'refresh', exp: now + 30 * 86400, jti: randomUUID() }),
      expiresIn: accessTtl,
      user,
    };
  }
  const hash = (password, salt = randomBytes(16)) => `${b64(salt)}:${b64(scryptSync(password, salt, 32))}`;
  const check = (password, stored) => {
    const [salt, digest] = stored.split(':');
    const actual = scryptSync(password, Buffer.from(salt, 'base64url'), 32);
    const exp = Buffer.from(digest, 'base64url');
    return exp.length === actual.length && timingSafeEqual(exp, actual);
  };

  async function findByEmail(email) {
    const out = await store.adminQuery("select user_id || ' ' || password_hash from dev_auth.credentials where email = :'email';\n", { email });
    if (!out) return null;
    const [id, ph] = out.split(' ');
    return { id, passwordHash: ph };
  }

  return {
    kind: 'dev',
    async signUp(email, password) {
      if (password.length < 8) throw new AppError(422, 'weak_password', 'Mật khẩu cần ít nhất 8 ký tự.');
      if (await findByEmail(email)) throw new AppError(409, 'user_exists', 'Email này đã có tài khoản. Hãy đăng nhập.');
      const id = randomUUID();
      await store.adminQuery(
        "begin;\ninsert into auth.users (id, email) values (:'id', :'email');\ninsert into dev_auth.credentials (user_id, email, password_hash) values (:'id', :'email', :'ph');\ncommit;\n",
        { id, email, ph: hash(password) },
      );
      return { session: issue({ id, email }) };
    },
    async signIn(email, password) {
      const row = await findByEmail(email);
      if (!row || !check(password, row.passwordHash)) throw new AppError(401, 'invalid_credentials', 'Email hoặc mật khẩu không đúng.');
      return issue({ id: row.id, email });
    },
    async refresh(refreshToken) {
      const p = verify(refreshToken);
      if (!p || p.typ !== 'refresh') return null;
      return issue({ id: p.sub, email: p.email });
    },
    async getUser(accessToken) {
      const p = verify(accessToken);
      if (!p || p.typ !== 'access') return null;
      return { id: p.sub, email: p.email };
    },
    async signOut() {},
  };
}
