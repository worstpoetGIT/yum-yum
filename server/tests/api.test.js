import test from 'node:test'
import assert from 'node:assert/strict'
import { HttpError } from '../src/errors.js'
import { GeminiProvider } from '../src/llm.js'
import { FakeProvider, H, YT, goodRaw, makeApp, uid } from './helpers.js'

const post = (app, url, payload, headers = H()) => app.inject({ method: 'POST', url, payload, headers })

test('health reports whether the reader is switched on', async () => {
  const t = await makeApp()
  assert.deepEqual((await t.app.inject({ url: '/v1/health' })).json(), { ok: true, reader: 'ready', mail: 'ready' })
  await t.close()
})

test('YouTube link returns a recipe in a supported language with a colour for this phone', async () => {
  const t = await makeApp()
  const r = await post(t.app, '/v1/recipe/link', { url: YT, used: ['Turmeric'] })
  assert.equal(r.statusCode, 200)
  const b = r.json()
  assert.equal(b.recipe.language_name, 'Telugu')
  assert.equal(b.recipe.swatch, 'Chilli')
  assert.equal(b.cached, false)
  assert.equal(b.remaining, 4)
  assert.equal(b.source, 'youtube')
  await t.close()
})

test('the YouTube URL is passed to Gemini as a file_data part', async () => {
  const p = new FakeProvider(goodRaw())
  const t = await makeApp({ provider: p })
  await post(t.app, '/v1/recipe/link', { url: YT })
  assert.equal(p.calls[0].parts[0].file_data.file_uri, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ')
  assert.match(p.calls[0].system, /NEVER SUMMARISE/)
  assert.match(p.calls[0].system, /Telugu \(te\)/)
  await t.close()
})

test('the second person asking for the same video is served from the cache for free', async () => {
  const p = new FakeProvider(goodRaw())
  const t = await makeApp({ provider: p })
  await post(t.app, '/v1/recipe/link', { url: YT }, H('device-one-1111'))
  const r = await post(t.app, '/v1/recipe/link', { url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&feature=share' }, H('device-two-2222'))
  assert.equal(r.json().cached, true)
  assert.equal(r.json().remaining, 5) // nothing was charged
  assert.equal(p.calls.length, 1)
  await t.close()
})

test('each person gets their own colour even from the same cached recipe', async () => {
  const t = await makeApp()
  const a = (await post(t.app, '/v1/recipe/link', { url: YT }, H('device-one-1111'))).json()
  const b = (await post(t.app, '/v1/recipe/link', { url: YT, used: [a.recipe.swatch] }, H('device-two-2222'))).json()
  assert.notEqual(a.recipe.swatch, b.recipe.swatch)
  await t.close()
})

test('unsupported language is refused with "Language not detected" and names what was heard', async () => {
  const t = await makeApp({ provider: new FakeProvider(goodRaw({ language_code: 'fr', language_name: 'French' })) })
  const r = await post(t.app, '/v1/recipe/link', { url: YT })
  assert.equal(r.statusCode, 422)
  assert.equal(r.json().error.code, 'language_not_supported')
  assert.equal(r.json().error.detected, 'French')
  assert.deepEqual(r.json().error.supported, ['English', 'Telugu', 'Hindi', 'Tamil', 'Kannada', 'Malayalam'])
  await t.close()
})

test('all six supported languages are accepted', async () => {
  for (const [code, name] of [['en', 'English'], ['te', 'Telugu'], ['hi', 'Hindi'], ['ta', 'Tamil'], ['kn', 'Kannada'], ['ml', 'Malayalam']]) {
    const t = await makeApp({ provider: new FakeProvider(goodRaw({ language_code: code, language_name: name })) })
    const r = await post(t.app, '/v1/recipe/link', { url: YT })
    assert.equal(r.statusCode, 200, name)
    assert.equal(r.json().recipe.language_code, code)
    await t.close()
  }
})

test('a vague answer is sent back once and the corrected one is used', async () => {
  const vague = goodRaw(); vague.steps[2].text = 'Add the masala and cook for 30 seconds until the raw smell goes away completely.'
  const p = new FakeProvider(vague, goodRaw())
  const t = await makeApp({ provider: p })
  const r = await post(t.app, '/v1/recipe/link', { url: YT })
  assert.equal(r.statusCode, 200)
  assert.equal(p.calls.length, 2)
  assert.match(p.calls[1].history[1].parts[0].text, /do not say "masala"/)
  await t.close()
})

test('three bad answers in a row are refused, and the failure is not cached', async () => {
  const vague = goodRaw(); vague.steps = []
  const p = new FakeProvider(vague)
  const t = await makeApp({ provider: p })
  const r = await post(t.app, '/v1/recipe/link', { url: YT })
  assert.equal(r.statusCode, 502)
  assert.equal(r.json().error.code, 'bad_recipe')
  assert.equal(t.store.getCache('x', 1), null)
  await t.close()
})

test('not a recipe', async () => {
  const t = await makeApp({ provider: new FakeProvider({ is_recipe: false }) })
  const r = await post(t.app, '/v1/recipe/link', { url: YT })
  assert.equal(r.statusCode, 422)
  assert.equal(r.json().error.code, 'not_a_recipe')
  await t.close()
})

test('Instagram: the caption is read automatically from a share link, no pasting', async () => {
  const t = await makeApp()
  const r = await post(t.app, '/v1/recipe/link', { url: 'https://www.instagram.com/share/SHARE1' })
  assert.equal(r.statusCode, 200)
  assert.equal(r.json().source, 'instagram')
  await t.close()
})

test('Instagram: a reel whose caption is only a title is refused honestly, not invented, and costs nothing', async () => {
  const t = await makeApp()
  const r = await post(t.app, '/v1/recipe/link', { url: 'https://www.instagram.com/share/SHARE2' })
  assert.equal(r.statusCode, 422)
  assert.equal(r.json().error.code, 'reel_no_recipe')
  assert.match(r.json().error.message, /Dosa Chicken/)
  assert.equal(t.store.remaining(uid(), 5), 5)
  const gone = await post(t.app, '/v1/recipe/link', { url: 'https://www.instagram.com/reel/NOPE404/' })
  assert.equal(gone.json().error.code, 'instagram_private')
  await t.close()
})

test('Instagram: a pasted caption still works as the fallback', async () => {
  const t = await makeApp()
  const ok = await post(t.app, '/v1/recipe/link', { url: 'https://www.instagram.com/reel/ABC123/', caption: '3 eggs, 1 onion, turmeric, chilli. Boil eggs, fry onion, add spices, simmer.' })
  assert.equal(ok.statusCode, 200)
  assert.equal(ok.json().source, 'instagram')
  await t.close()
})

test('a normal recipe page is read, with JSON-LD passed through', async () => {
  const p = new FakeProvider(goodRaw({ language_code: 'en', language_name: 'English' }))
  const fetchPage = async () => ({ title: 'Egg curry', text: 'x'.repeat(300), jsonld: { '@type': 'Recipe', name: 'Egg curry' } })
  const t = await makeApp({ provider: p, fetchPage })
  const r = await post(t.app, '/v1/recipe/link', { url: 'https://example.com/egg-curry' })
  assert.equal(r.statusCode, 200)
  assert.match(p.calls[0].parts[0].text, /Structured recipe data/)
  await t.close()
})

test('a pasted private address never reaches the network', async () => {
  const t = await makeApp({ fetchPage: undefined })
  const r = await post(t.app, '/v1/recipe/link', { url: 'http://169.254.169.254/latest/meta-data/' })
  assert.equal(r.statusCode, 400)
  assert.equal(r.json().error.code, 'bad_url')
  await t.close()
})

test('daily limit stops fresh recipes but cached ones still open', async () => {
  const p = new FakeProvider(goodRaw())
  const t = await makeApp({ provider: p, cfg: { deviceDailyLimit: 2 } })
  const ids = ['aaaaaaaaaaa', 'bbbbbbbbbbb', 'ccccccccccc']
  assert.equal((await post(t.app, '/v1/recipe/link', { url: `https://youtu.be/${ids[0]}` })).statusCode, 200)
  assert.equal((await post(t.app, '/v1/recipe/link', { url: `https://youtu.be/${ids[1]}` })).statusCode, 200)
  const over = await post(t.app, '/v1/recipe/link', { url: `https://youtu.be/${ids[2]}` })
  assert.equal(over.statusCode, 429)
  assert.equal(over.json().error.code, 'daily_limit')
  assert.equal((await post(t.app, '/v1/recipe/link', { url: `https://youtu.be/${ids[0]}` })).json().cached, true)
  assert.equal((await t.app.inject({ url: '/v1/quota', headers: H() })).json().remaining, 0)
  await t.close()
})

test('our own failures give the slot back', async () => {
  const t = await makeApp({ provider: new FakeProvider(new HttpError(504, 'timeout', 'slow')) })
  const r = await post(t.app, '/v1/recipe/link', { url: YT })
  assert.equal(r.statusCode, 504)
  assert.equal(t.store.remaining(uid(), 5), 5)
  await t.close()
})

test('notes: English only, long enough, scaled to "makes", never cached', async () => {
  const p = new FakeProvider(goodRaw({ language_code: 'en', language_name: 'English' }))
  const t = await makeApp({ provider: p })
  const ok = await post(t.app, '/v1/recipe/note', { text: '4 eggs, 1 onion, turmeric and chilli. Boil eggs, fry onion, add spices, simmer 10 min.', makes: 3 })
  assert.equal(ok.statusCode, 200)
  assert.match(p.calls[0].parts[0].text, /feeds 3 people/)
  const tel = await post(t.app, '/v1/recipe/note', { text: 'ఉల్లిపాయ వేయించండి చికెన్ వేసి ఇరవై నిమిషాలు ఉడికించండి' })
  assert.equal(tel.json().error.code, 'note_not_english')
  const short = await post(t.app, '/v1/recipe/note', { text: 'eggs' })
  assert.equal(short.json().error.code, 'note_too_short')
  assert.equal(p.calls.length, 1)
  await t.close()
})

test('sign-in is required and bodies are checked', async () => {
  const t = await makeApp()
  const anon = await t.app.inject({ method: 'POST', url: '/v1/recipe/link', payload: { url: YT } })
  assert.equal(anon.statusCode, 401)
  assert.equal(anon.json().error.code, 'signed_out')
  assert.equal((await post(t.app, '/v1/recipe/link', { nope: 1 })).json().error.code, 'bad_request')
  assert.equal((await post(t.app, '/v1/recipe/link', { url: 'x'.repeat(3000) })).statusCode, 400)
  await t.close()
})

test('without a Gemini key the API says so instead of crashing', async () => {
  const provider = new GeminiProvider({ key: '', model: 'm' })
  const t = await makeApp({ provider })
  assert.equal((await t.app.inject({ url: '/v1/health' })).json().reader, 'not_configured')
  const r = await post(t.app, '/v1/recipe/link', { url: YT })
  assert.equal(r.statusCode, 503)
  assert.equal(t.store.remaining(uid(), 5), 5)
  await t.close()
})

test('Gemini REST call: key in a header only, schema attached, errors never leak', async () => {
  let seen
  const fetchImpl = async (url, init) => { seen = { url, init }; return { status: 200, ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(goodRaw()) }] } }] }) } }
  const g = new GeminiProvider({ key: 'SECRET-KEY', model: 'gemini-test', fetchImpl })
  const out = await g.generate({ system: 's', parts: [{ text: 'hi' }] })
  assert.equal(out.title, 'Egg Curry')
  assert.match(seen.url, /models\/gemini-test:generateContent$/)
  assert.doesNotMatch(seen.url, /SECRET-KEY/)
  assert.equal(seen.init.headers['x-goog-api-key'], 'SECRET-KEY')
  const body = JSON.parse(seen.init.body)
  assert.equal(body.generationConfig.responseMimeType, 'application/json')
  assert.equal(body.generationConfig.responseSchema.type, 'OBJECT')

  const mk = (status, extra = {}) => new GeminiProvider({ key: 'K', model: 'm', fetchImpl: async () => ({ status, ok: status < 300, text: async () => 'SECRET-KEY leaked?', json: async () => extra }) })
  await assert.rejects(mk(429).generate({ system: 's', parts: [] }), { code: 'busy' })
  await assert.rejects(mk(500).generate({ system: 's', parts: [] }), (e) => e.code === 'llm_error' && !/SECRET/.test(e.message))
  await assert.rejects(mk(200, { promptFeedback: { blockReason: 'SAFETY' } }).generate({ system: 's', parts: [] }), { code: 'blocked' })
  await assert.rejects(mk(200, { candidates: [] }).generate({ system: 's', parts: [] }), { code: 'llm_empty' })
  await assert.rejects(mk(200, { candidates: [{ content: { parts: [{ text: 'not json' }] } }] }).generate({ system: 's', parts: [] }), { code: 'llm_bad_output' })
})

test('when the first model is overloaded the next one answers', async () => {
  const seen = []
  const fetchImpl = async (url) => {
    seen.push(url.match(/models\/([^:]+):/)[1])
    if (seen.length <= 2) return { status: 503, ok: false, text: async () => 'overloaded', json: async () => ({}) }
    return { status: 200, ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(goodRaw()) }] } }] }) }
  }
  const g = new GeminiProvider({ key: 'K', models: ['model-a', 'model-b'], fetchImpl, retryDelayMs: 0 })
  assert.equal((await g.generate({ system: 's', parts: [] })).title, 'Egg Curry')
  assert.deepEqual(seen, ['model-a', 'model-a', 'model-b']) // one retry on the same model, then the next model
  // a blocked answer is final: no point asking another model the same thing
  const blocked = new GeminiProvider({ key: 'K', models: ['a', 'b'], fetchImpl: async () => ({ status: 200, ok: true, json: async () => ({ promptFeedback: { blockReason: 'SAFETY' } }) }) })
  await assert.rejects(blocked.generate({ system: 's', parts: [] }), { code: 'blocked' })
  // every model failing gives the last honest error
  const allBusy = new GeminiProvider({ key: 'K', models: ['a', 'b'], retryDelayMs: 0, fetchImpl: async () => ({ status: 429, ok: false, text: async () => '', json: async () => ({}) }) })
  await assert.rejects(allBusy.generate({ system: 's', parts: [] }), { code: 'busy' })
  // every model "high demand" (503): busy too, in plain words, not "had a problem"
  const all503 = new GeminiProvider({ key: 'K', models: ['a', 'b'], retryDelayMs: 0, fetchImpl: async () => ({ status: 503, ok: false, text: async () => 'high demand', json: async () => ({}) }) })
  await assert.rejects(all503.generate({ system: 's', parts: [] }), (e) => e.code === 'busy' && /overloaded/.test(e.message))
})

test('a silent video (no speech, no on-screen text) is accepted and labelled "No speech"', async () => {
  for (const [code, name] of [['zxx', 'No speech'], ['und', 'Unknown'], ['none', 'No speech']]) {
    const t = await makeApp({ provider: new FakeProvider(goodRaw({ language_code: code, language_name: name })) })
    const r = await post(t.app, '/v1/recipe/link', { url: YT })
    assert.equal(r.statusCode, 200, code)
    assert.deepEqual([r.json().recipe.language_code, r.json().recipe.language_name], ['zxx', 'No speech'])
    await t.close()
  }
})

test('a video with only background music (nobody talks) is accepted even if its on-screen text is Korean', async () => {
  const t = await makeApp({ provider: new FakeProvider(goodRaw({ someone_talks: false, language_code: 'ko', language_name: 'Korean' })) })
  const r = await post(t.app, '/v1/recipe/link', { url: YT })
  assert.equal(r.statusCode, 200)
  assert.deepEqual([r.json().recipe.language_code, r.json().recipe.language_name], ['zxx', 'No speech'])
  await t.close()
  const t2 = await makeApp({ provider: new FakeProvider(goodRaw({ someone_talks: true, language_code: 'ko', language_name: 'Korean' })) })
  assert.equal((await post(t2.app, '/v1/recipe/link', { url: YT })).json().error.code, 'language_not_supported')
  await t2.close()
})

const videoPost = (app, bytes, type = 'video/mp4', token = H()) => app.inject({ method: 'POST', url: '/v1/recipe/video?used=Basil', headers: { 'content-type': type, ...token }, payload: bytes })

test('a chosen video is uploaded, read like a YouTube video, then deleted from Gemini', async () => {
  const p = new FakeProvider(goodRaw())
  const t = await makeApp({ provider: p })
  const vid = Buffer.alloc(200000, 7)
  const r = await videoPost(t.app, vid)
  assert.equal(r.statusCode, 200, r.body)
  assert.equal(r.json().source, 'video')
  assert.equal(p.uploads.length, 1)
  assert.equal(p.uploads[0].size, vid.length)
  assert.deepEqual(p.deleted, ['files/fake1'])
  assert.ok(p.calls[0].parts.some((x) => x.file_data?.file_uri === 'https://example.invalid/files/fake1'))
  // the same video again comes from the cache: no second upload, no recipe used up
  const before = t.store.remaining(uid(), 5)
  const again = await videoPost(t.app, vid)
  assert.equal(again.json().cached, true)
  assert.equal(p.uploads.length, 1)
  assert.equal(t.store.remaining(uid(), 5), before)
  await t.close()
})

test('videos: wrong type, too long, and signed-out are refused', async () => {
  const p = new FakeProvider(goodRaw())
  const t = await makeApp({ provider: p })
  assert.equal((await videoPost(t.app, Buffer.alloc(20000), 'image/png')).statusCode, 415)
  p.videoSeconds = 3600
  const long = await videoPost(t.app, Buffer.alloc(20000, 1))
  assert.equal(long.json().error.code, 'video_too_long')
  assert.deepEqual(p.deleted, ['files/fake1']) // deleted even when refused
  assert.equal((await videoPost(t.app, Buffer.alloc(20000, 2), 'video/mp4', {})).statusCode, 401)
  await t.close()
})

test('a read survives the phone locking: the same rid never reads twice, and its result can be fetched', async () => {
  const p = new FakeProvider(goodRaw())
  const t = await makeApp({ provider: p })
  const note = { text: 'Egg curry: boil 4 eggs, fry onions, add turmeric and chilli, simmer ten minutes.', rid: 'rid-12345678' }
  const [a, b] = await Promise.all([1, 2].map(() => t.app.inject({ method: 'POST', url: '/v1/recipe/note', headers: H(), payload: note })))
  assert.equal(a.statusCode, 200, a.body); assert.equal(b.statusCode, 200)
  const reads = p.calls.filter((c) => c.schema?.title !== 'food_matches').length
  assert.equal(reads, 1) // one read for both requests
  const got = await t.app.inject({ method: 'GET', url: '/v1/recipe/job/rid-12345678', headers: H() })
  assert.equal(got.statusCode, 200); assert.equal(got.json().recipe.title, a.json().recipe.title)
  assert.equal((await t.app.inject({ method: 'GET', url: '/v1/recipe/job/rid-unknown1', headers: H() })).statusCode, 404)
  // someone else can't fetch it
  assert.equal((await t.app.inject({ method: 'GET', url: '/v1/recipe/job/rid-12345678', headers: H('other-person') })).statusCode, 404)
  await t.close()
})

test('an edited recipe gets its nutrition again: matched foods reused, new ones matched, nothing charged', async () => {
  const p = new FakeProvider(goodRaw())
  const t = await makeApp({ provider: p })
  const first = (await t.app.inject({ method: 'POST', url: '/v1/recipe/note', headers: H(), payload: { text: 'Egg curry: boil 4 eggs, fry onions, add turmeric and chilli, simmer ten minutes.' } })).json()
  const before = t.store.remaining(uid(), 50)
  const r = first.recipe
  const ings = r.ingredients.map((g) => ({ key: g.key, name: g.name, grams: g.key === 'egg' ? g.grams * 2 : g.grams, eaten_fraction: g.eaten_fraction }))
  const matched = r.nutrition.matched.map((m) => ({ ...m, name: r.ingredients.find((g) => g.key === m.key).name }))
  const calls = p.matchCalls.length
  const res = await t.app.inject({ method: 'POST', url: '/v1/recipe/nutrition', headers: H(), payload: { base_servings: r.base_servings, ingredients: ings, matched } })
  assert.equal(res.statusCode, 200, res.body)
  assert.equal(p.matchCalls.length, calls) // nothing new: no model call
  assert.ok(res.json().nutrition.per_serving.kcal > r.nutrition.per_serving.kcal) // twice the eggs
  const more = await t.app.inject({ method: 'POST', url: '/v1/recipe/nutrition', headers: H(), payload: { base_servings: r.base_servings, ingredients: [...ings, { key: 'butter', name: 'Butter', grams: 20 }], matched } })
  assert.equal(more.statusCode, 200)
  assert.equal(p.matchCalls.length, calls + 1) // only the new one asked about
  assert.equal(t.store.remaining(uid(), 50), before)
  assert.equal((await t.app.inject({ method: 'POST', url: '/v1/recipe/nutrition', payload: { base_servings: 2, ingredients: [] } })).statusCode, 401)
  await t.close()
})

test('the model describes the dish picture; a bad description is dropped, never trusted', async () => {
  const { validateRecipe } = await import('../src/recipe.js')
  const ok = validateRecipe(goodRaw({ title: 'Palak Corn Cheese Sandwich', picture: { form: 'sandwich', main: 'veg', colour: 'green', cheese: true } }))
  assert.deepEqual(ok.recipe.picture, { form: 'sandwich', main: 'veg', colour: 'green', cheese: true })
  assert.equal(validateRecipe(goodRaw({ picture: { form: 'spaceship', main: 'veg', colour: 'green' } })).recipe.picture, null)
  assert.equal(validateRecipe(goodRaw()).recipe.picture, null) // older answers without one still work
})

test('older recipes get their picture described in one call; nonsense answers are dropped; nothing charged', async () => {
  const p = new FakeProvider(goodRaw())
  const t = await makeApp({ provider: p })
  const before = t.store.remaining(uid(), 50)
  const r = await t.app.inject({ method: 'POST', url: '/v1/recipe/pictures', headers: H(), payload: { recipes: [{ id: 'a1', title: 'Palak Corn Cheese Sandwich', ingredients: ['Spinach', 'Cheese'] }, { id: 'b2', title: 'Mystery' }] } })
  assert.equal(r.statusCode, 200, r.body)
  assert.deepEqual(r.json().pictures, { a1: { form: 'sandwich', main: 'veg', colour: 'green', cheese: true } })
  assert.equal(p.pictureCalls, 1)
  assert.equal(t.store.remaining(uid(), 50), before)
  assert.equal((await t.app.inject({ method: 'POST', url: '/v1/recipe/pictures', payload: { recipes: [{ id: 'x', title: 'y' }] } })).statusCode, 401)
  await t.close()
})

test('a read that fails with a request id answers the error and never brings the server down', async () => {
  let unhandled = null
  const onUnhandled = (e) => { unhandled = e }
  process.on('unhandledRejection', onUnhandled)
  const p = new FakeProvider(goodRaw({ is_recipe: false }))
  const t = await makeApp({ provider: p })
  const r = await t.app.inject({ method: 'POST', url: '/v1/recipe/note', headers: H(), payload: { text: 'This is a shopping list, not a recipe at all: milk, bread, eggs, soap.', rid: 'rid-fail-0001' } })
  assert.equal(r.statusCode, 422, r.body)
  await new Promise((res) => setTimeout(res, 50))
  assert.equal(unhandled, null, String(unhandled))
  const again = await t.app.inject({ method: 'GET', url: '/v1/recipe/job/rid-fail-0001', headers: H() })
  assert.equal(again.statusCode, 422) // the same answer, kept for the app to collect
  process.off('unhandledRejection', onUnhandled)
  await t.close()
})

test('a YouTube video Google may not watch says so plainly and is not retried on every model', async () => {
  let calls = 0
  const fetchImpl = async () => { calls++; return { status: 403, ok: false, text: async () => '{"error":{"code":403,"message":"The caller does not have permission","status":"PERMISSION_DENIED"}}', json: async () => ({}) } }
  const g = new GeminiProvider({ key: 'K', models: ['a', 'b', 'c'], fetchImpl, retryDelayMs: 1 })
  await assert.rejects(g.generate({ system: 's', parts: [{ file_data: { file_uri: 'https://www.youtube.com/watch?v=abc' } }, { text: 'x' }] }), (e) => e.code === 'video_unavailable' && e.status === 422)
  assert.equal(calls, 1)
  // the same 403 on a typed note is not about a video: stays the generic error
  await assert.rejects(g.generate({ system: 's', parts: [{ text: 'note' }] }), (e) => e.code === 'llm_error')
})

// ---- videos that teach several dishes: each dish becomes its own recipe
const multi = (args) => {
  const ask = args.parts.map((p) => p.text || '').join(' ')
  const only = ask.match(/Write the recipe for "([^"]+)" ONLY/)?.[1]
  if (only === 'Tomato Rice') return goodRaw({ title: 'Tomato Rice', language_code: 'kn', language_name: 'Kannada', swatch_preferences: ['Chilli'], other_dishes: [{ title: 'Should be ignored', start: '', end: '' }] })
  if (only === 'Coconut Rice') return goodRaw({ title: 'Coconut Rice', language_code: 'kn', language_name: 'Kannada', swatch_preferences: ['Chilli'] })
  if (only === 'Broken Dish') return { is_recipe: true, title: 'x' }
  return goodRaw({ title: 'Lemon Rice', language_code: 'kn', language_name: 'Kannada', swatch_preferences: ['Chilli'], dishes: [{ title: 'Lemon Rice', start: '00:10', end: '03:09' },
    { title: 'Tomato Rice', start: '03:10', end: '06:40' }, { title: 'Coconut Rice', start: '06:41', end: '9:99x' }, { title: 'lemon rice', start: '', end: '' }] })
}

test('a video with three dishes comes back as three recipes, for the price of one read', async () => {
  const p = new FakeProvider(multi)
  const t = await makeApp({ provider: p })
  const r = await post(t.app, '/v1/recipe/link', { url: YT, used: [] })
  assert.equal(r.statusCode, 200)
  const b = r.json()
  assert.deepEqual(b.recipes.map((x) => x.title), ['Lemon Rice', 'Tomato Rice', 'Coconut Rice'])
  assert.equal(b.recipe.title, 'Lemon Rice') // older apps read only this
  assert.equal(b.remaining, 4) // one read, not three
  assert.equal(p.calls.length, 3)
  // dish 2 is asked for by name and time, with the same video
  const second = p.calls.find((c) => c.parts.some((x) => /"Tomato Rice" ONLY/.test(x.text || '')))
  assert.match(second.parts.at(-1).text, /from about 03:10 to 06:40/)
  assert.equal(second.parts[0].file_data.file_uri, p.calls[0].parts[0].file_data.file_uri)
  // a bad time is dropped, not passed on
  assert.doesNotMatch(p.calls.find((c) => /"Coconut Rice" ONLY/.test(c.parts.at(-1).text || '')).parts.at(-1).text, /9:99x/)
  // every dish: its own colour, nutrition, and the language of the video
  assert.deepEqual(b.recipes.map((x) => x.swatch), ['Chilli', 'Saffron', 'Turmeric'])
  assert.ok(b.recipes.every((x) => x.nutrition && x.language_name === 'Kannada'))
  assert.ok(b.recipes.every((x) => !('other_dishes' in x)))
  // the next person gets all three from the cache
  const again = (await post(t.app, '/v1/recipe/link', { url: YT }, H('device-two-2222'))).json()
  assert.equal(again.cached, true)
  assert.equal(again.recipes.length, 3)
  assert.equal(p.calls.length, 3)
  await t.close()
})

test('a dish that cannot be read is left out; the rest are kept', async () => {
  const p = new FakeProvider((args) => {
    const only = args.parts.map((x) => x.text || '').join(' ').match(/Write the recipe for "([^"]+)" ONLY/)?.[1]
    if (only === 'Broken Dish') return { is_recipe: true, title: 'x' }
    return goodRaw(only ? { title: only } : { other_dishes: [{ title: 'Broken Dish', start: '', end: '' }, { title: 'Pulao', start: '', end: '' }] })
  })
  const t = await makeApp({ provider: p })
  const b = (await post(t.app, '/v1/recipe/link', { url: YT })).json()
  assert.deepEqual(b.recipes.map((x) => x.title), ['Egg Curry', 'Pulao'])
  await t.close()
})

test('a single dish still comes back as one recipe, in both fields', async () => {
  const t = await makeApp()
  const b = (await post(t.app, '/v1/recipe/link', { url: YT })).json()
  assert.equal(b.recipes.length, 1)
  assert.equal(b.recipes[0].title, b.recipe.title)
  await t.close()
})

// ---- the video's own title and description (YouTube Data API, the person's own key)
test('with a YouTube key, the real title and description go to the reader; the key never does', async () => {
  const p = new FakeProvider(goodRaw())
  const asked = []
  const ytFetch = async (url) => { asked.push(url); return { ok: true, json: async () => ({ items: [{ snippet: { title: 'Dhaba Style Egg Curry | ఎగ్ కర్రీ #shorts', description: 'Ingredients: 4 eggs, 2 onions' } }] }) } }
  const t = await makeApp({ provider: p, ytFetch, cfg: { youtubeKey: 'YTKEY123' } })
  assert.equal((await post(t.app, '/v1/recipe/link', { url: YT })).statusCode, 200)
  assert.match(asked[0], /videos\?part=snippet&id=dQw4w9WgXcQ&key=YTKEY123/)
  const text = p.calls[0].parts.at(-1).text
  assert.match(text, /exactly as the creator wrote it: Dhaba Style Egg Curry \| ఎగ్ కర్రీ #shorts/)
  assert.match(text, /Ingredients: 4 eggs, 2 onions/)
  assert.ok(!JSON.stringify(p.calls).includes('YTKEY123'))
  // cached next time: YouTube isn't asked again
  await post(t.app, '/v1/recipe/link', { url: YT }, H('device-two-2222'))
  assert.equal(asked.length, 1)
  await t.close()
})

test('a bad or missing YouTube key never stops a read', async () => {
  for (const ytFetch of [async () => ({ ok: false, status: 400, json: async () => ({}) }), async () => { throw new Error('down') }]) {
    const p = new FakeProvider(goodRaw())
    const t = await makeApp({ provider: p, ytFetch, cfg: { youtubeKey: 'BAD' } })
    assert.equal((await post(t.app, '/v1/recipe/link', { url: YT })).statusCode, 200)
    assert.doesNotMatch(p.calls[0].parts.at(-1).text, /creator wrote/)
    await t.close()
  }
  const p = new FakeProvider(goodRaw())
  let called = false
  const t = await makeApp({ provider: p, ytFetch: async () => { called = true } })
  assert.equal((await post(t.app, '/v1/recipe/link', { url: YT })).statusCode, 200)
  assert.equal(called, false) // no key: YouTube is never asked
  await t.close()
})

test('a model out of its daily quota is skipped at once, and on later reads until the reset', async () => {
  const { nextQuotaReset } = await import('../src/llm.js')
  // 2026-12-03 12:00 UTC -> midnight in California = 2026-12-04 08:00 UTC (winter)
  assert.equal(new Date(nextQuotaReset(Date.UTC(2026, 11, 3, 12))).toISOString(), '2026-12-04T08:00:00.000Z')
  assert.equal(new Date(nextQuotaReset(Date.UTC(2026, 6, 3, 12))).toISOString(), '2026-07-04T07:00:00.000Z') // summer
  let clock = Date.UTC(2026, 11, 3, 12)
  const seen = []
  const ok = { status: 200, ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(goodRaw()) }] } }] }) }
  const fetchImpl = async (url) => {
    const m = url.match(/models\/([^:]+):/)[1]; seen.push(m)
    if (m === 'a') return { status: 429, ok: false, text: async () => '{"error":{"status":"RESOURCE_EXHAUSTED","details":[{"quotaId":"GenerateRequestsPerDayPerProjectPerModel-FreeTier"}]}}' }
    return ok
  }
  const g = new GeminiProvider({ key: 'K', models: ['a', 'b'], fetchImpl, retryDelayMs: 0, now: () => clock })
  await g.generate({ system: 's', parts: [] })
  assert.deepEqual(seen, ['a', 'b']) // no second try on a
  await g.generate({ system: 's', parts: [] })
  assert.deepEqual(seen, ['a', 'b', 'b']) // a skipped
  clock = Date.UTC(2026, 11, 4, 8, 1) // after the reset: a is tried again
  await g.generate({ system: 's', parts: [] })
  assert.deepEqual(seen.slice(3), ['a', 'b'])
  // everything used up: says so plainly
  const all = new GeminiProvider({ key: 'K', models: ['a'], fetchImpl, retryDelayMs: 0, now: () => clock })
  await assert.rejects(all.generate({ system: 's', parts: [] }), (e) => e.code === 'busy' && /today’s free recipe reading/.test(e.message))
  await assert.rejects(all.generate({ system: 's', parts: [] }), (e) => e.code === 'busy' && /today’s free recipe reading/.test(e.message))
})

test('used-up models are remembered across a restart (kept in the database)', async () => {
  const { Store } = await import('../src/store.js')
  const store = new Store(':memory:')
  const clock = Date.UTC(2026, 11, 3, 12)
  const seen = []
  const fetchImpl = async (url) => {
    const m = url.match(/models\/([^:]+):/)[1]; seen.push(m)
    if (m === 'a') return { status: 429, ok: false, text: async () => 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }
    return { status: 200, ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: '{}' }] } }] }) }
  }
  await new GeminiProvider({ key: 'K', models: ['a', 'b'], fetchImpl, retryDelayMs: 0, now: () => clock, store }).generate({ system: 's', parts: [] })
  // "restart": a brand-new provider on the same database skips a straight away
  await new GeminiProvider({ key: 'K', models: ['a', 'b'], fetchImpl, retryDelayMs: 0, now: () => clock, store }).generate({ system: 's', parts: [] })
  assert.deepEqual(seen, ['a', 'b', 'b'])
  // after the reset it is forgotten
  assert.equal(store.spentModels(Date.UTC(2026, 11, 4, 8, 1)).size, 0)
  store.close()
})

// ---- Groq: the backup for text-only work
test('Gemini schema becomes standard JSON Schema for Groq', async () => {
  const { toJsonSchema } = await import('../src/groq.js')
  const { RESPONSE_SCHEMA } = await import('../src/recipe.js')
  const j = toJsonSchema(RESPONSE_SCHEMA)
  assert.equal(j.type, 'object')
  assert.equal(j.properties.ingredients.type, 'array')
  assert.equal(j.properties.ingredients.items.properties.qty.type, 'number')
  assert.ok(!('propertyOrdering' in j))
  assert.ok(j.required.includes('steps'))
})

test('when Gemini is busy, a text read goes to Groq; a video never does', async () => {
  const { GroqProvider, FallbackProvider } = await import('../src/groq.js')
  const sent = []
  const groqFetch = async (url, init) => { sent.push(JSON.parse(init.body)); return { status: 200, ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify(goodRaw()) } }] }) } }
  const groq = new GroqProvider({ key: 'GSK', models: ['m1'], fetchImpl: groqFetch })
  const busyGemini = { configured: true, models: ['g1'], async generate() { const e = new HttpError(503, 'busy', 'busy'); throw e } }
  const p = new FallbackProvider(busyGemini, groq)
  const out = await p.generate({ system: 'S', parts: [{ text: 'a note' }], history: [{ role: 'model', parts: [{ text: '{}' }] }, { role: 'user', parts: [{ text: 'fix it' }] }], schema: { type: 'OBJECT', properties: { a: { type: 'STRING' } } } })
  assert.equal(out.title, 'Egg Curry')
  assert.deepEqual(sent[0].messages.map((m) => m.role), ['system', 'user', 'assistant', 'user'])
  assert.equal(sent[0].response_format.json_schema.schema.properties.a.type, 'string')
  assert.equal(sent[0].response_format.json_schema.strict, true)
  assert.equal(sent[0].response_format.json_schema.schema.additionalProperties, false)
  assert.deepEqual(sent[0].response_format.json_schema.schema.required, ['a'])
  // a video: Gemini's error stands, Groq is never asked
  await assert.rejects(p.generate({ system: 'S', parts: [{ file_data: { file_uri: 'https://www.youtube.com/watch?v=x' } }, { text: 'watch' }] }), { code: 'busy' })
  assert.equal(sent.length, 1)
  // a content problem (blocked) is final, not a reason to ask someone else
  const blocked = new FallbackProvider({ configured: true, async generate() { throw new HttpError(422, 'blocked', 'no') } }, groq)
  await assert.rejects(blocked.generate({ system: 'S', parts: [{ text: 'x' }] }), { code: 'blocked' })
  assert.equal(sent.length, 1)
})

test('text: Gemini main models, then Groq, then the lesser Gemini models; videos never go to Groq', async () => {
  const { FallbackProvider } = await import('../src/groq.js')
  const tried = []
  const gemini = { configured: true, models: ['main1', 'main2', 'lite1', 'lite2'], async generate(a) { tried.push('gemini:' + a.models.join('+')); throw new HttpError(503, 'busy', 'b') } }
  let groqOk = false
  const groq = { configured: true, async generate() { tried.push('groq'); if (groqOk) return { ok: 1 }; throw new HttpError(503, 'busy', 'b') } }
  const p = new FallbackProvider(gemini, groq)
  await assert.rejects(p.generate({ system: 's', parts: [{ text: 'note' }] }), { code: 'busy' })
  assert.deepEqual(tried, ['gemini:main1+main2', 'groq', 'gemini:lite1+lite2'])
  tried.length = 0; groqOk = true
  assert.deepEqual(await p.generate({ system: 's', parts: [{ text: 'note' }] }), { ok: 1 })
  assert.deepEqual(tried, ['gemini:main1+main2', 'groq']) // the lesser Gemini models aren't needed
  tried.length = 0
  const video = { system: 's', parts: [{ file_data: { file_uri: 'https://www.youtube.com/watch?v=x' } }] }
  gemini.generate = async (a) => { tried.push('gemini:' + (a.models || ['all']).join('+')); throw new HttpError(503, 'busy', 'b') }
  await assert.rejects(p.generate(video), { code: 'busy' })
  assert.deepEqual(tried, ['gemini:all'])
})

test('light jobs (nutrition, pictures) go to Groq, then lite, then other lesser models, and the main models only last', async () => {
  const { FallbackProvider } = await import('../src/groq.js')
  const tried = []
  const gemini = { configured: true, models: ['main1', 'main2', 'flash3', 'lite1', 'lite2'], async generate(a) { tried.push('gemini:' + a.models.join('+')); if ('light' in a) throw new Error('light leaked'); throw new HttpError(429, 'busy', 'b') } }
  let groqOk = false
  const groq = { configured: true, async generate(a) { tried.push('groq'); if ('light' in a) throw new Error('light leaked'); if (groqOk) return { ok: 1 }; throw new HttpError(503, 'busy', 'b') } }
  const p = new FallbackProvider(gemini, groq)
  await assert.rejects(p.generate({ light: true, system: 's', parts: [{ text: 'match these' }] }), { code: 'busy' })
  assert.deepEqual(tried, ['groq', 'gemini:lite1+lite2', 'gemini:flash3', 'gemini:main1+main2'])
  tried.length = 0; groqOk = true
  assert.deepEqual(await p.generate({ light: true, system: 's', parts: [{ text: 'match these' }] }), { ok: 1 })
  assert.deepEqual(tried, ['groq']) // no Gemini request spent at all
  // a recipe read still starts on the main models
  tried.length = 0; groqOk = false
  await assert.rejects(p.generate({ system: 's', parts: [{ text: 'note' }] }), { code: 'busy' })
  assert.deepEqual(tried, ['gemini:main1+main2', 'groq', 'gemini:flash3+lite1+lite2'])
})
