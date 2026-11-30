import { buildApp } from './app.js'
import { loadConfig } from './config.js'
import { GeminiProvider } from './llm.js'
import { Store } from './store.js'

const config = loadConfig()
const store = new Store(config.dbPath)
const provider = new GeminiProvider({ key: config.geminiKey, models: config.geminiModels, timeoutMs: config.llmTimeoutMs })
const app = await buildApp({ config, store, provider, logger: { level: 'info', redact: ['req.headers["x-device-id"]'] } })
if (!provider.configured) app.log.warn('GEMINI_API_KEY is not set: /v1/recipe/* will answer 503 until it is')
await app.listen({ port: config.port, host: config.host })
