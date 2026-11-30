import { buildApp } from '../src/app.js'
import { loadConfig } from '../src/config.js'
import { Store } from '../src/store.js'

/** A complete, valid LLM answer (Chicken Biryani-ish, but short). Tests copy and break it. */
export function goodRaw(over = {}) {
  return {
    is_recipe: true, language_code: 'te', language_name: 'Telugu', title: 'Egg Curry', base_servings: 2, servings_estimated: false,
    time_minutes: 35, veg: false, category: 'Curry', cuisine: 'Indian', tags: ['egg', 'curry', 'Egg'],
    source_actions: [{ t: '00:10', action: 'boil eggs' }, { t: '01:00', action: 'peel eggs' }, { t: '02:00', action: 'heat oil' }, { t: '02:30', action: 'fry onions' }, { t: '04:00', action: 'add spices' }],
    ingredients: [
      { key: 'egg', name: 'Eggs', unit: 'pcs', qty: 4, estimated: false },
      { key: 'onion', name: 'Onion, finely chopped', unit: 'g', qty: 120, estimated: false },
      { key: 'turmeric', name: 'Turmeric powder', unit: 'tsp', qty: 0.5, estimated: true },
      { key: 'rcp', name: 'Red chilli powder', unit: 'tsp', qty: 1, estimated: true },
      { key: 'oil', name: 'Sunflower oil', unit: 'ml', qty: 30, estimated: true },
    ],
    steps: [
      { title: 'Boil the eggs', text: 'Lower {egg} eggs into boiling water and boil for 9 minutes, then cool them in cold water and peel them without breaking the white.', covers: [1, 2] },
      { title: 'Fry the onions', text: 'Heat {oil} of oil on medium heat and fry {onion} of onions for 8 minutes until golden brown, stirring so they do not catch.', covers: [3, 4] },
      { title: 'Add the spices', text: 'Add {turmeric} of turmeric powder and {rcp} of red chilli powder and cook for 30 seconds until the raw smell goes.', covers: [5] },
    ],
    nutrition_per_serving: { kcal: 310, protein_g: 17, carbs_g: 10, fat_g: 22, fibre_g: 3 },
    swatch_preferences: ['Turmeric', 'Chilli'], font_mood: 'rustic', ...over,
  }
}

/** A provider that returns canned answers and counts calls. */
export class FakeProvider {
  constructor(...answers) { this.answers = answers; this.calls = []; this.configured = true }
  async generate(args) {
    this.calls.push(args)
    const a = this.answers.length > 1 ? this.answers.shift() : this.answers[0]
    if (a instanceof Error) throw a
    return typeof a === 'function' ? a(args) : structuredClone(a)
  }
}

export async function makeApp({ provider, fetchPage, cfg = {} } = {}) {
  const config = { ...loadConfig({}), ...cfg }
  const store = new Store(':memory:')
  const app = await buildApp({ config, store, provider: provider || new FakeProvider(goodRaw()), fetchPage })
  return { app, store, config, close: async () => { await app.close(); store.close() } }
}

export const H = (device = 'device-aaaa1111') => ({ 'x-device-id': device })
export const YT = 'https://youtu.be/dQw4w9WgXcQ'
