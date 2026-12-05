// The shape of a recipe, the checks every LLM answer must pass, and the Gemini response schema.
export const UNITS = ['g', 'ml', 'tsp', 'tbsp', 'pcs']
export const CATEGORIES = ['Rice', 'Curry', 'Breakfast', 'Drinks', 'Dessert', 'Snack', 'Starter', 'Soup', 'Salad', 'Bread', 'Other']
export const FONT_MOODS = ['elegant', 'playful', 'rustic', 'bold', 'retro', 'handwritten', 'modern', 'festive']
// colour names the phone app has in its table (kept in sync with the app; the first unused one is picked per person)
export const SWATCHES = ['Chilli', 'Saffron', 'Turmeric', 'Basil', 'Mint', 'Sage', 'Lagoon', 'Blueberry', 'Plum', 'Beet', 'Peach', 'Clay', 'Olive', 'Teal', 'Fig', 'Rose', 'Cocoa', 'Pistachio', 'Ink', 'Mango', 'Cherry', 'Lilac', 'Pine', 'Sand']

const S = { type: 'STRING' }, N = { type: 'NUMBER' }, B = { type: 'BOOLEAN' }
// What the dish picture shows: the app draws it from this (see app/src/icons.js), never from guessing at words
export const PIC_FORMS = ['curry_bowl', 'dal_bowl', 'soup_bowl', 'rice', 'dry_plate', 'sandwich', 'burger', 'pizza', 'wrap', 'flatbread', 'pasta', 'noodles', 'skewers', 'tacos', 'idli', 'dosa', 'fried_snack', 'samosa', 'drink', 'dessert_bowl', 'sweet_balls', 'salad', 'cake', 'cupcake', 'cookies', 'bars', 'pie', 'ice_cream', 'pancakes', 'hot_drink', 'hot_chocolate', 'milkshake', 'juice']
export const PIC_MAINS = ['chicken', 'mutton', 'prawn', 'fish', 'egg', 'paneer', 'chana', 'potato', 'veg', 'none']
export const PIC_COLOURS = ['red', 'green', 'white', 'yellow', 'brown']
export const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    is_recipe: B,
    someone_talks: { ...B, description: 'Video: true only if a human voice talks or narrates (background music, song lyrics, humming and sound effects do not count). Written text sources: true.' },
    language_code: { ...S, description: 'ISO 639-1 code of the language actually spoken or written in the source, e.g. te, hi, ta, kn, ml, en' },
    language_name: { ...S, description: 'English name of that language' },
    dishes: {
      type: 'ARRAY',
      description: 'FIRST decide this: every separate dish the source teaches, in the order taught, each to become its own recipe. One entry for a single-dish source. The recipe below is for the first entry only.',
      items: { type: 'OBJECT', properties: { title: S, start: { ...S, description: 'mm:ss where this dish starts in the video, or empty' }, end: { ...S, description: 'mm:ss where it ends, or empty' } }, required: ['title', 'start', 'end'] },
    },
    title: { ...S, description: 'the video\'s own title word for word (a web page: its recipe heading; a note: its own words), keeping every word of the dish\'s name in order, e.g. "Dhaba Style Egg Curry" stays "Dhaba Style Egg Curry". In English letters. Remove only the channel name, emojis, hashtags, the word "recipe", language tags and repeats after "|". Never add, swap or invent words.' },
    base_servings: { ...N, description: 'how many people the quantities below feed' },
    servings_estimated: { ...B, description: 'true if the source never said how many it serves' },
    time_minutes: N,
    veg: { ...B, description: 'true only if there is no meat, fish or egg' },
    category: { ...S, enum: CATEGORIES },
    cuisine: S,
    tags: { type: 'ARRAY', items: S },
    picture: {
      type: 'OBJECT',
      description: 'How the finished dish looks, for its drawing in the app',
      properties: {
        form: { ...S, enum: PIC_FORMS, description: 'what the finished dish IS as it is served: a sandwich is "sandwich" even with palak in it; biryani, pulao, fried rice are "rice"; fries, roasts, kebabs, tikka, dry sabzi are "dry_plate"; vada, pakora, bajji, bonda, cutlet, tikki are "fried_snack"; samosa and kachori are "samosa"; roti, paratha, naan, puri are "flatbread"; anything served threaded on sticks (skewers, satay, seekh or tikka on skewers) is "skewers"; tacos are "tacos" (not sandwich, not wrap); noodles, chow mein, hakka, ramen are "noodles". Sweets: any cake or cheesecake is "cake" (a fish cake or rice cake is not); cupcakes and muffins "cupcake"; cookies and biscuits "cookies"; brownies, fudge, barfi, mysore pak "bars"; pies, tarts, crumbles "pie"; ice cream, kulfi, sundaes "ice_cream"; pancakes, waffles, crepes "pancakes"; kheer, payasam, halwa, puddings "dessert_bowl"; gulab jamun, rasgulla, laddu "sweet_balls". Drinks: tea, chai, coffee in a cup "hot_drink"; hot chocolate or cocoa in a mug "hot_chocolate"; milkshakes, smoothies, falooda "milkshake"; juices, lemonade, coolers, mojitos "juice"; lassi, buttermilk and other drinks "drink"' },
        main: { ...S, enum: PIC_MAINS, description: 'the main ingredient you would see in it ("none" when nothing stands out). Cheese is not paneer: paneer only when the dish has paneer itself' },
        colour: { ...S, enum: PIC_COLOURS, description: 'the colour of the gravy, filling or main part as it is served; for a cake its frosting, for a drink the drink itself; chocolate and coffee are "brown"' },
        cheese: { ...B, description: 'true when melted or sliced cheese is visible in the served dish' },
      },
      required: ['form', 'main', 'colour', 'cheese'],
    },
    source_actions: {
      type: 'ARRAY',
      description: 'EVERY separate thing the cook does, in order, before writing steps. Exhaustive: washing, soaking, cutting, each addition, each stir, each wait.',
      items: { type: 'OBJECT', properties: { t: { ...S, description: 'mm:ss in the video, or empty for text sources' }, action: S }, required: ['t', 'action'] },
    },
    ingredients: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          key: { ...S, description: 'short lowercase id, letters digits underscore only, unique' },
          name: S,
          unit: { ...S, enum: UNITS },
          qty: N,
          estimated: { ...B, description: 'true when the source did not state this amount or ingredient' },
          grams: { ...N, description: 'weight in grams of the qty above (for ml use the liquid density; for pcs the usual size of one piece times qty)' },
          eaten_fraction: { ...N, description: '0 to 1: the share that is actually eaten. 1 for most things; deep-frying oil about 0.15; whole spices that are removed (bay leaf, cinnamon stick) about 0.2; soaking water 0' },
          food_query: { ...S, description: 'plain English words to look this food up in the USDA FoodData Central database, e.g. "pigeon peas mature seeds raw", "onions raw", "chicken broiler thigh meat raw"' },
        },
        required: ['key', 'name', 'unit', 'qty', 'estimated', 'grams', 'eaten_fraction', 'food_query'],
      },
    },
    steps: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: { title: S, text: S, covers: { type: 'ARRAY', description: '1-based numbers of the source_actions this step explains (1 to 3 of them)', items: { type: 'INTEGER' } } },
        required: ['title', 'text', 'covers'],
      },
    },
    swatch_preferences: { type: 'ARRAY', items: { ...S, enum: SWATCHES } },
    font_mood: { ...S, enum: FONT_MOODS },
  },
  required: ['is_recipe', 'someone_talks', 'language_code', 'language_name', 'dishes', 'title', 'base_servings', 'servings_estimated', 'time_minutes', 'veg', 'category', 'cuisine', 'tags', 'picture', 'source_actions', 'ingredients', 'steps', 'swatch_preferences', 'font_mood'],
}
// the model writes fields in this order, so it lists every action BEFORE it writes the steps
RESPONSE_SCHEMA.propertyOrdering = Object.keys(RESPONSE_SCHEMA.properties)

const KEY_RE = /^[a-z][a-z0-9_]{0,39}$/
// {key} is the whole amount; {key:1/3} is a share of it, for an ingredient added in several steps
const TOKEN_RE = /\{([a-z][a-z0-9_]*)(?::(\d+)\/(\d+))?\}/g
// "add the masala" without naming the spices is exactly what Boss does not want
const VAGUE_RE = /\b(add|mix in|stir in|sprinkle|toss in|put in)\s+(the\s+|all\s+the\s+|some\s+|your\s+)?(spices|spice mix|masala|masala powder|dry spices|whole spices|seasonings?)\b/i

const VAGUE_NAME_RE = /^(spices|masala|spice mix|mixed spices|seasoning)$|\bwhole\s+(biryani\s+|garam\s+)?(spices|masala)\b/i
const MAX_STEP_WORDS = 120
const MAX_ACTIONS_PER_STEP = 3 // the aim (prompt rule 3); 4 quick additions (a tempering) are still fine
const HARD_ACTIONS_PER_STEP = 4 // more than this means separate stages were merged (Boss: never summarise): sent back for repair
export const MAX_OTHER_DISHES = 5 // a "10 breakfasts" video gives its first 6 dishes
const MIN_SENTENCES = 2 // prompt rule 6: 2 to 5 sentences (heat, time, how it looks when ready, a mistake to avoid)

// a number, or a number written as text ("6", "0.5", "1/2", "1 1/2"): some readers (Groq) send amounts as text
const num = (v) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : NaN
  const m = typeof v === 'string' && /^\s*(?:(\d+)\s+)?(\d+(?:\.\d+)?)(?:\s*\/\s*(\d+))?\s*$/.exec(v)
  if (!m) return NaN
  const frac = m[3] ? +m[2] / +m[3] : +m[2]
  return m[3] && !(+m[3] > 0) ? NaN : (m[1] ? +m[1] : 0) + frac
}
const str = (v) => (typeof v === 'string' ? v.trim() : '')

// The token is only the amount, so the ingredient's name must follow it ("Heat {oil} in a pan" would show
// "Heat 1.5 tbsp in a pan"). When the next few words don't name it, put the plain name in: "{oil} of oil".
const stem = (w) => w.toLowerCase().replace(/[^a-z]/g, '').slice(0, 4)
const plain = (name) => name.split('(')[0].split(',')[0].trim().toLowerCase()
function nameAfterTokens(text, byKey) {
  return text.replace(/\{([a-z][a-z0-9_]*)((?::\d+\/\d+)?)\}(?!\s+of\s+\{)/g, (m, k, sh, at) => {
    const g = byKey.get(k)
    if (!g) return m
    const words = new Set(g.name.split(/[^A-Za-z]+/).map(stem).filter((w) => w.length >= 3))
    const after = text.slice(at + m.length).split(/[.;:!?]/)[0].split(/\s+/).filter(Boolean).slice(0, 5)
    if (after.some((w) => words.has(stem(w)))) return m
    return g.unit === 'pcs' ? `${m} ${plain(g.name)}` : `${m} of ${plain(g.name)}`
  })
}

/** Check an LLM answer and return a cleaned recipe. `errors` must be empty to accept it; `warnings` are informational. */
export function validateRecipe(raw, { lenient = false } = {}) {
  const errors = [], warnings = []
  if (!raw || typeof raw !== 'object') return { errors: ['the answer is not an object'], warnings, recipe: null }
  if (raw.is_recipe === false) return { errors, warnings, recipe: null, notRecipe: true }

  // the creator's words, minus what is never part of a dish's name: "recipe", hashtags, emojis
  const title = str(raw.title).replace(/#\S+/g, ' ').replace(/\brecipes?\b/gi, ' ').replace(/[\p{Extended_Pictographic}\uFE0F]/gu, ' ')
    .replace(/\s+([,|:-])?\s*$/, '').replace(/^\s*[,|:-]\s*/, '').replace(/\s{2,}/g, ' ').trim()
  if (title.length < 2 || title.length > 90) errors.push('title must be 2-90 characters')
  const base = num(raw.base_servings)
  if (!(base >= 0.5 && base <= 50)) errors.push('base_servings must be between 0.5 and 50')
  const time = num(raw.time_minutes)
  if (!(time >= 1 && time <= 2880)) errors.push('time_minutes must be between 1 and 2880')
  if (typeof raw.veg !== 'boolean') errors.push('veg must be true or false')
  const category = CATEGORIES.includes(raw.category) ? raw.category : 'Other'

  const ingredients = []
  const keys = new Set()
  if (!Array.isArray(raw.ingredients) || !raw.ingredients.length) errors.push('ingredients must not be empty')
  else if (raw.ingredients.length > 80) errors.push('too many ingredients (max 80)')
  else raw.ingredients.forEach((g, i) => {
    const key = str(g?.key), name = str(g?.name), qty = num(g?.qty)
    if (!KEY_RE.test(key)) errors.push(`ingredient ${i + 1}: key "${key}" must be lowercase letters, digits or underscore`)
    else if (keys.has(key)) errors.push(`ingredient key "${key}" is used twice`)
    else keys.add(key)
    if (!name || name.length > 80) errors.push(`ingredient ${i + 1}: name is missing or too long`)
    if (VAGUE_NAME_RE.test(name.replace(/\(.*?\)/g, '').trim())) errors.push(`ingredient "${name}" is vague: list each spice in it as its own ingredient (bay leaf, cinnamon, cardamom, cloves...) with its own amount`)
    if (!UNITS.includes(g?.unit)) errors.push(`ingredient "${name}": unit must be one of ${UNITS.join(', ')}`)
    if (!(qty > 0 && qty <= 100000)) errors.push(`ingredient "${name}": qty must be a positive number`)
    const grams = num(g?.grams), eaten = num(g?.eaten_fraction)
    if (!(grams >= 0 && grams <= 20000)) errors.push(`ingredient "${name}": grams must be the weight of the amount (0 to 20000)`)
    if (!(eaten >= 0 && eaten <= 1)) errors.push(`ingredient "${name}": eaten_fraction must be between 0 and 1`)
    ingredients.push({ key, name, unit: g?.unit, qty: Math.round(qty * 100) / 100, estimated: g?.estimated === true,
      grams: Math.round(grams * 10) / 10, eaten_fraction: eaten, food_query: str(g?.food_query).slice(0, 80) })
  })

  const byKey = new Map(ingredients.map((g) => [g.key, g]))
  const pcsKeys = new Set(ingredients.filter((g) => g.unit === 'pcs').map((g) => g.key))
  const actions = Array.isArray(raw.source_actions) ? raw.source_actions : []
  if (!actions.length) errors.push('source_actions must list every action the cook performs')
  const covered = new Set()
  const steps = []
  const used = new Set()
  const uses = new Map() // key -> the share of it each token gives (1 = all of it)
  const unsure = new Set() // last resort after the repair rounds: the amount shows on the first use only; later ones say "some", never a guessed number
  if (!Array.isArray(raw.steps) || !raw.steps.length) errors.push('steps must not be empty')
  else if (raw.steps.length > 80) errors.push('too many steps (max 80)')
  else raw.steps.forEach((st, i) => {
    const t = str(st?.title), text = str(st?.text)
    if (!t || t.length > 120) errors.push(`step ${i + 1}: title is missing or too long`)
    if (text.length < 20) errors.push(`step ${i + 1}: explanation is too short, explain it fully`)
    const words = text.split(/\s+/).length
    if (words > MAX_STEP_WORDS) errors.push(`step ${i + 1} is ${words} words: split it into smaller steps, one stage each`)
    const cov = Array.isArray(st?.covers) ? st.covers.filter((n) => Number.isInteger(n)) : []
    if (!cov.length) errors.push(`step ${i + 1}: covers must list which source_actions it explains`)
    // on the last repair round these two are only warnings: a slightly merged recipe beats no recipe
    const soft = lenient ? warnings : errors
    if (cov.length > HARD_ACTIONS_PER_STEP) soft.push(`step ${i + 1} covers ${cov.length} source actions (${cov.join(', ')}): split it into separate steps covering at most ${MAX_ACTIONS_PER_STEP} each, one stage per step`)
    else if (cov.length > MAX_ACTIONS_PER_STEP) warnings.push(`step ${i + 1} covers ${cov.length} actions`)
    const sentences = text.split(/[.!?](?:\s|$)/).filter((x) => x.trim().split(/\s+/).length >= 3).length
    if (text.length >= 20 && sentences < MIN_SENTENCES) soft.push(`step ${i + 1} is one sentence: explain it in 2 to 5 sentences (heat, how long, what it looks or smells like when ready, one mistake to avoid)`)
    for (const n of cov) { if (n < 1 || n > actions.length) errors.push(`step ${i + 1}: covers ${n}, which is not a source action number`); else covered.add(n) }
    const found = [...text.matchAll(TOKEN_RE)]
    const tokens = found.map((m) => m[1])
    for (const [m, k, n, d] of found) {
      if (!keys.has(k)) { errors.push(`step ${i + 1}: {${k}} is not an ingredient key`); continue }
      used.add(k)
      if (d && !(+n >= 1 && +n < +d && +d <= 12)) errors.push(`step ${i + 1}: ${m} is not a valid share: write {${k}:1/2}, {${k}:1/3}, {${k}:2/3} and so on`)
      ;(uses.get(k) || uses.set(k, []).get(k)).push(d ? +n / +d : 1)
    }
    if (VAGUE_RE.test(text) && tokens.length < 2) errors.push(`step ${i + 1}: do not say "masala" or "spices" alone, name each spice with its {key}`)
    // counted items read "3 onions", not "3 of onions": drop the "of" after a pcs token
    const named = text.replace(/\{([a-z][a-z0-9_]*)((?::\d+\/\d+)?)\}\s+of\s+/g, (m, k, sh) => (pcsKeys.has(k) ? `{${k}${sh}} ` : m))
    steps.push({ title: t, text: nameAfterTokens(named, byKey) })
  })
  // an ingredient added in several places: each place shows its own share, never the whole amount again
  for (const [k, list] of uses) {
    if (list.length < 2) continue
    const total = list.reduce((a, b) => a + b, 0)
    if (lenient && (list.includes(1) || total > 1.02)) { unsure.add(k); warnings.push(`{${k}} used ${list.length} times without shares: amount kept on the first only`); continue }
    if (list.includes(1)) errors.push(`{${k}} appears ${list.length} times, so each place would show the whole amount: give every use its share, like {${k}:1/2} and {${k}:1/2}, adding up to the whole`)
    else if (total > 1.02) errors.push(`the shares of {${k}} add up to more than the whole amount (${+total.toFixed(2)})`)
  }
  for (const k of keys) if (!used.has(k)) warnings.push(`ingredient "${k}" is never used in a step`)
  const missed = actions.map((_, i) => i + 1).filter((n) => !covered.has(n))
  if (actions.length && missed.length) errors.push(`these source actions are not in any step: ${missed.slice(0, 20).join(', ')}${missed.length > 20 ? '...' : ''}. Every action must appear in a step`)


  const tags = Array.isArray(raw.tags) ? [...new Set(raw.tags.map((x) => str(x).toLowerCase()).filter(Boolean))].slice(0, 8) : []
  const swatch_preferences = Array.isArray(raw.swatch_preferences) ? raw.swatch_preferences.filter((x) => SWATCHES.includes(x)).slice(0, 3) : []

  if (errors.length) return { errors, warnings, recipe: null }
  if (unsure.size) {
    const seen = new Set()
    for (const st of steps) {
      st.text = st.text.replace(new RegExp(TOKEN_RE.source + '(\\s+of\\b)?', 'g'), (m, k) => {
        if (!unsure.has(k)) return m
        if (!seen.has(k)) { seen.add(k); return m.replace(/:\d+\/\d+/, '') }
        return 'some'
      })
    }
  }
  // the other dishes of a multi-dish source: each is read again on its own (pipeline.js)
  const MM = /^\d{1,3}:\d{2}$/
  const seenDish = new Set([title.toLowerCase()])
  const listed = Array.isArray(raw.dishes) && raw.dishes.length ? raw.dishes.slice(1) : Array.isArray(raw.other_dishes) ? raw.other_dishes : []
  const other_dishes = listed
    .map((d) => ({ title: str(d?.title).slice(0, 90), start: MM.test(str(d?.start)) ? str(d.start) : '', end: MM.test(str(d?.end)) ? str(d.end) : '' }))
    .filter((d) => d.title.length >= 2 && !seenDish.has(d.title.toLowerCase()) && seenDish.add(d.title.toLowerCase()))
    .slice(0, MAX_OTHER_DISHES)
  return {
    errors, warnings, other_dishes,
    recipe: {
      title, someone_talks: raw.someone_talks !== false, language_code: str(raw.language_code).toLowerCase(), language_name: str(raw.language_name),
      base_servings: base, servings_estimated: raw.servings_estimated === true, time_minutes: Math.round(time), veg: raw.veg, category,
      cuisine: str(raw.cuisine), tags, ingredients, steps, action_count: actions.length,
      swatch_preferences, font_mood: FONT_MOODS.includes(raw.font_mood) ? raw.font_mood : 'elegant',
      picture: PIC_FORMS.includes(raw.picture?.form) ? { form: raw.picture.form, main: PIC_MAINS.includes(raw.picture.main) ? raw.picture.main : 'none', colour: PIC_COLOURS.includes(raw.picture.colour) ? raw.picture.colour : 'red', cheese: raw.picture.cheese === true } : null,
    },
  }
}

/** Per-person colour: first preference that this phone has not used yet, else the first unused swatch, else null (the app generates one). */
export function pickSwatch(recipe, used = []) {
  const taken = new Set(used)
  return recipe.swatch_preferences.find((s) => !taken.has(s)) || SWATCHES.find((s) => !taken.has(s)) || null
}
