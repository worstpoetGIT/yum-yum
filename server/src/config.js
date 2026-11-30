// All settings come from environment variables. Secrets (the Gemini key) are never logged or returned.
export function loadConfig(env = process.env) {
  const num = (v, d) => (Number.isFinite(Number(v)) && v !== undefined && v !== '' ? Number(v) : d)
  return {
    port: num(env.PORT, 8090),
    host: env.HOST || '0.0.0.0',
    dbPath: env.DB_PATH || './data/yumyum.db',
    geminiKey: env.GEMINI_API_KEY || '',
    // tried in order: when one is overloaded, slow or retired the next one answers. Google renames models often,
    // so check the model list for your key when deploying (GET /v1beta/models).
    geminiModels: (env.GEMINI_MODELS || env.GEMINI_MODEL || 'gemini-3.5-flash,gemini-3.6-flash,gemini-3.1-flash-lite').split(',').map((m) => m.trim()).filter(Boolean),
    deviceDailyLimit: num(env.DEVICE_DAILY_LIMIT, 5), // fresh recipes per phone per day (cached recipes are free)
    globalDailyLimit: num(env.GLOBAL_DAILY_LIMIT, 150), // protects the shared free LLM quota
    cacheDays: num(env.CACHE_DAYS, 60),
    maxNoteChars: num(env.MAX_NOTE_CHARS, 6000),
    llmTimeoutMs: num(env.LLM_TIMEOUT_MS, 120000),
    trustProxy: env.TRUST_PROXY === '1', // true when behind Caddy so rate limits see the real client IP
  }
}
