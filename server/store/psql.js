// LOCAL DEVELOPMENT/TEST ADAPTER. Calls the same SQL functions as the Supabase
// adapter, the same way PostgREST does: inside a transaction, as the
// `authenticated` (or `service_role`) role with request.jwt.claims set, so row
// level security and grants are exercised for real. Uses the psql binary.
import { spawn } from 'node:child_process';
import { mapDbError } from './errors.js';
import { AppError } from '../http.js';

const NAME_RE = /^[a-z_][a-z0-9_]*$/;

function buildSql(name, args, role, userId, types) {
  if (!NAME_RE.test(name)) throw new Error('bad function name');
  const keys = Object.keys(args);
  for (const k of keys) {
    if (!NAME_RE.test(k)) throw new Error('bad arg name');
    if (!types[k]) throw new Error(`unknown argument ${k} for ${name}`);
  }
  // Arguments travel as one JSON document in a psql variable (quoted by psql
  // via :'args') and are cast to the declared parameter types, like PostgREST.
  const params = keys
    .map((k) => {
      const t = types[k];
      const v = args[k];
      if (t === 'jsonb') return `${k} => (:'args'::jsonb -> '${k}')`;
      if (t.endsWith('[]')) return `${k} => (select coalesce(array_agg(e), '{}')::${t} from jsonb_array_elements_text(:'args'::jsonb -> '${k}') e)`;
      if (v === null || v === undefined) return `${k} => null::${t}`;
      return `${k} => (:'args'::jsonb ->> '${k}')::${t}`;
    })
    .join(', ');
  const claims = userId ? JSON.stringify({ sub: userId, role }) : JSON.stringify({ role });
  return {
    sql: `begin;\nset local role ${role};\nset local request.jwt.claims = :'claims';\nselect coalesce(to_jsonb(r)::text, 'null') from public.${name}(${params}) as r;\ncommit;\n`,
    vars: { args: JSON.stringify(args), claims },
  };
}

function runPsql(databaseUrl, sql, vars) {
  return new Promise((resolve, reject) => {
    const argv = [databaseUrl, '-X', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1'];
    for (const [k, v] of Object.entries(vars)) argv.push('-v', `${k}=${v}`);
    const child = spawn('psql', argv, { stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (err += d));
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve(out.trim());
      else {
        const m = err.match(/ERROR:\s+(.*)/);
        reject(Object.assign(new Error(m ? m[1].trim() : err.trim() || `psql exit ${code}`), { db: true }));
      }
    });
    child.stdin.end(sql);
  });
}

export function createPsqlStore(databaseUrl) {
  const typeCache = new Map();
  async function argTypes(name) {
    if (!typeCache.has(name)) {
      const out = await runPsql(
        databaseUrl,
        "select a.n || '=' || a.t from pg_proc p, unnest(p.proargnames, string_to_array(oidvectortypes(p.proargtypes), ', ')) as a(n, t) where p.proname = :'fn' and p.pronamespace = 'public'::regnamespace;\n",
        { fn: name },
      );
      const map = {};
      for (const line of out.split('\n').filter(Boolean)) {
        const [n, t] = line.split('=');
        map[n] = t.replace('integer', 'int').trim();
      }
      typeCache.set(name, map);
    }
    return typeCache.get(name);
  }

  async function call(name, args, role, userId) {
    try {
      const types = await argTypes(name);
      const { sql, vars } = buildSql(name, args, role, userId, types);
      const out = await runPsql(databaseUrl, sql, vars);
      const line = out.split('\n').filter(Boolean).pop();
      return line ? JSON.parse(line) : null;
    } catch (e) {
      if (e.db) throw mapDbError(e.message);
      throw new AppError(503, 'storage_unreachable', 'Không kết nối được cơ sở dữ liệu local.');
    }
  }
  async function rawCall(name, args, role, userId) {
    const types = await argTypes(name);
    const { sql, vars } = buildSql(name, args, role, userId, types);
    const out = await runPsql(databaseUrl, sql, vars);
    const line = out.split('\n').filter(Boolean).pop();
    return line ? JSON.parse(line) : null;
  }
  return {
    kind: 'dev_postgres',
    rawCall,
    userRpc(ctx, name, args) {
      if (!ctx?.userId) throw new AppError(401, 'not_authenticated', 'Bạn cần đăng nhập.');
      return call(name, args, 'authenticated', ctx.userId);
    },
    serviceRpc(name, args) {
      return call(name, args, 'service_role', null);
    },
    // Superuser helper for the dev auth provider only.
    adminQuery(sql, vars = {}) {
      return runPsql(databaseUrl, sql, vars);
    },
  };
}
