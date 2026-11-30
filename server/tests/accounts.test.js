import test from 'node:test'
import assert from 'node:assert/strict'
import { H, makeApp, uid } from './helpers.js'

const req = (app, method, url, payload, headers) => app.inject({ method, url, payload, headers })

async function signIn(t, email, ip = '1.1.1.1') {
  const r = await t.app.inject({ method: 'POST', url: '/v1/auth/request', payload: { email }, remoteAddress: ip })
  assert.equal(r.statusCode, 200, r.body)
  const v = await req(t.app, 'POST', '/v1/auth/verify', { email, code: t.mailer.last(email.trim().toLowerCase()), device: 'iPhone' })
  assert.equal(v.statusCode, 200, v.body)
  return v.json()
}

test('anyone can sign up with an email code, and sign in again later as the same person', async () => {
  const t = await makeApp()
  const first = await signIn(t, '  Boss@Example.COM ')
  assert.equal(first.created, true)
  assert.equal(first.user.email, 'boss@example.com')
  const me = await req(t.app, 'GET', '/v1/me', null, { authorization: `Bearer ${first.token}` })
  assert.equal(me.json().user.email, 'boss@example.com')
  assert.deepEqual(me.json().quota, { limit: 5, remaining: 5 })
  const again = await signIn(t, 'boss@example.com')
  assert.equal(again.created, false)
  assert.equal(again.user.id, first.user.id)
  await t.close()
})

test('the request answer never reveals whether an account exists', async () => {
  const t = await makeApp()
  await signIn(t, 'known@example.com')
  const a = await req(t.app, 'POST', '/v1/auth/request', { email: 'known@example.com' })
  const b = await req(t.app, 'POST', '/v1/auth/request', { email: 'stranger@example.com' })
  assert.deepEqual(a.json(), b.json())
  await t.close()
})

test('wrong, reused and expired codes fail; five wrong guesses burn the code', async () => {
  const t = await makeApp()
  await req(t.app, 'POST', '/v1/auth/request', { email: 'a@example.com' })
  const good = t.mailer.last('a@example.com')
  const wrong = good === '000000' ? '111111' : '000000'
  for (let i = 0; i < 5; i++) assert.equal((await req(t.app, 'POST', '/v1/auth/verify', { email: 'a@example.com', code: wrong })).json().error.code, 'code_invalid')
  assert.equal((await req(t.app, 'POST', '/v1/auth/verify', { email: 'a@example.com', code: good })).json().error.code, 'too_many_attempts')
  // after a fresh code, the right one works exactly once
  await req(t.app, 'POST', '/v1/auth/request', { email: 'a@example.com' })
  const fresh = t.mailer.last('a@example.com')
  assert.equal((await req(t.app, 'POST', '/v1/auth/verify', { email: 'a@example.com', code: fresh })).statusCode, 200)
  assert.equal((await req(t.app, 'POST', '/v1/auth/verify', { email: 'a@example.com', code: fresh })).json().error.code, 'code_invalid')
  assert.equal((await req(t.app, 'POST', '/v1/auth/verify', { email: 'a@example.com', code: 'abc' })).statusCode, 400)
  await t.close()
})

test('codes expire after 10 minutes', async () => {
  const t = await makeApp()
  const { createAuth } = await import('../src/auth.js')
  const auth = createAuth({ store: t.store, mailer: t.mailer, config: t.config })
  const now = Date.now()
  await auth.requestCode({ email: 'x@example.com', ip: '9.9.9.9', now })
  const code = t.mailer.last('x@example.com')
  assert.throws(() => auth.verifyCode({ email: 'x@example.com', code, now: now + 11 * 60000 }), { code: 'code_invalid' })
  await t.close()
})

test('sign-in requests are rate limited per email and per IP', async () => {
  const t = await makeApp()
  for (let i = 0; i < 3; i++) assert.equal((await t.app.inject({ method: 'POST', url: '/v1/auth/request', payload: { email: 'spam@example.com' }, remoteAddress: '2.2.2.2' })).statusCode, 200)
  assert.equal((await t.app.inject({ method: 'POST', url: '/v1/auth/request', payload: { email: 'spam@example.com' }, remoteAddress: '3.3.3.3' })).json().error.code, 'too_many_codes')
  await t.close()
})

test('bad emails are refused and the mail-less server says so', async () => {
  const t = await makeApp()
  for (const e of ['nope', 'a@b', 'a b@example.com']) assert.equal((await req(t.app, 'POST', '/v1/auth/request', { email: e })).json().error.code, 'bad_email', e)
  assert.equal((await req(t.app, 'POST', '/v1/auth/request', { email: 'x'.repeat(300) + '@example.com' })).statusCode, 400) // too long: refused before it is even read
  await t.close()
  const off = await makeApp({ mailer: null })
  assert.equal((await req(off.app, 'POST', '/v1/auth/request', { email: 'a@example.com' })).json().error.code, 'mail_not_configured')
  assert.equal((await off.app.inject({ url: '/v1/health' })).json().mail, 'not_configured')
  await off.close()
})

test('logout ends that session only; garbage tokens are refused', async () => {
  const t = await makeApp()
  const a = await signIn(t, 'two@example.com')
  const b = await signIn(t, 'two@example.com')
  assert.equal((await req(t.app, 'POST', '/v1/auth/logout', null, { authorization: `Bearer ${a.token}` })).statusCode, 200)
  assert.equal((await req(t.app, 'GET', '/v1/me', null, { authorization: `Bearer ${a.token}` })).statusCode, 401)
  assert.equal((await req(t.app, 'GET', '/v1/me', null, { authorization: `Bearer ${b.token}` })).statusCode, 200)
  for (const h of ['Bearer x', 'Basic abc', `Bearer ${'A'.repeat(43)}`, '']) assert.equal((await req(t.app, 'GET', '/v1/me', null, { authorization: h })).statusCode, 401, h)
  await t.close()
})

test('recipe quota is per account', async () => {
  const t = await makeApp({ cfg: { deviceDailyLimit: 1 } })
  assert.equal((await req(t.app, 'POST', '/v1/recipe/link', { url: 'https://youtu.be/aaaaaaaaaaa' }, H('one'))).statusCode, 200)
  assert.equal((await req(t.app, 'POST', '/v1/recipe/link', { url: 'https://youtu.be/bbbbbbbbbbb' }, H('one'))).json().error.code, 'daily_limit')
  assert.equal((await req(t.app, 'POST', '/v1/recipe/link', { url: 'https://youtu.be/bbbbbbbbbbb' }, H('two'))).statusCode, 200)
  await t.close()
})

test('deleting the account removes private data, hands families on, and needs the email typed', async () => {
  const t = await makeApp()
  const fam = (await req(t.app, 'POST', '/v1/households', { name: 'Home' }, H('owner'))).json()
  const code = (await req(t.app, 'POST', `/v1/households/${fam.id}/invite`, null, H('owner'))).json().code
  await req(t.app, 'POST', '/v1/households/join', { code }, H('wife'))
  await req(t.app, 'POST', '/v1/sync/push', { changes: [{ id: 'r1', scope: `u:${uid('owner')}`, kind: 'recipe', data: { t: 1 }, updated_at: 1 }] }, H('owner'))
  assert.equal((await req(t.app, 'DELETE', '/v1/account', { confirm: 'wrong@example.com' }, H('owner'))).json().error.code, 'confirm_mismatch')
  assert.equal((await req(t.app, 'DELETE', '/v1/account', { confirm: 'owner@example.com' }, H('owner'))).statusCode, 200)
  assert.equal((await req(t.app, 'GET', '/v1/me', null, H('owner'))).statusCode, 401)
  assert.equal(t.store.db.prepare('SELECT COUNT(*) AS n FROM items WHERE scope = ?').get(`u:${uid('owner')}`).n, 0)
  const hs = (await req(t.app, 'GET', '/v1/households', null, H('wife'))).json().households
  assert.equal(hs.length, 1)
  assert.deepEqual(hs[0].members.map((m) => [m.email, m.role]), [['wife@example.com', 'owner']])
  await t.close()
})

test('only the phone app may call the API from a browser context (CORS)', async () => {
  const t = await makeApp()
  const pre = (origin) => t.app.inject({ method: 'OPTIONS', url: '/v1/me', headers: { origin, 'access-control-request-method': 'GET', 'access-control-request-headers': 'authorization' } })
  assert.equal((await pre('capacitor://localhost')).headers['access-control-allow-origin'], 'capacitor://localhost')
  assert.equal((await pre('https://localhost')).headers['access-control-allow-origin'], 'https://localhost')
  assert.equal((await pre('https://evil.example')).headers['access-control-allow-origin'], undefined)
  await t.close()
})

test('the developer sign-in shortcut can never switch on in production', async () => {
  const { loadConfig } = await import('../src/config.js')
  assert.equal(loadConfig({ DEV_LOGIN_LOG: '1' }).devLoginLog, true)
  assert.equal(loadConfig({ DEV_LOGIN_LOG: '1', NODE_ENV: 'production' }).devLoginLog, false)
})
