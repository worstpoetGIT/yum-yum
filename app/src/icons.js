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

/** The finished dish for the recipe header and cards, by dish name first, then by category. */
export function coverFor(r) {
  const t = `${r.title || ''} ${(r.tags || []).join(' ')}`.toLowerCase()
  if (/biryani|biriyani|pulao|pulav|fried rice|pilaf/.test(t)) return 'd-biryani'
  if (/dosa|uttapam|pesarattu/.test(t)) return 'd-dosa'
  if (/egg curry|egg masala|anda curry|egg gravy/.test(t)) return 'd-egg'
  if (/palak|saag|spinach|methi (curry|malai)|green curry/.test(t)) return 'd-palak'
  if (/lassi|shake|smoothie|juice|milkshake|buttermilk|chaas/.test(t)) return 'd-lassi'
  if (/jamun|rasgulla|ladoo|laddu/.test(t)) return 'd-jamun'
  if (/sambar|\bdal\b|daal|rasam|lentil|soup|bisi bele|khichdi/.test(t)) return 'd-dal'
  if (/kheer|payasam|halwa|pudding|dessert|sweet/.test(t)) return 'd-dessert'
  if (/ramen|noodle/.test(t)) return 'd-plate'
  const byCat = { Rice: 'd-biryani', Curry: 'd-curry', Drinks: 'd-lassi', Dessert: 'd-dessert', Soup: 'd-dal', Breakfast: 'd-plate' }
  return byCat[r.category] || 'd-plate'
}

export const iu = (spec) => { const [id, c] = String(spec).split('|'); return `<use href="#${id}"${c ? ` style="--c:${c}"` : ''}/>` }
