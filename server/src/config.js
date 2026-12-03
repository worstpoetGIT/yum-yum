import { randomBytes } from 'node:crypto'

// All settings come from environment variables. Secrets (the Gemini key) are never logged or returned.
export function loadConfig(env = process.env) {
  const num = (v, d) => (Number.isFinite(Number(v)) && v !== undefined && v !== '' ? Number(v) : d)
  return {
    port: num(env.PORT, 8090),
    host: env.HOST || '0.0.0.0',
    dbPath: env.DB_PATH || './data/yumyum.db',
    geminiKey: env.GEMINI_API_KEY || '',
    youtubeKey: env.YOUTUBE_API_KEY || '',
    groqKey: env.GROQ_API_KEY || '', // optional backup for text-only reads (notes, web pages, nutrition) when Gemini is busy
    groqModels: (env.GROQ_MODELS || 'openai/gpt-oss-120b,openai/gpt-oss-20b').split(',').map((m) => m.trim()).filter(Boolean), // optional: the video's real title and description (YouTube Data API)
    // tried in order: when one is overloaded, slow or retired the next one answers. Google renames models often,
    // so check the model list for your key when deploying (GET /v1beta/models).
    geminiModels: (env.GEMINI_MODELS || env.GEMINI_MODEL || 'gemini-3.5-flash,gemini-3.6-flash,gemini-3-flash-preview,gemini-3.8-flash,gemini-3.7-flash,gemini-3.1-flash-lite,gemini-3.5-flash-lite').split(',').map((m) => m.trim()).filter(Boolean),
    deviceDailyLimit: num(env.USER_DAILY_LIMIT ?? env.DEVICE_DAILY_LIMIT, 50), // fresh recipes per account per day (cached recipes are free)
    // sign-in: HMAC secret for login codes (set it in production, or codes break on every restart), SMTP for sending them
    codeSecret: env.CODE_SECRET || randomBytes(32).toString('hex'),
    codeSecretFromEnv: Boolean(env.CODE_SECRET),
    smtpUrl: env.SMTP_URL || '',
    mailFrom: env.MAIL_FROM || '',
    sessionDays: num(env.SESSION_DAYS, 180),
    // the phone app's own origins (Capacitor). Browsers from any other site cannot call the API.
    corsOrigins: (env.CORS_ORIGINS || 'capacitor://localhost,https://localhost,http://localhost').split(',').map((o) => o.trim()).filter(Boolean),
    // DEVELOPMENT ONLY: print sign-in codes in the log instead of emailing them. Ignored when NODE_ENV=production.
    devLoginLog: env.DEV_LOGIN_LOG === '1' && env.NODE_ENV !== 'production',
    globalDailyLimit: num(env.GLOBAL_DAILY_LIMIT, 150), // protects the shared free LLM quota
    cacheDays: num(env.CACHE_DAYS, 60),
    maxNoteChars: num(env.MAX_NOTE_CHARS, 6000),
    maxVideoBytes: num(env.MAX_VIDEO_MB, 250) * 1024 * 1024, // a 3-minute 1080p screen recording is ~150 MB
    maxVideoSeconds: num(env.MAX_VIDEO_SECONDS, 600),
    llmTimeoutMs: num(env.LLM_TIMEOUT_MS, 120000),
    trustProxy: env.TRUST_PROXY === '1', // true when behind Caddy so rate limits see the real client IP
  }
}
