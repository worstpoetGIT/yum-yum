import { createHash, randomUUID } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import { join } from 'node:path'
import { pipeline as streamPipeline } from 'node:stream/promises'
import { Transform } from 'node:stream'
import Fastify from 'fastify'
import rateLimit from '@fastify/rate-limit'
import cors from '@fastify/cors'
import { createAuth } from './auth.js'
import { HttpError } from './errors.js'
import { createHouseholds } from './households.js'
import { createPipeline } from './pipeline.js'
import { computeNutrition, loadFoods, matchIngredients } from './nutrition.js'
import { createSync } from './sync.js'
import { PIC_COLOURS, PIC_FORMS, PIC_MAINS, RESPONSE_SCHEMA } from './recipe.js'

export async function buildApp({ config, store, provider, fetchPage, igFetch, ytFetch, mailer = null, logger = false }) {
  const app = Fastify({ logger, bodyLimit: 2 * 1024 * 1024, trustProxy: config.trustProxy })
  await app.register(rateLimit, { max: 120, timeWindow: '1 minute' })
  await app.register(cors, { origin: (origin, cb) => cb(null, !origin || config.corsOrigins.includes(origin)), methods: ['GET', 'POST', 'PATCH', 'DELETE'], allowedHeaders: ['authorization', 'content-type'], maxAge: 86400 })
  const auth = createAuth({ store, mailer, config })
  const households = createHouseholds({ store })
  const sync = createSync({ store, households })
  const pipeline = createPipeline({ store, provider, config, fetchPage, igFetch, ytFetch })

  app.setErrorHandler((err, req, reply) => {
    if (err instanceof HttpError) return reply.status(err.status).send({ error: { code: err.code, message: err.message, ...err.extra } })
    if (err.validation) return reply.status(400).send({ error: { code: 'bad_request', message: 'That request was not understood.' } })
    if (err.statusCode === 429) return reply.status(429).send({ error: { code: 'slow_down', message: 'Too many requests. Wait a moment.' } })
    if (err.statusCode === 413) return reply.status(413).send({ error: { code: 'too_big', message: 'That is too much data at once.' } })
    if (err.statusCode === 415) return reply.status(415).send({ error: { code: 'not_a_video', message: 'That file is not something I can read.' } })
    req.log.error(err)
    return reply.status(500).send({ error: { code: 'server_error', message: 'Something went wrong on our side.' } })
  })

  // every route except health and sign-in needs a signed-in user
  const user = (req) => auth.authenticate(req.headers.authorization)
  const body = (props, required = []) => ({ body: { type: 'object', additionalProperties: false, required, properties: props } })
  // per-IP limits on the sensitive routes. Guessing is also capped per code (5) and per email (3 codes / 15 min) in auth.js,
  // so these only need to stop floods, not normal families signing in from one home Wi-Fi.
  const strict = { config: { rateLimit: { max: 8, timeWindow: '1 minute' } } }
  const verifyLimit = { config: { rateLimit: { max: 15, timeWindow: '1 minute' } } }
  const joinLimit = { config: { rateLimit: { max: 15, timeWindow: '1 minute' } } }
  const used = { type: 'array', maxItems: 60, items: { type: 'string', maxLength: 30 } }

  app.get('/v1/health', async () => ({ ok: true, reader: provider.configured ? 'ready' : 'not_configured', mail: mailer ? 'ready' : 'not_configured' }))

  // ---- sign-in
  app.post('/v1/auth/request', { ...strict, schema: body({ email: { type: 'string', maxLength: 254 } }, ['email']) },
    async (req) => auth.requestCode({ email: req.body.email, ip: req.ip }))
  app.post('/v1/auth/verify', { ...verifyLimit, schema: body({ email: { type: 'string', maxLength: 254 }, code: { type: 'string', maxLength: 12 }, device: { type: 'string', maxLength: 80 } }, ['email', 'code']) },
    async (req) => auth.verifyCode(req.body))
  app.post('/v1/auth/logout', async (req) => { auth.logout(user(req)); return { ok: true } })
  app.get('/v1/me', async (req) => {
    const u = user(req)
    return { user: { id: u.id, email: u.email }, households: households.list(u.id), quota: { limit: config.deviceDailyLimit, remaining: store.remaining(u.id, config.deviceDailyLimit) } }
  })
  app.delete('/v1/account', { schema: body({ confirm: { type: 'string', maxLength: 254 } }, ['confirm']) }, async (req) => auth.deleteAccount(user(req), req.body.confirm))

  // ---- recipes
  // A read keeps going on the server when the phone locks (iOS freezes the app and drops the connection). Each
  // read carries a request id (rid) from the app; when the app wakes it asks for that rid's result instead of
  // starting (and paying for) the same read again. Results stay 30 minutes, in memory.
  const jobs = new Map() // `${user}:${rid}` -> { p, at }
  const RID = /^[A-Za-z0-9-]{8,64}$/
  function job(userId, rid, run) {
    if (!rid || !RID.test(rid)) return run()
    const now = Date.now()
    for (const [k, j] of jobs) if (now - j.at > 30 * 60000) jobs.delete(k)
    const k = `${userId}:${rid}`
    if (!jobs.has(k)) {
      const p = run()
      jobs.set(k, { p, at: now })
      // One handler for both outcomes, so a failed read is never an unhandled rejection (that stops the whole server).
      // Results are kept 30 minutes from when they finish. A broken upload (not an answer from us) is forgotten,
      // so sending it again starts over.
      const settle = (e) => { const j = jobs.get(k); if (!j) return; j.at = Date.now(); if (e && !(e instanceof HttpError)) jobs.delete(k) }
      p.then(() => settle(), settle)
    }
    return jobs.get(k).p
  }
  app.get('/v1/recipe/job/:rid', { schema: { params: { type: 'object', properties: { rid: { type: 'string', maxLength: 64 } } } } }, async (req) => {
    const j = jobs.get(`${user(req).id}:${req.params.rid}`)
    if (!j) throw new HttpError(404, 'no_job', 'That read is not here any more.')
    return j.p
  })
  app.get('/v1/quota', async (req) => ({ limit: config.deviceDailyLimit, remaining: store.remaining(user(req).id, config.deviceDailyLimit) }))
  const rid = { type: 'string', maxLength: 64 }
  app.post('/v1/recipe/link', { schema: body({ url: { type: 'string', maxLength: 2000 }, caption: { type: 'string', maxLength: 6000 }, used, rid }, ['url']) },
    async (req) => { const d = user(req).id; return job(d, req.body.rid, () => pipeline.fromLink({ url: req.body.url, caption: req.body.caption, device: d, used: req.body.used })) })
  app.post('/v1/recipe/note', { schema: body({ text: { type: 'string', maxLength: 8000 }, makes: { type: 'number', minimum: 0.5, maximum: 50 }, used, rid }, ['text']) },
    async (req) => { const d = user(req).id; return job(d, req.body.rid, () => pipeline.fromNote({ text: req.body.text, makes: req.body.makes, device: d, used: req.body.used })) })

  // a chosen video arrives as the raw request body (content-type video/*), up to maxVideoBytes
  app.addContentTypeParser(/^video\//, (req, payload, done) => done(null, payload))
  app.post('/v1/recipe/video', { config: { rateLimit: { max: 6, timeWindow: '1 minute' } } }, async (req) => {
    const u = user(req)
    const mimeType = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase()
    if (!/^video\/(mp4|quicktime|webm|3gpp|x-m4v|mpeg)$/.test(mimeType)) throw new HttpError(415, 'not_a_video', 'That file is not a video I can read. MP4 or MOV please.')
    const declared = Number(req.headers['content-length'] || 0)
    if (declared > config.maxVideoBytes) throw new HttpError(413, 'video_too_big', `That video is too big. Up to ${Math.round(config.maxVideoBytes / 1048576)} MB works.`)
    const used = String(req.query?.used || '').split(',').filter(Boolean).slice(0, 60).map((x) => x.slice(0, 30))
    const vrid = String(req.query?.rid || '')
    // the same video sent again after the phone woke: the first upload is already being read
    if (RID.test(vrid) && jobs.has(`${u.id}:${vrid}`)) { req.body.resume(); return jobs.get(`${u.id}:${vrid}`).p }
    return job(u.id, vrid, async () => {
      const path = join(os.tmpdir(), `yy-${randomUUID()}`)
      const hash = createHash('sha256')
      let size = 0
      try {
        await streamPipeline(req.body, new Transform({
          transform(chunk, _, cb) {
            size += chunk.length
            if (size > config.maxVideoBytes) return cb(new HttpError(413, 'video_too_big', `That video is too big. Up to ${Math.round(config.maxVideoBytes / 1048576)} MB works.`))
            hash.update(chunk); cb(null, chunk)
          },
        }), fs.createWriteStream(path))
        if (size < 10000) throw new HttpError(400, 'not_a_video', 'That video is empty.')
        return await pipeline.fromVideo({ path, size, mimeType, hash: hash.digest('hex'), device: u.id, used })
      } finally {
        fs.promises.unlink(path).catch(() => {})
      }
    })
  })

  // nutrition again for a recipe the person edited: foods already matched are reused by id (no model call); only new or
  // renamed ingredients are matched. Doesn't use up a recipe.
  const ingItem = { type: 'object', properties: { key: { type: 'string', maxLength: 40 }, name: { type: 'string', maxLength: 120 }, grams: { type: 'number', minimum: 0, maximum: 100000 }, eaten_fraction: { type: 'number', minimum: 0, maximum: 1 } }, required: ['key', 'name'] }
  app.post('/v1/recipe/nutrition', {
    config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
    schema: body({ base_servings: { type: 'number', minimum: 0.5, maximum: 100 }, ingredients: { type: 'array', maxItems: 80, items: ingItem }, matched: { type: 'array', maxItems: 80, items: { type: 'object', properties: { key: { type: 'string', maxLength: 40 }, fdc_id: { type: 'number' }, name: { type: 'string', maxLength: 120 } } } } }, ['base_servings', 'ingredients']),
  }, async (req) => {
    user(req)
    const ings = req.body.ingredients.map((g) => ({ ...g, food_query: g.name }))
    const foods = loadFoods(), matches = new Map(), fresh = []
    for (const g of ings) {
      const m = (req.body.matched || []).find((x) => x.key === g.key && (!x.name || x.name === g.name))
      const f = m && foods.byId.get(m.fdc_id)
      if (f) matches.set(g.key, f); else fresh.push(g)
    }
    if (fresh.length) for (const [k, f] of await matchIngredients(provider, { ingredients: fresh })) matches.set(k, f)
    return { nutrition: computeNutrition({ ingredients: ings, base_servings: req.body.base_servings }, matches) }
  })

  // pictures for recipes saved before the reader described them: one small call for up to 20 recipes, from their
  // names and ingredients. Doesn't use up a recipe.
  const PIC_SCHEMA = {
    type: 'OBJECT', title: 'pictures',
    properties: { pictures: { type: 'ARRAY', items: { type: 'OBJECT', properties: { id: { type: 'STRING' }, ...RESPONSE_SCHEMA.properties.picture.properties }, required: ['id', 'form', 'main', 'colour', 'cheese'] } } },
    required: ['pictures'],
  }
  app.post('/v1/recipe/pictures', {
    config: { rateLimit: { max: 6, timeWindow: '1 minute' } },
    schema: body({ recipes: { type: 'array', minItems: 1, maxItems: 20, items: { type: 'object', properties: { id: { type: 'string', maxLength: 64 }, title: { type: 'string', maxLength: 120 }, category: { type: 'string', maxLength: 40 }, cuisine: { type: 'string', maxLength: 60 }, ingredients: { type: 'array', maxItems: 60, items: { type: 'string', maxLength: 120 } } }, required: ['id', 'title'] } } }, ['recipes']),
  }, async (req) => {
    user(req)
    const res = await provider.generate({
      light: true, // a small text job: kept off the main Gemini models
      system: 'For each recipe, describe how the finished dish looks as it is served, for a small drawing. form is what the dish IS (a palak sandwich is a sandwich; biryani, pulao and fried rice are rice; roasts, fries, kebabs and dry sabzi are dry_plate; vada, pakora, bajji, bonda, cutlet are fried_snack; samosa and kachori are samosa; roti, paratha, naan, puri are flatbread). main is the main ingredient you would see ("none" when nothing stands out; cheese is not paneer). colour is the colour of its gravy, filling or main part. cheese is true when cheese shows. Answer for every id.',
      schema: PIC_SCHEMA,
      parts: [{ text: JSON.stringify(req.body.recipes) }],
    })
    const out = {}
    for (const p of res?.pictures || []) {
      if (!req.body.recipes.some((r) => r.id === p?.id) || !PIC_FORMS.includes(p.form)) continue
      out[p.id] = { form: p.form, main: PIC_MAINS.includes(p.main) ? p.main : 'none', colour: PIC_COLOURS.includes(p.colour) ? p.colour : 'red', cheese: p.cheese === true }
    }
    return { pictures: out }
  })

  // ---- families
  const hid = { params: { type: 'object', properties: { id: { type: 'string', maxLength: 64 } } } }
  app.get('/v1/households', async (req) => ({ households: households.list(user(req).id) }))
  app.post('/v1/households', { schema: body({ name: { type: 'string', maxLength: 60 } }, ['name']) }, async (req) => households.create(user(req).id, req.body.name))
  app.patch('/v1/households/:id', { schema: { ...hid, ...body({ name: { type: 'string', maxLength: 60 } }, ['name']) } }, async (req) => households.rename(user(req).id, req.params.id, req.body.name))
  app.post('/v1/households/:id/invite', { schema: hid }, async (req) => households.invite(user(req).id, req.params.id))
  app.post('/v1/households/join', { ...joinLimit, schema: body({ code: { type: 'string', maxLength: 20 } }, ['code']) }, async (req) => households.join(user(req).id, req.body.code))
  app.post('/v1/households/:id/leave', { schema: hid }, async (req) => households.leave(user(req).id, req.params.id))
  app.delete('/v1/households/:id/members/:member', async (req) => households.remove(user(req).id, req.params.id, req.params.member))

  // ---- sync
  app.post('/v1/sync/push', { schema: body({ changes: { type: 'array', maxItems: 500 } }, ['changes']) }, async (req) => sync.push(user(req), req.body.changes))
  app.post('/v1/sync/pull', { schema: body({ cursors: { type: 'object', maxProperties: 10, additionalProperties: { type: 'integer', minimum: 0 } } }) },
    async (req) => sync.pull(user(req), req.body?.cursors || {}))

  return app
}
