import { buildApp } from './app.js'
import { loadConfig } from './config.js'
import { GeminiProvider } from './llm.js'
import { FallbackProvider, GroqProvider } from './groq.js'
import { createMailer } from './mail.js'
import { Store } from './store.js'

const config = loadConfig()
const store = new Store(config.dbPath)
const gemini = new GeminiProvider({ key: config.geminiKey, models: config.geminiModels, timeoutMs: config.llmTimeoutMs, store })
const provider = new FallbackProvider(gemini, config.groqKey ? new GroqProvider({ key: config.groqKey, models: config.groqModels, timeoutMs: config.llmTimeoutMs }) : null)
const mailer = createMailer(config)
const app = await buildApp({ config, store, provider, mailer, logger: { level: 'info', redact: ['req.headers.authorization'] } })
if (!config.codeSecretFromEnv) app.log.warn('CODE_SECRET is not set: sign-in codes stop working after every restart')
if (!mailer) app.log.warn('SMTP_URL/MAIL_FROM not set: sign-in emails are off')
if (!provider.configured) app.log.warn('GEMINI_API_KEY is not set: /v1/recipe/* will answer 503 until it is')
await app.listen({ port: config.port, host: config.host })
