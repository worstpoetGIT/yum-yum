import { HttpError } from './errors.js'
import { RESPONSE_SCHEMA } from './recipe.js'

/**
 * Gemini over plain REST (no SDK, so nothing to keep up to date).
 * A provider has one method: generate({ system, parts, repair? }) -> parsed JSON object.
 * A YouTube link goes in as a file_data part; Google reads the video and its audio itself, which is how we
 * hear Telugu, Hindi, Tamil, Kannada and Malayalam without scraping anything.
 */
export class GeminiProvider {
  constructor({ key, models, model, timeoutMs = 120000, fetchImpl = fetch, retryDelayMs = 3000 }) {
    this.retryDelayMs = retryDelayMs
    this.key = key
    this.models = models || [model]
    this.timeoutMs = timeoutMs
    this.fetchImpl = fetchImpl
    this.configured = Boolean(key)
  }

  async generate({ system, parts, history = [], schema = RESPONSE_SCHEMA }) {
    if (!this.configured) throw new HttpError(503, 'not_configured', 'The recipe reader is not switched on yet.')
    let last
    for (const model of this.models) {
      // free-tier per-minute limits and "high demand" spikes are short: wait once and retry the same model first
      for (let attempt = 0; attempt < 2; attempt++) {
        try { return await this.callModel(model, { system, parts, history, schema }) } catch (e) {
          last = e
          // overloaded / slow / retired / out of quota on this model: retry, then try the next one. Anything else is final.
          if (!(e instanceof HttpError) || !['busy', 'timeout', 'llm_unreachable', 'llm_error'].includes(e.code)) throw e
          const transient = e.code === 'busy' || e.upstream === 503
          if (!transient || attempt === 1) break
          await new Promise((r) => setTimeout(r, this.retryDelayMs))
        }
      }
    }
    throw last
  }

  async callModel(model, { system, parts, history, schema }) {
    const body = {
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts }, ...history],
      generationConfig: { responseMimeType: 'application/json', responseSchema: schema, temperature: 0.3 },
    }
    let res
    try {
      res = await this.fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': this.key },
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
      // never include the key or the raw body in what the phone sees
      console.error('gemini error', model, res.status, text.split(this.key).join('[key]').slice(0, 300))
      const err = new HttpError(502, 'llm_error', 'The recipe reader had a problem. Try again later.')
      err.upstream = res.status
      throw err
    }
    const data = await res.json()
    if (data.promptFeedback?.blockReason) throw new HttpError(422, 'blocked', 'That content could not be read.')
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('')
    if (!text) throw new HttpError(502, 'llm_empty', 'The recipe reader gave no answer. Try again.')
    try { return JSON.parse(text) } catch { throw new HttpError(502, 'llm_bad_output', 'The recipe reader gave an unreadable answer. Try again.') }
  }
}
