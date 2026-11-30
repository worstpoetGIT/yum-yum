import test from 'node:test'
import assert from 'node:assert/strict'
import { detectScript, isEnglishNote, supportedCode } from '../src/languages.js'
import { classifyUrl, isPrivateAddress, assertPublicHost } from '../src/urls.js'
import { extractJsonLdRecipe, htmlToText } from '../src/web.js'
import { pickSwatch, validateRecipe } from '../src/recipe.js'
import { Store } from '../src/store.js'
import { goodRaw } from './helpers.js'

test('supportedCode understands codes and names, refuses the rest', () => {
  for (const [x, c] of [['te', 'te'], ['Telugu', 'te'], ['HINDI', 'hi'], ['ta-IN', 'ta'], ['kn', 'kn'], ['Malayalam', 'ml'], ['en_US', 'en']]) assert.equal(supportedCode(x), c, x)
  for (const x of ['fr', 'French', 'ja', '', null, undefined, 42]) assert.equal(supportedCode(x), null, String(x))
})

test('detectScript finds each supported Indian script', () => {
  assert.equal(detectScript('ఉల్లిపాయ వేయించండి'), 'te')
  assert.equal(detectScript('प्याज को भूनें'), 'hi')
  assert.equal(detectScript('வெங்காயத்தை வதக்கவும்'), 'ta')
  assert.equal(detectScript('ಈರುಳ್ಳಿ ಹುರಿಯಿರಿ'), 'kn')
  assert.equal(detectScript('ഉള്ളി വഴറ്റുക'), 'ml')
  assert.equal(detectScript('fry the onions'), null)
})

test('typed notes must be English', () => {
  assert.equal(isEnglishNote('2 cups rice, fry onion till brown, add chicken 20 min'), true)
  assert.equal(isEnglishNote('Add ½ tsp salt at 180°C – stir'), true)
  assert.equal(isEnglishNote('ఉల్లిపాయ వేయించండి చికెన్ వేసి 20 నిమిషాలు'), false)
  assert.equal(isEnglishNote('12345 !!!'), false)
})

test('classifyUrl handles YouTube, Instagram and plain pages', () => {
  assert.deepEqual(classifyUrl('https://youtu.be/dQw4w9WgXcQ?t=5'), { type: 'youtube', id: 'dQw4w9WgXcQ', canonical: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' })
  assert.equal(classifyUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=x').id, 'dQw4w9WgXcQ')
  assert.equal(classifyUrl('https://www.youtube.com/shorts/dQw4w9WgXcQ').type, 'youtube')
  assert.equal(classifyUrl('https://m.youtube.com/watch?v=dQw4w9WgXcQ').type, 'youtube')
  assert.equal(classifyUrl('https://www.instagram.com/reel/ABC123/?igsh=zz').type, 'instagram')
  assert.equal(classifyUrl('https://example.com/recipe#top').canonical, 'https://example.com/recipe')
  for (const bad of ['not a url', 'ftp://x.com/a', 'javascript:alert(1)', 'https://www.youtube.com/watch', 'https://youtu.be/short']) assert.throws(() => classifyUrl(bad), { code: 'bad_url' }, bad)
})

test('SSRF guard refuses private and local addresses', async () => {
  for (const a of ['127.0.0.1', '10.0.0.5', '192.168.1.9', '172.16.0.1', '169.254.169.254', '100.100.5.5', '::1', 'fd00::1']) assert.equal(isPrivateAddress(a), true, a)
  for (const a of ['8.8.8.8', '151.101.1.1']) assert.equal(isPrivateAddress(a), false, a)
  await assert.rejects(assertPublicHost('localhost'), { code: 'bad_url' })
  await assert.rejects(assertPublicHost('169.254.169.254'), { code: 'bad_url' })
  await assert.rejects(assertPublicHost('sneaky.example', async () => [{ address: '10.1.1.1' }]), { code: 'bad_url' })
  await assert.doesNotReject(assertPublicHost('ok.example', async () => [{ address: '93.184.216.34' }]))
})

test('web extraction prefers JSON-LD and strips page chrome', () => {
  const html = `<html><head><title>Best Dosa &amp; Chutney</title><script type="application/ld+json">{"@graph":[{"@type":"WebSite"},{"@type":"Recipe","name":"Dosa","recipeIngredient":["1 cup batter"]}]}</script></head>
    <body><nav>menu</nav><script>evil()</script><h1>Dosa</h1><p>Mix well.</p><footer>copyright</footer></body></html>`
  assert.equal(extractJsonLdRecipe(html).name, 'Dosa')
  const t = htmlToText(html)
  assert.equal(t.title, 'Best Dosa & Chutney')
  assert.match(t.text, /Mix well/)
  assert.doesNotMatch(t.text, /evil|menu|copyright/)
  assert.equal(extractJsonLdRecipe('<script type="application/ld+json">{broken</script>'), null)
})

test('a good answer passes and is cleaned', () => {
  const v = validateRecipe(goodRaw())
  assert.deepEqual(v.errors, [])
  assert.deepEqual(v.recipe.tags, ['egg', 'curry'])
  assert.equal(v.recipe.ingredients[0].grams, 200)
  assert.equal(v.recipe.ingredients[0].food_query, 'egg whole raw')
})

test('validation catches every rule the product depends on', () => {
  const bad = (mut, re) => { const r = goodRaw(); mut(r); const v = validateRecipe(r); assert.ok(v.errors.some((e) => re.test(e)), `${re} in ${JSON.stringify(v.errors)}`) }
  bad((r) => { r.steps[0].text = 'Boil {eggz} eggs in water for nine minutes until they are hard boiled.' }, /\{eggz\} is not an ingredient key/)
  bad((r) => { r.steps[2].text = 'Add the masala and cook for 30 seconds until the raw smell goes away completely.' }, /do not say "masala"/)
  bad((r) => { r.steps[2].text = 'Add the spices and cook for 30 seconds until the raw smell goes away completely.' }, /do not say "masala" or "spices"/)
  bad((r) => { r.ingredients[0].unit = 'cups' }, /unit must be one of/)
  bad((r) => { r.ingredients[1].key = 'egg' }, /used twice/)
  bad((r) => { r.ingredients[1].key = 'Onion Key' }, /lowercase/)
  bad((r) => { r.ingredients[0].qty = 0 }, /positive/)
  bad((r) => { r.steps = [] }, /steps must not be empty/)
  bad((r) => { r.steps[0].text = 'Boil.' }, /too short/)
  bad((r) => { r.base_servings = 0 }, /base_servings/)
  bad((r) => { r.ingredients[0].grams = -5 }, /grams must be/)
  bad((r) => { r.ingredients[0].eaten_fraction = 2 }, /eaten_fraction/)
  bad((r) => { r.veg = 'no' }, /veg/)
  bad((r) => { r.steps[2].covers = [] }, /covers must list/)
  bad((r) => { r.steps.pop() }, /source actions are not in any step: 5/)
  bad((r) => { r.steps[0].covers = [1, 2, 9] }, /not a source action number/)
  bad((r) => { r.steps[0].text = 'stir '.repeat(130) + '{egg}' }, /split it into smaller steps/)
  bad((r) => { r.source_actions = [] }, /source_actions must list/)
  bad((r) => { r.ingredients[2].name = 'Whole Biryani Spices (whole masala)' }, /is vague/)
  bad((r) => { r.ingredients[2].name = 'Whole spices' }, /is vague/)
  assert.equal(validateRecipe(goodRaw({ is_recipe: false })).notRecipe, true)
})

test('long ingredient keys are fine; a step grouping many quick additions is a warning, not a rejection', () => {
  const r = goodRaw()
  r.ingredients[3].key = 'kashmiri_red_chilli_powder'
  r.steps[2].text = 'Add {turmeric} of turmeric powder and {kashmiri_red_chilli_powder} of Kashmiri chilli powder, stir for 30 seconds until fragrant.'
  r.source_actions.push({ t: '', action: 'a' }, { t: '', action: 'b' }, { t: '', action: 'c' })
  r.steps[2].covers = [5, 6, 7, 8]
  const v = validateRecipe(r)
  assert.deepEqual(v.errors, [])
  assert.ok(v.warnings.some((w) => /covers 4 actions/.test(w)))
})

test('counted items lose the "of": "{egg} of eggs" becomes "{egg} eggs", weights keep it', () => {
  const r = goodRaw()
  r.steps[0].text = 'Lower {egg} of eggs into boiling water, boil 9 minutes, cool and peel without breaking the white.'
  const v = validateRecipe(r)
  assert.match(v.recipe.steps[0].text, /^Lower \{egg\} eggs/)
  assert.match(v.recipe.steps[1].text, /\{onion\} of onions/)
})

test('named spice products are not vague', () => {
  for (const n of ['Garam masala', 'Biryani masala powder', 'Sambar powder', 'Bisi bele bath powder', 'Cumin seeds']) {
    const r = goodRaw(); r.ingredients[2].name = n
    assert.deepEqual(validateRecipe(r).errors, [], n)
  }
})

test('naming the spices in the step is allowed even when the word spices appears', () => {
  const r = goodRaw()
  r.steps[2].text = 'Add the spices, {turmeric} of turmeric powder and {rcp} of red chilli powder, and cook for 30 seconds until fragrant.'
  assert.deepEqual(validateRecipe(r).errors, [])
})

test('no step cap: forty detailed steps are fine', () => {
  const r = goodRaw()
  r.source_actions = Array.from({ length: 40 }, (_, i) => ({ t: '', action: `a${i}` }))
  r.steps = Array.from({ length: 40 }, (_, i) => ({ title: `Step ${i + 1}`, text: 'Stir gently on low heat for two minutes until the surface looks glossy and even.', covers: [i + 1] }))
  assert.deepEqual(validateRecipe(r).errors, [])
})

test('pickSwatch gives each phone its own colour', () => {
  const r = { swatch_preferences: ['Turmeric', 'Chilli'] }
  assert.equal(pickSwatch(r, []), 'Turmeric')
  assert.equal(pickSwatch(r, ['Turmeric']), 'Chilli')
  assert.equal(pickSwatch(r, ['Turmeric', 'Chilli']), 'Saffron')
  assert.equal(pickSwatch({ swatch_preferences: [] }, ['Chilli']), 'Saffron')
})

test('quota: per-phone and shared limits, refunds, and cache expiry', () => {
  const s = new Store(':memory:')
  assert.equal(s.reserve('a', 2, 3, '2026-01-01').ok, true)
  assert.equal(s.reserve('a', 2, 3, '2026-01-01').remaining, 0)
  const third = s.reserve('a', 2, 3, '2026-01-01')
  assert.deepEqual([third.ok, third.reason], [false, 'device'])
  assert.equal(s.reserve('b', 2, 3, '2026-01-01').ok, true)
  const shared = s.reserve('c', 2, 3, '2026-01-01')
  assert.deepEqual([shared.ok, shared.reason], [false, 'global'])
  s.refund('b', '2026-01-01')
  assert.equal(s.reserve('c', 2, 3, '2026-01-01').ok, true)
  assert.equal(s.reserve('a', 2, 3, '2026-01-02').ok, true) // a new day starts fresh
  s.putCache('k', { x: 1 }, 1000)
  assert.deepEqual(s.getCache('k', 60, 1000 + 86400000), { x: 1 })
  assert.equal(s.getCache('k', 60, 1000 + 61 * 86400000), null)
  s.close()
})
