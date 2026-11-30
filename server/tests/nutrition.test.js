import test from 'node:test'
import assert from 'node:assert/strict'
import { computeNutrition, loadFoods, searchFoods } from '../src/nutrition.js'
import { FakeProvider, H, YT, goodRaw, makeApp } from './helpers.js'

const find = (desc) => loadFoods().foods.find((f) => f.desc === desc)

test('the USDA table is loaded and has the nutrients we show', () => {
  const db = loadFoods()
  assert.ok(db.foods.length > 8000)
  assert.deepEqual(db.nutrients, ['kcal', 'protein_g', 'carbs_g', 'fat_g', 'fibre_g', 'sugar_g', 'sat_fat_g', 'cholesterol_mg', 'sodium_mg', 'potassium_mg', 'calcium_mg', 'iron_mg', 'vit_a_ug', 'vit_c_mg'])
})

test('search finds everyday Indian ingredients by their USDA wording', () => {
  const top = (q) => searchFoods(q)[0]?.desc
  assert.equal(top('onions raw'), 'Onions, raw')
  assert.match(top('pigeon peas mature seeds raw'), /^Pigeon peas \(red gram\), mature seeds, raw/)
  assert.match(top('butter clarified ghee'), /ghee/i)
  assert.match(top('spices turmeric ground'), /turmeric/i)
  assert.match(top('cheese queso fresco'), /queso fresco/i)
  assert.match(top('yogurt plain whole milk'), /^Yogurt, plain, whole milk/)
  assert.deepEqual(searchFoods(''), [])
  // Indian / British words find the USDA entry
  assert.equal(top('red chilli powder'), 'Spices, chili powder')
  assert.match(top('curd plain whole milk'), /^Yogurt, plain, whole milk/)
  assert.match(top('brinjal raw'), /^Eggplant, raw/)
  assert.match(top('eggs whole boiled'), /^Egg, whole, cooked, hard-boiled/)
})

test('nutrition is plain arithmetic: grams x database value, eaten share, divided by servings', () => {
  const onion = find('Onions, raw'), oil = searchFoods('oil sunflower')[0]
  const recipe = { base_servings: 2, ingredients: [
    { key: 'onion', name: 'Onion', grams: 200, eaten_fraction: 1 },
    { key: 'oil', name: 'Oil for deep frying', grams: 400, eaten_fraction: 0.15 },
    { key: 'water', name: 'Water', grams: 500, eaten_fraction: 1 },
    { key: 'mystery', name: 'Secret spice', grams: 10, eaten_fraction: 1 },
  ] }
  const m = new Map([['onion', onion], ['oil', loadFoods().byId.get(oil.id)]])
  const n = computeNutrition(recipe, m)
  const kcalIdx = 0
  const expected = (onion.vals[kcalIdx] * 200 / 100 + loadFoods().byId.get(oil.id).vals[kcalIdx] * 60 / 100) / 2
  assert.equal(n.per_serving.kcal, Math.round(expected))
  assert.equal(n.total.kcal, Math.round(expected * 2))
  assert.equal(n.servings, 2)
  assert.equal(n.coverage_pct, Math.round((260 / 270) * 100)) // water ignored, 10 g mystery spice not found
  assert.equal(n.source, 'USDA FoodData Central')
  assert.deepEqual(n.matched.map((x) => x.key), ['onion', 'oil'])
  // same recipe, same numbers, every time
  assert.deepEqual(computeNutrition(recipe, m), n)
  assert.equal(computeNutrition(recipe, new Map()), null)
})

test('recipes from the API carry database nutrition per stomach', async () => {
  const p = new FakeProvider(goodRaw())
  const t = await makeApp({ provider: p })
  const r = (await t.app.inject({ method: 'POST', url: '/v1/recipe/link', payload: { url: YT }, headers: H() })).json().recipe
  assert.equal(p.matchCalls.length, 1)
  assert.equal(r.nutrition.source, 'USDA FoodData Central')
  assert.ok(r.nutrition.per_serving.kcal > 100 && r.nutrition.per_serving.kcal < 400, String(r.nutrition.per_serving.kcal))
  assert.ok(r.nutrition.coverage_pct >= 80)
  for (const k of ['protein_g', 'carbs_g', 'fat_g', 'fibre_g', 'sugar_g', 'sodium_mg', 'iron_mg', 'calcium_mg', 'vit_c_mg']) assert.equal(typeof r.nutrition.per_serving[k], 'number', k)
  await t.close()
})

test('when the model says "no match" but the lookup matched every word, the exact food is used anyway', async () => {
  const { matchIngredients } = await import('../src/nutrition.js')
  const provider = { generate: async () => ({ matches: [{ key: 'egg', id: 0 }] }) }
  const m = await matchIngredients(provider, { ingredients: [{ key: 'egg', name: 'Boiled eggs', grams: 200, food_query: 'egg whole cooked hard boiled' }] })
  assert.match(m.get('egg').desc, /hard-boiled/)
})

test('if the matching call fails the recipe still arrives; exact lookups still give nutrition', async () => {
  const p = new FakeProvider(goodRaw())
  p.generate = async function (args) {
    if (args.schema?.title === 'food_matches') { const { HttpError } = await import('../src/errors.js'); throw new HttpError(503, 'busy', 'busy') }
    this.calls.push(args); return goodRaw()
  }
  const t = await makeApp({ provider: p })
  const r = await t.app.inject({ method: 'POST', url: '/v1/recipe/link', payload: { url: YT }, headers: H() })
  assert.equal(r.statusCode, 200)
  assert.equal(r.json().recipe.nutrition.source, 'USDA FoodData Central') // every test ingredient is an exact lookup
  const none = await t.app.inject({ method: 'POST', url: '/v1/recipe/note', payload: { text: 'Mix the zorblax with the quinzel and serve it warm to everyone.' }, headers: H() })
  assert.equal(none.statusCode, 200)
  await t.close()
})
