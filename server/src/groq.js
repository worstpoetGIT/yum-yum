import { HttpError } from './errors.js'

/**
 * Groq (free tier), the backup for text-only work when every Gemini model is busy or out of today's allowance:
 * notes, recipe web pages, reel captions, nutrition matching, pictures. It can't watch videos, so anything with a
 * video in it stays Gemini's. Same generate() as GeminiProvider: the Gemini-style schema is turned into JSON Schema.
 */
export class GroqProvider {
  constructor({ key, models = ['openai/gpt-oss-120b'], timeoutMs = 120000, fetchImpl = fetch }) {
    this.key = key
    this.models = models
    this.timeoutMs = timeoutMs
    this.fetchImpl = fetchImpl
    this.configured = Boolean(key)
  }

  static canRead(parts) { return parts.every((p) => typeof p?.text === 'string') }

  async generate({ system, parts, history = [], schema, patient = true }) {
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
        const out = await this.call(model, messages, schema, !patient)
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

  async call(model, messages, schema, retried = false) {
    const body = {
      model, messages, temperature: 0.3, max_completion_tokens: 16000,
      // strict: the model can only write what the schema allows (exact field names, numbers as numbers)
      response_format: schema ? { type: 'json_schema', json_schema: { name: (schema.title || 'recipe').replace(/[^a-z0-9_]/gi, '_'), schema: toJsonSchema(schema, true), strict: true } } : { type: 'json_object' },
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
    if (res.status === 429) {
      // the free per-minute limit: Groq says how long to wait (up to a minute is worth it, once); a daily limit is not
      const wait = parseFloat(res.headers?.get?.('retry-after')) || 20
      if (!retried && wait <= 60) {
        await new Promise((r) => setTimeout(r, wait * 1000))
        return this.call(model, messages, schema, true)
      }
      throw new HttpError(503, 'busy', 'Lots of recipes are being read right now. Try again in a few minutes.')
    }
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

/** Gemini's schema dialect (type: 'OBJECT', propertyOrdering) -> standard JSON Schema. strict: Groq's strict mode,
 * which makes the model follow it exactly: every object closed (additionalProperties false) and every field required. */
export function toJsonSchema(s, strict = false) {
  if (Array.isArray(s)) return s.map((x) => toJsonSchema(x, strict))
  if (!s || typeof s !== 'object') return s
  const out = {}
  for (const [k, v] of Object.entries(s)) {
    if (k === 'propertyOrdering' || (strict && k === 'title')) continue
    if (k === 'type' && typeof v === 'string') out.type = v.toLowerCase()
    else if (k === 'properties') out.properties = Object.fromEntries(Object.entries(v).map(([p, d]) => [p, toJsonSchema(d, strict)]))
    else out[k] = toJsonSchema(v, strict)
  }
  if (strict && out.type === 'object' && out.properties) { out.additionalProperties = false; out.required = Object.keys(out.properties) }
  return out
}

/**
 * Who answers, in order. Text (notes, web pages, captions, nutrition): Gemini's main models, then Groq, then
 * Gemini's lesser ones. Anything with a video: Gemini only (main, then lesser), since nothing else free can watch.
 * Content problems (blocked, not a recipe) are final: no one else is asked.
 */
export class FallbackProvider {
  constructor(primary, backup, { mainCount = 2 } = {}) { this.primary = primary; this.backup = backup; this.mainCount = mainCount }
  get configured() { return this.primary.configured || this.backup?.configured }
  uploadVideo(...a) { return this.primary.uploadVideo(...a) }
  deleteFile(...a) { return this.primary.deleteFile(...a) }
  /** light: a small text job (nutrition matching, dish pictures). It spends Groq and the plentiful lite models first,
   * so the main Gemini models (about 20 requests a day each on the free tier) are kept for reading recipes. */
  async generate({ light = false, ...args }) {
    const text = this.backup?.configured && GroqProvider.canRead(args.parts)
    if (!text) return this.primary.generate(args)
    const all = this.primary.models || [], main = all.slice(0, this.mainCount), rest = all.slice(this.mainCount)
    const lite = rest.filter((m) => /lite/i.test(m)), other = rest.filter((m) => !/lite/i.test(m))
    const order = !all.length ? [{ p: this.primary }, { p: this.backup }]
      : light ? [{ p: this.backup, extra: { patient: false } }, { p: this.primary, models: lite }, { p: this.primary, models: other }, { p: this.primary, models: main }]
        : [{ p: this.primary, models: main }, { p: this.backup }, { p: this.primary, models: rest }]
    const tiers = order.filter((t) => t.p.configured && (!t.models || t.models.length))
    let last
    for (const t of tiers) {
      try { return await t.p.generate({ ...args, ...(t.models ? { models: t.models } : {}), ...(t.extra || {}) }) } catch (e) {
        last = e
        if (!(e instanceof HttpError) || !['busy', 'timeout', 'llm_unreachable', 'llm_error', 'llm_empty', 'llm_bad_output', 'not_configured'].includes(e.code)) throw e
      }
    }
    throw last
  }
}
