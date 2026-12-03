import { HttpError } from './errors.js'

/**
 * Groq (free tier), the backup for text-only work when every Gemini model is busy or out of today's allowance:
 * notes, recipe web pages, reel captions, nutrition matching, pictures. It can't watch videos, so anything with a
 * video in it stays Gemini's. Same generate() as GeminiProvider: the Gemini-style schema is turned into JSON Schema.
 */
export class GroqProvider {
  constructor({ key, models = ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b'], timeoutMs = 120000, fetchImpl = fetch }) {
    this.key = key
    this.models = models
    this.timeoutMs = timeoutMs
    this.fetchImpl = fetchImpl
    this.configured = Boolean(key)
  }

  static canRead(parts) { return parts.every((p) => typeof p?.text === 'string') }

  async generate({ system, parts, history = [], schema }) {
    if (!this.configured) throw new HttpError(503, 'not_configured', 'The backup reader is not switched on.')
    if (!GroqProvider.canRead(parts)) throw new HttpError(503, 'busy', 'The backup reader can’t watch videos.')
    const messages = [
      { role: 'system', content: system },
      { role: 'user', content: parts.map((p) => p.text).join('\n\n') },
      ...history.map((h) => ({ role: h.role === 'model' ? 'assistant' : 'user', content: (h.parts || []).map((p) => p.text || '').join('\n\n') })),
    ]
    let last
    for (const model of this.models) {
      const t0 = Date.now()
      try {
        const out = await this.call(model, messages, schema)
        console.error(`groq ok ${model} ${Math.round((Date.now() - t0) / 1000)}s ${schema?.title || 'recipe'}`)
        return out
      } catch (e) {
        last = e
        console.error(`groq fail ${model} ${Math.round((Date.now() - t0) / 1000)}s ${e.code || e.name}${e.upstream ? ' ' + e.upstream : ''}`)
        if (!(e instanceof HttpError) || !['busy', 'timeout', 'llm_unreachable', 'llm_error', 'llm_bad_output', 'llm_empty'].includes(e.code)) throw e
      }
    }
    throw last
  }

  async call(model, messages, schema) {
    const body = {
      model, messages, temperature: 0.3, max_completion_tokens: 16000,
      response_format: schema ? { type: 'json_schema', json_schema: { name: (schema.title || 'recipe').replace(/[^a-z0-9_]/gi, '_'), schema: toJsonSchema(schema), strict: false } } : { type: 'json_object' },
    }
    let res
    try {
      res = await this.fetchImpl('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${this.key}` },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(this.timeoutMs),
      })
    } catch (e) {
      if (e?.name === 'TimeoutError' || e?.name === 'AbortError') throw new HttpError(504, 'timeout', 'Reading that took too long. Try again.')
      throw new HttpError(502, 'llm_unreachable', 'The recipe reader could not be reached.')
    }
    if (res.status === 429) throw new HttpError(503, 'busy', 'Lots of recipes are being read right now. Try again in a few minutes.')
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      console.error('groq error', model, res.status, text.split(this.key).join('[key]').slice(0, 300))
      const err = new HttpError(502, 'llm_error', 'The recipe reader had a problem. Try again later.')
      err.upstream = res.status
      throw err
    }
    const data = await res.json()
    const text = data.choices?.[0]?.message?.content
    if (!text) throw new HttpError(502, 'llm_empty', 'The recipe reader gave no answer. Try again.')
    try { return JSON.parse(text) } catch { throw new HttpError(502, 'llm_bad_output', 'The recipe reader gave an unreadable answer. Try again.') }
  }
}

/** Gemini's schema dialect (type: 'OBJECT', propertyOrdering) -> standard JSON Schema. */
export function toJsonSchema(s) {
  if (Array.isArray(s)) return s.map(toJsonSchema)
  if (!s || typeof s !== 'object') return s
  const out = {}
  for (const [k, v] of Object.entries(s)) {
    if (k === 'propertyOrdering') continue
    if (k === 'type' && typeof v === 'string') out.type = v.toLowerCase()
    else if (k === 'properties') out.properties = Object.fromEntries(Object.entries(v).map(([p, d]) => [p, toJsonSchema(d)]))
    else out[k] = toJsonSchema(v)
  }
  return out
}

/** Gemini first; when it fails for a reason that isn't the content (busy, out of quota, slow) and there is no
 * video in the request, Groq answers instead. Videos (upload, delete) are always Gemini's. */
export class FallbackProvider {
  constructor(primary, backup) { this.primary = primary; this.backup = backup }
  get configured() { return this.primary.configured || this.backup?.configured }
  uploadVideo(...a) { return this.primary.uploadVideo(...a) }
  deleteFile(...a) { return this.primary.deleteFile(...a) }
  async generate(args) {
    const canBackup = this.backup?.configured && GroqProvider.canRead(args.parts)
    if (!this.primary.configured && canBackup) return this.backup.generate(args)
    try { return await this.primary.generate(args) } catch (e) {
      if (!canBackup || !(e instanceof HttpError) || !['busy', 'timeout', 'llm_unreachable', 'llm_error', 'not_configured'].includes(e.code)) throw e
      console.error(`gemini unavailable (${e.code}): using the backup reader`)
      return this.backup.generate(args)
    }
  }
}
