// Pictures for real recipes. Rule: a picture must be RIGHT or neutral. When we have no correct drawing for an
// ingredient it gets a plain bowl, never a wrong drawing (no yoghurt tub for eggs).
const G = 'stroke="var(--ink)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"'
const S3 = 'stroke="var(--ink)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"'
const SH = '<ellipse cx="100" cy="176" rx="70" ry="9" fill="#000" opacity=".13" stroke="none"/>'
const STEAM = '<g fill="none" stroke="var(--ink)" stroke-width="3.4" stroke-linecap="round" opacity=".38"><path d="M76 52C68 42 84 34 76 22"/><path d="M100 46C92 36 108 28 100 16"/><path d="M124 52C116 42 132 34 124 22"/></g>'
const bowl = (band = '#7d9bc4') => `<path d="M14 92C14 148 52 176 100 176C148 176 186 148 186 92Z" fill="#efe6d6"/><path d="M18 114C42 138 158 138 182 114" fill="none" stroke="${band}" stroke-width="6"/><ellipse cx="100" cy="92" rx="86" ry="28" fill="#f7f1e4"/>`

/** Extra drawings the real app needs on top of the preview's sprite. */
export const EXTRA_SYMBOLS = `
<symbol id="i-fish" viewBox="0 0 64 64"><g ${G}><path d="M6 32C14 18 38 16 50 30L60 20V44L50 34C38 48 14 46 6 32Z" fill="#9fb8c8"/><circle cx="18" cy="30" r="2.4" fill="var(--ink)" stroke="none"/><path d="M28 24C31 29 31 35 28 40" fill="none"/></g></symbol>
<symbol id="i-garlic" viewBox="0 0 64 64"><g ${G}><path d="M32 8C33 16 46 22 48 36C50 50 40 56 32 56C24 56 14 50 16 36C18 22 31 16 32 8Z" fill="#f6eff4"/><path d="M32 18C26 28 24 42 28 54M32 18C38 28 40 42 36 54" fill="none" opacity=".55"/></g></symbol>
<symbol id="i-ginger" viewBox="0 0 64 64"><g ${G}><path d="M8 38C8 28 18 26 22 30C24 22 34 20 36 28C40 22 52 24 52 32C58 34 58 44 50 46C44 50 34 48 30 44C24 50 10 48 8 38Z" fill="#e2bd7a"/><path d="M22 34L26 40M36 32L38 38" fill="none" opacity=".5"/></g></symbol>
<symbol id="i-nut" viewBox="0 0 64 64"><g ${G}><path d="M14 40C10 26 22 14 34 18C30 26 34 34 42 36C38 46 20 50 14 40Z" fill="#e9cf9c"/><path d="M34 52C30 42 40 32 50 36C48 42 50 46 54 48C50 56 38 58 34 52Z" fill="#e3c48c"/></g></symbol>
<symbol id="i-coconut" viewBox="0 0 64 64"><g ${G}><circle cx="32" cy="34" r="22" fill="#8a5a3a"/><path d="M14 34A18 14 0 0 0 50 34Z" fill="#fffdf6"/><circle cx="26" cy="22" r="2" fill="var(--ink)" stroke="none"/><circle cx="34" cy="20" r="2" fill="var(--ink)" stroke="none"/></g></symbol>
<symbol id="d-curry" viewBox="0 0 200 200"><g ${S3}>${SH}${bowl('#c97a5a')}<ellipse cx="100" cy="94" rx="74" ry="21" fill="#c9562a"/><g fill="#e2874e" stroke-width="2.4"><path d="M58 92q10-10 22 0q-10 8-22 0Z"/><path d="M96 100q12-10 24 0q-12 8-24 0Z"/><path d="M118 84q10-8 20 0q-10 7-20 0Z"/><path d="M76 82q9-7 18 0q-9 6-18 0Z"/></g><g fill="#f3a35c" stroke="none"><circle cx="48" cy="96" r="3"/><circle cx="150" cy="100" r="3.4"/><circle cx="132" cy="106" r="2.6"/></g><g fill="#4fa04a" stroke-width="2"><ellipse cx="86" cy="96" rx="6" ry="3" transform="rotate(-30 86 96)"/><ellipse cx="124" cy="96" rx="6" ry="3" transform="rotate(25 124 96)"/></g>${STEAM}</g></symbol>
<symbol id="d-dal" viewBox="0 0 200 200"><g ${S3}>${SH}${bowl('#d9a441')}<ellipse cx="100" cy="94" rx="74" ry="21" fill="#e8b23c"/><path d="M50 96C70 86 86 104 104 94C122 86 136 100 154 92" fill="none" stroke="#f6d27a" stroke-width="4"/><g fill="#7a3a1f" stroke="none"><circle cx="80" cy="90" r="2.6"/><circle cx="112" cy="98" r="2.6"/><circle cx="128" cy="88" r="2.2"/><circle cx="66" cy="100" r="2.2"/></g><g fill="#3f8f3a" stroke-width="2"><path d="M92 84q8-4 14 2q-8 4-14-2Z"/><path d="M120 104q8-4 14 2q-8 4-14-2Z"/></g>${STEAM}</g></symbol>
<symbol id="d-dessert" viewBox="0 0 200 200"><g ${S3}>${SH}${bowl('#c97a8a')}<ellipse cx="100" cy="94" rx="74" ry="21" fill="#f6ead0"/><g fill="#7ec46a" stroke="none"><rect x="80" y="86" width="7" height="3" transform="rotate(20 83 87)"/><rect x="112" y="96" width="7" height="3" transform="rotate(-20 115 97)"/><rect x="128" y="86" width="7" height="3" transform="rotate(35 131 87)"/></g><g fill="#e2a24a" stroke-width="2"><ellipse cx="96" cy="92" rx="7" ry="4"/><ellipse cx="66" cy="98" rx="6" ry="3.4"/><ellipse cx="140" cy="100" rx="6" ry="3.4"/></g><ellipse cx="108" cy="104" rx="8" ry="4.4" fill="#e86f92" stroke-width="2" transform="rotate(-20 108 104)"/></g></symbol>
<symbol id="d-plate" viewBox="0 0 200 200"><g ${S3}><ellipse cx="100" cy="176" rx="84" ry="9" fill="#000" opacity=".13" stroke="none"/><ellipse cx="100" cy="146" rx="90" ry="26" fill="#fff"/><ellipse cx="100" cy="146" rx="72" ry="18" fill="#fbfaf8" stroke="#7d9bc4"/><path d="M50 142C52 116 74 100 100 98C126 100 148 116 150 142C126 156 74 156 50 142Z" fill="#e9b45a"/><path d="M66 132C80 120 112 116 134 128" fill="none" stroke="#f6d38a" stroke-width="4" opacity=".85"/><g fill="#4fa04a" stroke-width="2"><ellipse cx="92" cy="112" rx="6" ry="3" transform="rotate(-30 92 112)"/><ellipse cx="112" cy="118" rx="6" ry="3" transform="rotate(25 112 118)"/></g>${STEAM}</g></symbol>
`

// first matching rule wins: [pattern on the lowercased ingredient name, drawing spec 'id' or 'id|#colour']
const RULES = [
  [/kashmiri|chil+i powder|chili powder|red chil+i powder|cayenne|paprika|lal mirch powder/, 'i-powder|#d8412f'],
  [/turmeric|haldi|pasupu|manjal/, 'i-powder|#f0b81c'],
  [/coriander powder|dhania powder|dhaniya powder/, 'i-powder|#b99a4a'],
  [/garam masala|masala|curry powder|sambar powder|rasam powder|spice mix|bisi bele/, 'i-powder|#8a5a2e'],
  [/kasuri methi|dried fenugreek/, 'i-powder|#8aa04f'],
  [/pepper powder|black pepper|peppercorn/, 'i-seeds|#3b2f2a'],
  [/mustard/, 'i-seeds|#3b2f2a'],
  [/cumin|jeera|jeelakarra|shahi|caraway|fennel|saunf|fenugreek|methi seed|ajwain|sesame|poppy|nigella|kalonji|seeds?\b/, 'i-seeds|#8a6a3a'],
  [/urad|toor|tuvar|arhar|moong|masoor|chana dal|lentil|\bdal\b|gram/, 'i-seeds|#e2b04a'],
  [/dried red chil|red chil+i(es)?\b|byadgi|guntur/, 'i-chilli|#c8342a'],
  [/green chil+i|chil+ies|chil+i\b|mirch/, 'i-chilli'],
  [/ginger.?garlic|garlic.?ginger|paste/, 'i-jar|#d9d19a'],
  [/garlic|lahsun|vellulli|veluthulli|poondu/, 'i-garlic'],
  [/cardamom|elaichi|elachi|yelakki/, 'i-cardamom'],
  [/clove|laung|lavang/, 'i-clove'],
  [/cinnamon|dalchini/, 'i-cinn'],
  [/curry lea|karivepaku|kariveppila|kadi patta/, 'i-bay|#3f8f3a'],
  [/bay lea|tej ?patta|biryani lea/, 'i-bay'],
  [/coriander lea|cilantro|kothimeera|kothamalli|dhania lea|coriander$/, 'i-leaf'],
  [/mint|pudina/, 'i-mint'],
  [/spinach|palak|greens/, 'i-spinach'],
  [/saffron|kesar|kumkuma/, 'i-saffron'],
  [/ginger|adrak|allam|inji/, 'i-ginger'],
  [/tamarind|imli|chintapandu|puli/, 'i-jar|#7a4a2a'],
  [/eggplant|brinjal|baingan|vankaya|kathirikkai|aubergine/, 'i-bowl'], // no correct drawing yet: neutral, never the egg
  [/nutmeg|jaiphal|\bmace\b|javitri|star anise|asafoetida|\bhing\b/, 'i-bowl'],
  [/chickpea|kabuli|rajma|kidney bean|\bbeans?\b/, 'i-seeds|#c9a06a'],
  [/chicken|mutton|lamb|goat|meat|keema|beef|pork/, 'i-chicken'],
  [/fish|prawn|shrimp|meen|chepa|machli|seafood/, 'i-fish'],
  [/egg/, 'i-eggs'],
  [/rice|basmati|poha|biyyam|akki|arisi/, 'i-rice'],
  [/onion|shallot|pyaz|ulli|ullipaya|vengayam/, 'i-onion'],
  [/tomato|tamatar|thakkali/, 'i-tomato'],
  [/potato|aloo|bangala/, 'i-potato'],
  [/paneer/, 'i-paneer'],
  [/yog|curd|dahi|perugu|thayir/, 'i-yogurt'],
  [/cream|malai/, 'i-cream'],
  [/milk powder/, 'i-powder|#f7f1df'],
  [/milk|paal/, 'i-milk'],
  [/ghee|butter|neyyi|nei/, 'i-ghee'],
  [/oil/, 'i-oil'],
  [/water|stock|broth/, 'i-water'],
  [/salt|uppu|namak/, 'i-salt'],
  [/sugar|jaggery|gur|bellam|sakkarai/, 'i-powder|#ffffff'],
  [/flour|maida|atta|besan|rava|semolina|sooji/, 'i-flour'],
  [/lemon|lime|nimbu/, 'i-lemon'],
  [/mango/, 'i-mango'],
  [/carrot/, 'i-carrot'],
  [/peas|matar|batani/, 'i-pea'],
  [/cashew|kaju|almond|badam|peanut|groundnut|walnut|pistachio|nut/, 'i-nut'],
  [/coconut|kobbari|thengai|thenga/, 'i-coconut'],
  [/rose water|kewra/, 'i-rose'],
  [/baking soda|soda/, 'i-soda'],
  [/batter/, 'i-batter'],
  [/\bice\b/, 'i-ice'],
]
export function ingredientIcon(name) {
  const n = String(name || '').toLowerCase()
  for (const [re, spec] of RULES) if (re.test(n)) return spec
  return 'i-bowl' // honest fallback: "an ingredient in a bowl"
}

// ---------- the finished dish, assembled from the recipe itself
// A curry or rice cover is drawn from what is really in it: the gravy colour from the dish, the pieces from its main
// ingredient (by weight). Never a fixed picture that can be wrong (no paneer in a chicken curry, no chicken in veg
// biryani).
const MAINS = [ // [name, test on an ingredient or title]
  ['chicken', /chicken|murgh|kodi|kozhi/],
  ['mutton', /mutton|lamb|goat|gosht|keema|mamsam|beef|pork/],
  ['prawn', /prawn|shrimp|jhinga|royyalu|chemmeen|\beral\b/],
  ['fish', /fish|\bmeen\b|machli|\bchepa|salmon|\btuna\b|pomfret|surmai|\bbasa\b|\bsole\b/],
  ['egg', /\beggs?\b|anda|guddu|muttai/],
  ['paneer', /paneer|cottage cheese|tofu/],
  ['chana', /chickpea|chana|chole|kabuli|rajma|kidney bean|lobia|black-eyed/],
  ['potato', /potato|aloo|bangala/],
  ['veg', /peas|matar|carrot|beans|cauliflower|gobi|capsicum|bell pepper|mixed veg|vegetable|brinjal|eggplant|okra|bhindi|mushroom|corn/],
]
export function mainOf(r) {
  const title = `${r.title || ''}`.toLowerCase()
  for (const [m, re] of MAINS) if (re.test(title)) return m // the name says it: "Hara Chicken Curry"
  let best = null, bestG = 0
  for (const g of r.ingredients || []) {
    const n = String(g.name || '').toLowerCase()
    if (/powder|masala|stock|broth|sauce|paste/.test(n)) continue // chicken masala powder is not chicken
    const hit = MAINS.find(([, re]) => re.test(n))
    if (hit && (g.grams || 0) >= bestG) { best = hit[0]; bestG = g.grams || 0 }
  }
  return best || 'none'
}
export function gravyOf(r) {
  const t = `${r.title || ''} ${(r.tags || []).join(' ')}`.toLowerCase()
  if (/hara|green|palak|saag|spinach|methi|pudina|mint|coriander|cilantro|pesto/.test(t)) return 'green'
  if (/korma|kurma|white|shahi|malai|stew|moilee|molee|alfredo|cream/.test(t)) return 'white'
  if (/\bdal\b|daal|dhal|kadhi|sambar|lentil|yellow|turmeric/.test(t)) return 'yellow'
  return 'red'
}
const GRAVY = { red: ['#c9562a', '#e2874e'], green: ['#4f9a4c', '#7cc070'], white: ['#f3e6c8', '#fffaf0'], yellow: ['#e8b23c', '#f6d27a'] }

// pieces, drawn around (x, y) on a surface
const cube = (x, y, s = 13) => `<path d="M${x} ${y}l${s} -${s * .45}l${s} ${s * .45}l-${s} ${s * .45}Z" fill="#fffaf0"/><path d="M${x} ${y}v${s * .9}l${s} ${s * .45}v-${s * .9}M${x + s} ${y + s * .45}v${s * .9}l${s}-${s * .45}v-${s * .9}" fill="#f1e6cf"/>`
const PIECE = {
  chicken: (x, y, r = 0) => `<g transform="rotate(${r} ${x} ${y})"><path d="M${x - 16} ${y + 1}c0-9 10-13 19-9c5 2 7 6 6 9c-1 4-6 7-13 7c-7 0-12-2-12-7Z" fill="#e3a94a"/><path d="M${x + 8} ${y - 1}l9 -4" stroke-width="4.5"/><path d="M${x + 8} ${y - 1}l9 -4" stroke="#fffaf0" stroke-width="2"/><circle cx="${x + 18}" cy="${y - 6}" r="2.6" fill="#fffaf0" stroke-width="1.6"/><circle cx="${x + 19}" cy="${y - 2.5}" r="2.6" fill="#fffaf0" stroke-width="1.6"/></g>`,
  mutton: (x, y, r = 0) => `<g transform="rotate(${r} ${x} ${y})"><path d="M${x - 13} ${y - 2}c2-9 18-11 24-4c5 6 1 14-8 15c-9 1-18-2-16-11Z" fill="#6a3a22"/><path d="M${x + 6} ${y - 8}l7-5m-2-2a2.5 2.5 0 1 1 4 3" fill="#fffaf0" stroke-width="2"/></g>`,
  prawn: (x, y, r = 0) => `<g transform="rotate(${r} ${x} ${y})"><path d="M${x - 12} ${y - 4}c2-8 14-11 21-5c7 6 5 16-3 19c-4 1-7 0-8-2c5 0 9-3 8-8c-1-5-8-7-12-3c-2 2-4 1-6-1Z" fill="#fbe3d2"/><path d="M${x - 2} ${y - 9}l-1 5m7-3l-3 4m6 2l-5 1" fill="none" stroke-width="1.5"/></g>`,
  fish: (x, y, r = 0) => `<g transform="rotate(${r} ${x} ${y})"><path d="M${x - 15} ${y}c4-8 24-8 30 0c-6 8-26 8-30 0Z" fill="#f4efe6"/><path d="M${x - 4} ${y - 4}c2 3 2 6 0 8m7-8c2 3 2 6 0 8" fill="none" stroke-width="1.6"/></g>`,
  egg: (x, y, r = 0) => `<g transform="rotate(${r} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="15" ry="10" fill="#fffaf0"/><circle cx="${x}" cy="${y}" r="5.5" fill="#f2a523"/></g>`,
  paneer: (x, y) => cube(x - 13, y - 4),
  chana: (x, y) => [[0, 0], [9, 3], [-8, 4], [3, -6]].map(([dx, dy]) => `<circle cx="${x + dx}" cy="${y + dy}" r="5" fill="#e2b46a" stroke-width="1.8"/>`).join(''),
  potato: (x, y) => `<rect x="${x - 9}" y="${y - 7}" width="17" height="14" rx="3" fill="#f6d27a" transform="rotate(12 ${x} ${y})"/>`,
  veg: (x, y) => `<circle cx="${x - 7}" cy="${y}" r="4.5" fill="#6aa84f" stroke-width="1.8"/><rect x="${x}" y="${y - 6}" width="11" height="10" rx="2" fill="#ef8a2c" stroke-width="1.8"/><circle cx="${x + 4}" cy="${y + 8}" r="4" fill="#6aa84f" stroke-width="1.8"/>`,
  none: () => '',
}
const STEAM2 = '<g fill="none" stroke="var(--ink)" stroke-width="3.4" stroke-linecap="round" opacity=".38"><path d="M76 52C68 42 84 34 76 22"/><path d="M100 46C92 36 108 28 100 16"/><path d="M124 52C116 42 132 34 124 22"/></g>'
const garnish = (cx, cy, c = '#4fa04a') => `<g fill="${c}" stroke-width="2"><ellipse cx="${cx - 30}" cy="${cy + 2}" rx="6" ry="3" transform="rotate(-30 ${cx - 30} ${cy + 2})"/><ellipse cx="${cx + 34}" cy="${cy - 4}" rx="6" ry="3" transform="rotate(25 ${cx + 34} ${cy - 4})"/></g>`

function bowlCover(gravy, main) {
  const [g, hi] = GRAVY[gravy]
  const spots = [[72, 92, -20], [104, 88, 15], [128, 98, -8], [88, 104, 30]]
  const pieces = main === 'none' ? '' : spots.slice(0, main === 'chana' || main === 'veg' ? 3 : 4).map(([x, y, r]) => PIECE[main](x, y, r)).join('')
  return `<g ${S3}><path d="M14 92C14 148 52 176 100 176C148 176 186 148 186 92Z" fill="#efe6d6"/><path d="M18 114C42 138 158 138 182 114" fill="none" stroke="${g}" stroke-width="6"/><ellipse cx="100" cy="92" rx="86" ry="28" fill="#f7f1e4"/><ellipse cx="100" cy="94" rx="74" ry="21" fill="${g}"/><path d="M50 96C70 88 86 102 104 94C122 88 136 100 152 94" fill="none" stroke="${hi}" stroke-width="3.5"/>${pieces}${gravy === 'green' ? '<path d="M84 100c8-6 20-6 28 0" fill="none" stroke="#fffaf0" stroke-width="3"/>' : garnish(100, 96)}${STEAM2}</g>`
}
function riceCover(rice, main) {
  const fill = rice === 'yellow' ? '#f1c04a' : '#fbf6ea'
  const spots = [[78, 92, -18], [120, 96, 20], [100, 118, 5]]
  // on yellow rice golden chicken disappears: the browned drumstick drawing stands out there
  const piece = main === 'chicken' ? (x, y, r) => `<use href="#i-chicken" x="${x - 20}" y="${y - 20}" width="40" height="40" transform="rotate(${r} ${x} ${y})"/>` : PIECE[main]
  const pieces = main === 'none' ? '' : spots.map(([x, y, r]) => piece(x, y, r)).join('')
  const grains = [[70, 122, -25], [110, 116, 20], [138, 128, -15], [94, 136, 10], [60, 138, 30], [126, 140, -20], [84, 108, 15]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="2.8" transform="rotate(${r} ${x} ${y})" fill="#fffaf0" stroke-width="1.6"/>`).join('')
  return `<g ${S3}><ellipse cx="100" cy="150" rx="90" ry="26" fill="#fff"/><ellipse cx="100" cy="150" rx="72" ry="18" fill="#fbfaf8" stroke="#7d9bc4"/><path d="M34 146C38 100 68 68 100 64C132 68 162 100 166 146C140 164 60 164 34 146Z" fill="${fill}"/>${rice === 'yellow' ? '<g fill="none" stroke="#e78a2a" stroke-width="4"><path d="M54 134C62 112 80 96 98 90"/><path d="M122 152C132 136 144 124 156 120"/></g>' : ''}${grains}${pieces}<use href="#i-mint" x="92" y="54" width="26" height="26"/>${STEAM2}</g>`
}
function plateCover(main) {
  const spots = [[74, 136, -15], [104, 128, 20], [130, 140, -5], [92, 150, 35], [118, 154, 10]]
  return `<g ${S3}><ellipse cx="100" cy="146" rx="90" ry="26" fill="#fff"/><ellipse cx="100" cy="146" rx="72" ry="18" fill="#fbfaf8" stroke="#7d9bc4"/>${spots.map(([x, y, r]) => PIECE[main](x, y, r)).join('')}${garnish(100, 140)}<g transform="translate(0 48)">${STEAM2}</g></g>`
}
/** The symbol markup for a cover id made by coverFor (c-bowl-<gravy>-<main> or c-rice-<colour>-<main>), or null. */
export function coverSymbol(id) {
  const m = /^c-(bowl|rice|plate)-([a-z]+)-([a-z]+)$/.exec(id)
  if (!m || !PIECE[m[3]]) return null
  const body = m[1] === 'bowl' ? (GRAVY[m[2]] ? bowlCover(m[2], m[3]) : null) : m[1] === 'rice' ? riceCover(m[2], m[3]) : plateCover(m[3])
  return body && `<symbol id="${id}" viewBox="0 0 200 200">${body}</symbol>`
}

/** The finished dish for the recipe header and cards. */
export function coverFor(r) {
  const t = `${r.title || ''} ${(r.tags || []).join(' ')}`.toLowerCase()
  if (/dosa|uttapam|pesarattu/.test(t)) return 'd-dosa'
  if (/lassi|shake|smoothie|juice|milkshake|buttermilk|chaas|\bchai\b|\btea\b|coffee/.test(t) || r.category === 'Drinks') return 'd-lassi'
  if (/jamun|rasgulla|ladoo|laddu/.test(t)) return 'd-jamun'
  if (/kheer|payasam|halwa|pudding|dessert|sweet|cake|cookie/.test(t) || r.category === 'Dessert') return 'd-dessert'
  if (/ramen|noodle/.test(t)) return 'd-plate'
  const main = mainOf(r)
  if (/biryani|biriyani|pulao|pulav|fried rice|pilaf|tahari|tehri/.test(t) || r.category === 'Rice') return `c-rice-${/biryani|biriyani|tahari|tehri/.test(t) ? 'yellow' : 'white'}-${main}`
  if (/sambar|\bdal\b|daal|dhal|rasam|lentil|soup|bisi bele|khichdi/.test(t) && main === 'none') return 'd-dal'
  if (/curry|masala|korma|kurma|gravy|stew|saag|palak|kadhi|sambar|\bdal\b|daal|dhal|soup|kosha|kassa|chettinad|vindaloo|tikka|butter|makhani|kadai|karahi|do pyaza|rogan|salan|pulusu|kuzhambu|gassi|moilee|molee/.test(t) || ['Curry', 'Soup'].includes(r.category))
    return `c-bowl-${gravyOf(r)}-${main}`
  // dry dishes (fry, roast, paratha...): a plate, never a bowl of gravy; with its main ingredient when there is one
  return main !== 'none' && main !== 'potato' ? `c-plate-dry-${main}` : 'd-plate'
}

export const iu = (spec) => { const [id, c] = String(spec).split('|'); return `<use href="#${id}"${c ? ` style="--c:${c}"` : ''}/>` }
