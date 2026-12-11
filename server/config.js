// Server configuration. Read only on the server; nothing here is sent to the
// browser except the derived capability flags in describeCapabilities().

function env(name) {
  const v = process.env[name];
  return typeof v === 'string' && v.trim() !== '' ? v.trim() : null;
}

export function loadConfig() {
  const onVercel = Boolean(process.env.VERCEL);
  const production = process.env.NODE_ENV === 'production' || onVercel;

  const supabaseUrl = env('SUPABASE_URL');
  // New Supabase key names first (sb_publishable_ / sb_secret_), legacy names accepted.
  const supabaseAnonKey = env('SUPABASE_PUBLISHABLE_KEY') || env('SUPABASE_ANON_KEY');
  const supabaseServiceKey = env('SUPABASE_SECRET_KEY') || env('SUPABASE_SERVICE_ROLE_KEY');

  // Local development/testing only: a plain Postgres database prepared with
  // scripts/setup-local-db.sh plus an HMAC-signed dev login. Refused in production.
  const devDatabaseUrl = env('BOOTCAMP_DEV_DATABASE_URL');
  const devAuthSecret = env('BOOTCAMP_DEV_AUTH_SECRET');
  const devAllowed = !production && devDatabaseUrl && devAuthSecret && devAuthSecret.length >= 32;

  let storage = 'none';
  const problems = [];
  if (supabaseUrl && supabaseAnonKey && supabaseServiceKey) storage = 'supabase';
  else if (supabaseUrl || supabaseAnonKey || supabaseServiceKey) {
    problems.push('Supabase đang được cấu hình thiếu: cần đủ SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY và SUPABASE_SECRET_KEY.');
  }
  if (storage === 'none' && devAllowed) storage = 'dev_postgres';
  if (production && (devDatabaseUrl || devAuthSecret)) {
    problems.push('Biến BOOTCAMP_DEV_* bị bỏ qua trong môi trường production.');
  }

  const aiProvider = (env('AI_PROVIDER') || 'anthropic').toLowerCase();
  const anthropicKey = env('ANTHROPIC_API_KEY');
  const aiModel = env('AI_MODEL');
  let ai = 'none';
  if (aiProvider !== 'anthropic') problems.push(`AI_PROVIDER="${aiProvider}" chưa được hỗ trợ; hiện chỉ có "anthropic".`);
  else if (anthropicKey && aiModel) ai = 'anthropic';
  else if (anthropicKey && !aiModel) problems.push('Đã có ANTHROPIC_API_KEY nhưng thiếu AI_MODEL.');
  else if (!anthropicKey && aiModel) problems.push('Đã có AI_MODEL nhưng thiếu ANTHROPIC_API_KEY.');
  if (ai !== 'none' && storage === 'none') {
    problems.push('AI chỉ bật khi có lưu trữ và đăng nhập (để giới hạn và lưu kết quả chấm).');
    ai = 'none';
  }

  return {
    production,
    onVercel,
    storage,
    problems,
    supabase: { url: supabaseUrl?.replace(/\/+$/, ''), anonKey: supabaseAnonKey, serviceKey: supabaseServiceKey },
    dev: { databaseUrl: devAllowed ? devDatabaseUrl : null, authSecret: devAllowed ? devAuthSecret : null },
    ai: {
      mode: ai,
      provider: 'anthropic',
      apiKey: anthropicKey,
      model: aiModel,
      baseUrl: (env('ANTHROPIC_BASE_URL') || 'https://api.anthropic.com').replace(/\/+$/, ''),
      version: env('ANTHROPIC_VERSION') || '2023-06-01',
      timeoutMs: clampInt(env('AI_TIMEOUT_MS'), 5000, 55000, 45000),
      maxCallsPerHour: clampInt(env('AI_MAX_CALLS_PER_HOUR'), 1, 500, 40),
      maxOutputTokens: clampInt(env('AI_MAX_OUTPUT_TOKENS'), 300, 4000, 1500),
    },
  };
}

function clampInt(v, min, max, dflt) {
  const n = Number.parseInt(v ?? '', 10);
  if (!Number.isFinite(n)) return dflt;
  return Math.min(max, Math.max(min, n));
}

export function describeCapabilities(cfg) {
  return {
    storage: cfg.storage, // 'supabase' | 'dev_postgres' | 'none'
    sync: cfg.storage !== 'none',
    auth: cfg.storage === 'supabase' ? 'supabase' : cfg.storage === 'dev_postgres' ? 'dev' : 'none',
    ai: {
      configured: cfg.ai.mode !== 'none',
      provider: cfg.ai.mode !== 'none' ? cfg.ai.provider : null,
      model: cfg.ai.mode !== 'none' ? cfg.ai.model : null,
    },
    python_execution: { enabled: false, reason: 'not_isolated' },
    problems: cfg.problems,
  };
}
