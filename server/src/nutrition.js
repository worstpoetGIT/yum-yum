import { readFileSync } from 'node:fs'
import { HttpError } from './errors.js'

/**
 * Nutrition from a real food database, not from the AI's imagination.
 * The AI only (1) weighs each ingredient in grams and (2) picks the matching food from a short list we give it.
 * The numbers themselves come from USDA FoodData Central (public domain), so the same recipe always gives the same result
 * and "per serving" (one stomach) is simply the total divided by base_servings.
 */
let DB = null
const STOP = new Set(['and', 'or', 'with', 'without', 'of', 'the', 'a', 'an', 'in', 'for', 'to', 'fresh', 'chopped', 'sliced', 'diced', 'whole', 'large', 'small', 'medium'])
// Indian and British kitchen words -> the American words USDA uses
const SYN = { chilli: 'chili', chillies: 'chili', chilies: 'chili', curd: 'yogurt', yoghurt: 'yogurt', dahi: 'yogurt', brinjal: 'eggplant', aubergine: 'eggplant',
  jeera: 'cumin', haldi: 'turmeric', methi: 'fenugreek', bhindi: 'okra', ladyfinger: 'okra', groundnut: 'peanut', maida: 'flour', atta: 'flour',
  capsicum: 'pepper', coriander_leaves: 'cilantro', pudina: 'spearmint', mint: 'spearmint', kaju: 'cashew', elaichi: 'cardamom', laung: 'clove' }
const stem = (w) => (w.length > 4 && w.endsWith('ies') ? w.slice(0, -3) + 'y' : w.length > 4 && w.endsWith('es') && !w.endsWith('ves') ? w.slice(0, -2) : w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w)
const tokens = (s) => String(s).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w))
  .map((w) => SYN[w] || stem(w))

export function loadFoods(path = new URL('../nutrition/usda-foods.json', import.meta.url)) {
  if (DB) return DB
  const raw = JSON.parse(readFileSync(path, 'utf8'))
  const foods = raw.foods.map(([id, desc, ...vals]) => ({ id, desc, vals, toks: new Set(tokens(desc)), branded: /[A-Z]{3,}/.test(desc.replace(/^[^,]*/, '')) }))
  const df = new Map()
  for (const f of foods) for (const t of f.toks) df.set(t, (df.get(t) || 0) + 1)
  DB = { nutrients: raw.nutrients, foods, byId: new Map(foods.map((f) => [f.id, f])), df, n: foods.length }
  return DB
}

/** Up to k likely foods for a query like "pigeon peas mature seeds raw". Rare words count more than common ones. */
export function searchFoods(query, k = 6) {
  const db = loadFoods()
  const q = [...new Set(tokens(query))]
  if (!q.length) return []
  const wantsCooked = q.some((w) => /cook|boil|fri|roast|bake|grill|stew/.test(w))
  const wantsPowder = q.some((w) => w === 'powder' || w === 'ground' || w === 'dried' || w === 'spice')
  const scored = []
  for (const f of db.foods) {
    let s = 0, hits = 0
    for (const w of q) if (f.toks.has(w)) { s += Math.log(db.n / (db.df.get(w) || 1)); hits++ }
    if (!hits) continue
    s += hits === q.length ? 3 : 0 // every word found
    if (f.desc.toLowerCase().startsWith(q[0])) s += 1.5
    if (wantsPowder) { if (f.toks.has('spice') || f.toks.has('powder') || f.toks.has('ground') || f.toks.has('dried')) s += 3; else s -= 2 }
    else if (!wantsCooked && f.toks.has('raw')) s += 1
    if (f.branded) s -= 3
    s -= f.toks.size * 0.05 // prefer plain descriptions
    scored.push([s, f])
  }
  return scored.sort((a, b) => b[0] - a[0]).slice(0, k).map(([, f]) => ({ id: f.id, desc: f.desc, full: q.every((w) => f.toks.has(w)) }))
}

export const MATCH_SCHEMA = {
  type: 'OBJECT',
  title: 'food_matches',
  properties: {
    matches: {
      type: 'ARRAY',
      items: { type: 'OBJECT', properties: { key: { type: 'STRING' }, id: { type: 'INTEGER', description: 'the chosen food id, or 0 when none of the options is the same food' } }, required: ['key', 'id'] },
    },
  },
  required: ['matches'],
}

export const MATCH_SYSTEM = `You match recipe ingredients to entries of a food composition database. For each ingredient you get a few candidate foods with ids.
Pick the candidate that is the same food in the same state (raw or cooked, dry or soaked as the ingredient is weighed). If none is the same food, answer id 0.
Close substitutes are allowed only when listed: paneer = fresh white cheese such as queso fresco; jaggery = brown sugar; spice blends such as garam masala, biryani masala or sambar powder = curry powder; basmati = long-grain white rice.
Answer for every ingredient key, only with ids from its own candidates.`

/** Ask the model to pick one candidate per ingredient. Returns Map key -> food (or null). Never throws: nutrition is a bonus, not a reason to fail a recipe. */
export async function matchIngredients(provider, recipe) {
  const items = recipe.ingredients.filter((g) => g.grams > 0 && g.food_query).map((g) => ({ key: g.key, name: g.name, query: g.food_query, candidates: searchFoods(g.food_query) }))
  const ask = items.filter((i) => i.candidates.length)
  const out = new Map()
  if (!ask.length) return out
  try {
    const res = await provider.generate({ light: true, system: MATCH_SYSTEM, schema: MATCH_SCHEMA, parts: [{ text: JSON.stringify(ask.map((i) => ({ key: i.key, ingredient: i.name, options: i.candidates.map(({ id, desc }) => ({ id, desc })) }))) }] })
    for (const m of res?.matches || []) {
      const item = ask.find((i) => i.key === m?.key)
      if (item && item.candidates.some((c) => c.id === m.id)) out.set(item.key, loadFoods().byId.get(m.id))
    }
  } catch (e) {
    if (!(e instanceof HttpError)) throw e
    console.error('nutrition matching skipped:', e.code)
  }
  // safety net: every word of the lookup appears in the top database food, but the model said "none" (or never answered)
  for (const i of ask) if (!out.has(i.key) && i.candidates[0].full) out.set(i.key, loadFoods().byId.get(i.candidates[0].id))
  return out
}

const NEGLIGIBLE = /^(water|ice|salt water|food colou?r|kewra|rose water)/i

/** Per-serving nutrition from the matched foods. coverage = share of the eaten weight we found in the database. */
export function computeNutrition(recipe, matches) {
  const db = loadFoods()
  const totals = Object.fromEntries(db.nutrients.map((n) => [n, 0]))
  let eatenGrams = 0, coveredGrams = 0
  const sources = []
  for (const g of recipe.ingredients) {
    const grams = (g.grams || 0) * (g.eaten_fraction ?? 1)
    if (!(grams > 0) || NEGLIGIBLE.test(g.name)) continue
    eatenGrams += grams
    const f = matches.get(g.key)
    if (!f) continue
    coveredGrams += grams
    db.nutrients.forEach((n, i) => { if (f.vals[i] != null) totals[n] += (f.vals[i] * grams) / 100 })
    sources.push({ key: g.key, food: f.desc, fdc_id: f.id })
  }
  if (!coveredGrams) return null
  const round = (n, v) => (n.endsWith('_g') ? Math.round(v * 10) / 10 : Math.round(v))
  const per = {}, total = {}
  for (const n of db.nutrients) { per[n] = round(n, totals[n] / recipe.base_servings); total[n] = round(n, totals[n]) }
  return {
    per_serving: per,
    // the whole pot: when "serves N" was only estimated, the app divides this by the number the person sets
    total,
    servings: recipe.base_servings,
    coverage_pct: Math.round((coveredGrams / eatenGrams) * 100),
    source: 'USDA FoodData Central',
    matched: sources,
  }
}
