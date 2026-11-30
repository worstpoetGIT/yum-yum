import { buildApp } from '../src/app.js'
import { loadConfig } from '../src/config.js'
import { Store } from '../src/store.js'
import { createAuth } from '../src/auth.js'

/** A complete, valid LLM answer (Chicken Biryani-ish, but short). Tests copy and break it. */
export function goodRaw(over = {}) {
  return {
    is_recipe: true, language_code: 'te', language_name: 'Telugu', title: 'Egg Curry', base_servings: 2, servings_estimated: false,
    time_minutes: 35, veg: false, category: 'Curry', cuisine: 'Indian', tags: ['egg', 'curry', 'Egg'],
    source_actions: [{ t: '00:10', action: 'boil eggs' }, { t: '01:00', action: 'peel eggs' }, { t: '02:00', action: 'heat oil' }, { t: '02:30', action: 'fry onions' }, { t: '04:00', action: 'add spices' }],
    ingredients: [
      { key: 'egg', name: 'Eggs', unit: 'pcs', qty: 4, estimated: false, grams: 200, eaten_fraction: 1, food_query: 'egg whole raw' },
      { key: 'onion', name: 'Onion, finely chopped', unit: 'g', qty: 120, estimated: false, grams: 120, eaten_fraction: 1, food_query: 'onions raw' },
      { key: 'turmeric', name: 'Turmeric powder', unit: 'tsp', qty: 0.5, estimated: true, grams: 1.5, eaten_fraction: 1, food_query: 'spices turmeric ground' },
      { key: 'rcp', name: 'Red chilli powder', unit: 'tsp', qty: 1, estimated: true, grams: 2.7, eaten_fraction: 1, food_query: 'spices chili powder' },
      { key: 'oil', name: 'Sunflower oil', unit: 'ml', qty: 30, estimated: true, grams: 27.6, eaten_fraction: 1, food_query: 'oil sunflower' },
    ],
    steps: [
      { title: 'Boil the eggs', text: 'Lower {egg} eggs into boiling water and boil for 9 minutes, then cool them in cold water and peel them without breaking the white.', covers: [1, 2] },
      { title: 'Fry the onions', text: 'Heat {oil} of oil on medium heat and fry {onion} of onions for 8 minutes until golden brown, stirring so they do not catch.', covers: [3, 4] },
      { title: 'Add the spices', text: 'Add {turmeric} of turmeric powder and {rcp} of red chilli powder and cook for 30 seconds until the raw smell goes.', covers: [5] },
    ],
    swatch_preferences: ['Turmeric', 'Chilli'], font_mood: 'rustic', ...over,
  }
}

/** A provider that returns canned answers and counts calls. Food-matching calls pick the first option, like a sensible model. */
export class FakeProvider {
  constructor(...answers) { this.answers = answers; this.calls = []; this.matchCalls = []; this.configured = true }
  async generate(args) {
    if (args.schema?.title === 'food_matches') {
      this.matchCalls.push(args)
      return { matches: JSON.parse(args.parts[0].text).map((i) => ({ key: i.key, id: i.options[0].id })) }
    }
    this.calls.push(args)
    const a = this.answers.length > 1 ? this.answers.shift() : this.answers[0]
    if (a instanceof Error) throw a
    return typeof a === 'function' ? a(args) : structuredClone(a)
  }
}

/** Captures sign-in codes instead of emailing them. */
export class FakeMailer {
  constructor() { this.sent = [] }
  async sendCode(email, code) { this.sent.push({ email, code }) }
  last(email) { return [...this.sent].reverse().find((m) => m.email === email)?.code }
}

let current = null
export async function makeApp({ provider, fetchPage, cfg = {}, mailer = new FakeMailer() } = {}) {
  const config = { ...loadConfig({}), deviceDailyLimit: 5, ...cfg }
  const store = new Store(':memory:')
  const app = await buildApp({ config, store, provider: provider || new FakeProvider(goodRaw()), fetchPage, mailer })
  const auth = createAuth({ store, mailer, config })
  current = { auth, tokens: {}, users: {} }
  return { app, store, config, mailer, close: async () => { await app.close(); store.close() } }
}

/** Auth header for a named test person (signed in straight away, no email). */
export const H = (name = 'device-aaaa1111') => {
  if (!current.tokens[name]) { const s = current.auth.openSession(`${name}@example.com`, 'test'); current.tokens[name] = s.token; current.users[name] = s.user.id }
  return { authorization: `Bearer ${current.tokens[name]}` }
}
/** The user id behind a named test person. */
export const uid = (name = 'device-aaaa1111') => { H(name); return current.users[name] }
export const YT = 'https://youtu.be/dQw4w9WgXcQ'
