import fs from 'node:fs'
import { HttpError } from './errors.js'
import { RESPONSE_SCHEMA } from './recipe.js'

/**
 * Gemini over plain REST (no SDK, so nothing to keep up to date).
 * A provider has one method: generate({ system, parts, repair? }) -> parsed JSON object.
 * A YouTube link goes in as a file_data part; Google reads the video and its audio itself, which is how we
 * hear Telugu, Hindi, Tamil, Kannada and Malayalam without scraping anything.
 */
/** Google's free daily allowances reset at midnight in California (08:00 UK in winter, 07:00 UTC in summer). */
export function nextQuotaReset(now) {
  const hourLA = (t) => +new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', hourCycle: 'h23' }).format(t)
  let t = Math.floor(now / 3600000) * 3600000 + 3600000 // next full hour
  for (let i = 0; i < 26 && hourLA(t) !== 0; i++) t += 3600000
  return t
}

export class GeminiProvider {
  constructor({ key, models, model, timeoutMs = 120000, fetchImpl = fetch, retryDelayMs = 3000, now = () => Date.now(), store = null }) {
    this.retryDelayMs = retryDelayMs
    this.now = now
    this.store = store // remembers used-up models across restarts (the database), when given
    this.spent = store ? store.spentModels(now()) : new Map() // model -> time its daily free allowance comes back
    this.key = key
    this.models = models || [model]
    this.timeoutMs = timeoutMs
    this.fetchImpl = fetchImpl
    this.configured = Boolean(key)
  }

  /** models: which of this.models to try (default all), so the backup reader can sit between the main and the lesser ones */
  async generate({ system, parts, history = [], schema = RESPONSE_SCHEMA, models = this.models }) {
    if (!this.configured) throw new HttpError(503, 'not_configured', 'The recipe reader is not switched on yet.')
    let last
    const now = this.now()
    const ready = models.filter((m) => !(this.spent.get(m) > now))
    for (const model of ready) {
      // a "high demand" spike is short: wait once and retry the same model. Out of quota: straight to the next one.
      for (let attempt = 0; attempt < 2; attempt++) {
        const t0 = this.now()
        const secs = () => Math.round((this.now() - t0) / 1000)
        try {
          const out = await this.callModel(model, { system, parts, history, schema })
          console.error(`gemini ok ${model} ${secs()}s ${schema?.title || 'recipe'}`)
          return out
        } catch (e) {
          last = e
          // every attempt is logged (never the key or the content): which model, how long, what went wrong
          console.error(`gemini fail ${model} ${secs()}s ${e.code || e.name}${e.upstream ? ' ' + e.upstream : ''}${e.quota ? ' quota-' + e.quota : ''}`)
          // overloaded / slow / retired / out of quota on this model: retry or try the next one. Anything else is final.
          if (!(e instanceof HttpError) || !['busy', 'timeout', 'llm_unreachable', 'llm_error'].includes(e.code)) throw e
          // used up for today: skip this model on every read until Google's daily reset
          if (e.quota === 'day') { const until = nextQuotaReset(this.now()); this.spent.set(model, until); this.store?.markModelSpent(model, until) }
          if (e.quota || e.upstream !== 503 || attempt === 1) break
          await new Promise((r) => setTimeout(r, this.retryDelayMs))
        }
      }
    }
    // every model has used today's free allowance
    if (!ready.length || (last?.quota === 'day' && models.every((m) => this.spent.get(m) > this.now()))) {
      throw new HttpError(503, 'busy', 'Yum Yum has used all of today’s free recipe reading from Google. It comes back tomorrow morning; this didn’t use up a recipe.')
    }
    // every model said "high demand": that is Google being busy, not a broken recipe, so say so plainly
    if (last?.upstream === 503) throw new HttpError(503, 'busy', 'Google’s recipe reader is overloaded right now. Try again in a few minutes; this didn’t use up a recipe.')
    throw last
  }

  /**
   * A video the person chose goes to Gemini's file store first (resumable upload, streamed from disk), then is
   * referenced like a YouTube link. Returns { name, uri, mimeType, seconds }. Call deleteFile(name) when done.
   */
  async uploadVideo(path, mimeType, size) {
    if (!this.configured) throw new HttpError(503, 'not_configured', 'The recipe reader is not switched on yet.')
    const H = { 'x-goog-api-key': this.key }
    const fail = (what, status) => { console.error('gemini upload', what, status); return new HttpError(502, 'upload_failed', 'The video could not be handed to the recipe reader. Try again.') }
    let res = await this.fetchImpl('https://generativelanguage.googleapis.com/upload/v1beta/files', {
      method: 'POST',
      headers: { ...H, 'content-type': 'application/json', 'x-goog-upload-protocol': 'resumable', 'x-goog-upload-command': 'start',
        'x-goog-upload-header-content-length': String(size), 'x-goog-upload-header-content-type': mimeType },
      body: JSON.stringify({ file: { display_name: 'yumyum-video' } }),
    }).catch(() => null)
    const url = res?.ok && res.headers.get('x-goog-upload-url')
    if (!url) throw fail('start', res?.status)
    res = await this.fetchImpl(url, {
      method: 'POST',
      headers: { 'content-length': String(size), 'x-goog-upload-offset': '0', 'x-goog-upload-command': 'upload, finalize' },
      body: fs.createReadStream(path), duplex: 'half',
    }).catch(() => null)
    if (!res?.ok) throw fail('bytes', res?.status)
    let file = (await res.json()).file
    // videos are processed before they can be read: wait for ACTIVE (a minute-long reel takes a few seconds)
    for (let i = 0; file?.state === 'PROCESSING' && i < 60; i++) {
      await new Promise((r) => setTimeout(r, 2000))
      const r = await this.fetchImpl(`https://generativelanguage.googleapis.com/v1beta/${file.name}`, { headers: H }).catch(() => null)
      if (r?.ok) file = await r.json()
    }
    if (file?.state !== 'ACTIVE') { if (file?.name) this.deleteFile(file.name); throw fail('state ' + file?.state) }
    const seconds = parseFloat(file.videoMetadata?.videoDuration) || null
    return { name: file.name, uri: file.uri, mimeType: file.mimeType || mimeType, seconds }
  }

  async deleteFile(name) {
    await this.fetchImpl(`https://generativelanguage.googleapis.com/v1beta/${name}`, { method: 'DELETE', headers: { 'x-goog-api-key': this.key } }).catch(() => {})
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
    if (res.status === 429) {
      // out of this model's free allowance: for the day ("...PerDay...") or just for this minute
      const text = await res.text().catch(() => '')
      const err = new HttpError(503, 'busy', 'Lots of recipes are being read right now. Try again in a few minutes.')
      err.quota = /PerDay|per day|daily/i.test(text) ? 'day' : 'minute'
      console.error('gemini quota', model, err.quota)
      throw err
    }
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      // never include the key or the raw body in what the phone sees
      console.error('gemini error', model, res.status, text.split(this.key).join('[key]').slice(0, 300))
      // a YouTube video Google may not watch (private, age-restricted, members-only): no model can, and later won't help
      const youtube = parts.some((p) => /youtu\.?be/.test(p?.file_data?.file_uri || ''))
      if (res.status === 403 && youtube && /PERMISSION_DENIED|does not have permission/.test(text)) {
        throw new HttpError(422, 'video_unavailable', 'YouTube doesn’t let apps watch this video (it may be private, age-restricted or members-only). Try another link, or paste the recipe as a note.')
      }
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
