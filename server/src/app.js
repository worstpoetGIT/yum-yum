import Fastify from 'fastify'
import rateLimit from '@fastify/rate-limit'
import { HttpError } from './errors.js'
import { createPipeline } from './pipeline.js'

const DEVICE_RE = /^[A-Za-z0-9_-]{8,64}$/

export async function buildApp({ config, store, provider, fetchPage, logger = false }) {
  const app = Fastify({ logger, bodyLimit: 64 * 1024, trustProxy: config.trustProxy })
  await app.register(rateLimit, { max: 40, timeWindow: '1 minute' })
  const pipeline = createPipeline({ store, provider, config, fetchPage })

  app.setErrorHandler((err, req, reply) => {
    if (err instanceof HttpError) return reply.status(err.status).send({ error: { code: err.code, message: err.message, ...err.extra } })
    if (err.validation) return reply.status(400).send({ error: { code: 'bad_request', message: 'That request was not understood.' } })
    if (err.statusCode === 429) return reply.status(429).send({ error: { code: 'slow_down', message: 'Too many requests. Wait a moment.' } })
    req.log.error(err)
    return reply.status(500).send({ error: { code: 'server_error', message: 'Something went wrong on our side.' } })
  })

  const device = (req) => {
    const d = req.headers['x-device-id']
    if (typeof d !== 'string' || !DEVICE_RE.test(d)) throw new HttpError(400, 'bad_device', 'Missing device id.')
    return d
  }
  const used = { type: 'array', maxItems: 60, items: { type: 'string', maxLength: 30 } }

  app.get('/v1/health', async () => ({ ok: true, reader: provider.configured ? 'ready' : 'not_configured' }))

  app.get('/v1/quota', async (req) => {
    const d = device(req)
    return { limit: config.deviceDailyLimit, remaining: store.remaining(d, config.deviceDailyLimit) }
  })

  app.post('/v1/recipe/link', {
    schema: { body: { type: 'object', required: ['url'], additionalProperties: false, properties: { url: { type: 'string', maxLength: 2000 }, caption: { type: 'string', maxLength: 6000 }, used } } },
  }, async (req) => pipeline.fromLink({ url: req.body.url, caption: req.body.caption, device: device(req), used: req.body.used }))

  app.post('/v1/recipe/note', {
    schema: { body: { type: 'object', required: ['text'], additionalProperties: false, properties: { text: { type: 'string', maxLength: 8000 }, makes: { type: 'number', minimum: 0.5, maximum: 50 }, used } } },
  }, async (req) => pipeline.fromNote({ text: req.body.text, makes: req.body.makes, device: device(req), used: req.body.used }))

  return app
}
