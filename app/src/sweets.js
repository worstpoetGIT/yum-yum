// Sweets and drinks get their own drawings: a cake is a cake on a stand, a milkshake is a tall glass with cream on
// top, hot chocolate is a mug with marshmallows. Only hot things steam. Each takes the colour of what is served
// (the frosting, the shake, the juice), printed in the crayon inks: red, mustard, green, paper (white/vanilla)
// and ink (chocolate, coffee).
const S3 = 'stroke="var(--ink)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"'
const STEAM = '<g fill="none" stroke="var(--ink)" stroke-width="3.4" stroke-linecap="round" opacity=".38"><path d="M76 52C68 42 84 34 76 22"/><path d="M100 46C92 36 108 28 100 16"/><path d="M124 52C116 42 132 34 124 22"/></g>'
const SHADOW = (cy = 184, rx = 70) => `<ellipse cx="100" cy="${cy}" rx="${rx}" ry="8" fill="#000" opacity=".13" stroke="none"/>`
const PLATE = '<ellipse cx="100" cy="152" rx="90" ry="24" fill="#fff"/><ellipse cx="100" cy="152" rx="72" ry="16" fill="#fbfaf8" stroke="#7d9bc4"/>'
const RED = '#d9452b', YEL = '#f2c230', GOLD = '#e9b45a', GRN = '#5fa04e', BLUE = '#7d9bc4', PAPER = '#fffdf6', INK = 'var(--ink)'

/** The colours a sweet or drink can be. Brown is chocolate or coffee: ink. */
export const SWEET_COLOURS = { red: RED, yellow: YEL, green: GRN, white: PAPER, brown: INK }
const fill = (c) => SWEET_COLOURS[c] || PAPER
// on an ink (chocolate) surface the details are paper, otherwise ink
const onTop = (c) => (c === 'brown' ? PAPER : INK)

// frosting dripping over the front edge of a round top (centre 100, radius rx, ry at y)
function drips(y, rx, ry, colour) {
  let d = `M${100 - rx} ${y}`
  const n = 7
  for (let i = 0; i <= n; i++) {
    const x = 100 - rx + (2 * rx * i) / n, e = y + ry * Math.sqrt(Math.max(0, 1 - ((x - 100) / rx) ** 2))
    const len = [10, 18, 8, 22, 12, 16, 9, 14][i]
    d += ` L${x.toFixed(1)} ${(e + len).toFixed(1)}`
    if (i < n) { const xm = x + rx / n, em = y + ry * Math.sqrt(Math.max(0, 1 - ((xm - 100) / rx) ** 2)); d += ` Q${xm.toFixed(1)} ${(em + 2).toFixed(1)} ${(x + (2 * rx) / n).toFixed(1)} ${(em + 10).toFixed(1)}` }
  }
  d += ` L${100 + rx} ${y} Z`
  return `<path d="${d}" fill="${fill(colour)}"/>`
}

function cake(c) {
  const sponge = c === 'brown' ? INK : c === 'yellow' ? PAPER : GOLD
  return `${SHADOW(190, 44)}<path d="M84 166L78 186H122L116 166Z" fill="${BLUE}"/><ellipse cx="100" cy="162" rx="88" ry="17" fill="${BLUE}"/><ellipse cx="100" cy="158" rx="84" ry="14" fill="#fff"/>
<path d="M34 90V146A66 18 0 0 0 166 146V90Z" fill="${sponge}"/>
<path d="M34 114A66 18 0 0 0 166 114V124A66 18 0 0 1 34 124Z" fill="${fill(c)}"/>
${drips(90, 66, 20, c)}<ellipse cx="100" cy="90" rx="66" ry="20" fill="${fill(c)}"/>
<g stroke-width="2.4"><circle cx="76" cy="84" r="8" fill="${RED}"/><circle cx="100" cy="92" r="8" fill="${RED}"/><circle cx="124" cy="84" r="8" fill="${RED}"/></g>
<g fill="none" stroke-width="2.4"><path d="M76 76C78 68 82 64 88 62M100 84C100 76 104 70 110 68M124 76C126 68 130 66 134 64"/></g>
<g fill="${GRN}" stroke-width="2"><ellipse cx="90" cy="64" rx="7" ry="3.4" transform="rotate(-20 90 64)"/><ellipse cx="136" cy="66" rx="7" ry="3.4" transform="rotate(20 136 66)"/></g>`
}

function cupcake(c) {
  const sprinkle = c === 'red' ? [YEL, GRN, BLUE] : [RED, GRN, BLUE]
  return `${SHADOW(184, 50)}<path d="M56 116L70 180H130L144 116Z" fill="${BLUE}"/><path d="M76 118L84 180M92 118L95 180M108 118L105 180M124 118L116 180" fill="none" stroke-width="2.4"/>
<path d="M48 122C34 104 54 86 68 92C64 70 92 60 102 74C112 60 142 70 134 92C150 88 166 106 152 122C130 130 72 130 48 122Z" fill="${fill(c)}"/>
<path d="M70 92C80 98 120 98 132 92M84 74C92 80 112 80 118 74" fill="none" stroke-width="2.4"/>
<g stroke="none"><rect x="64" y="104" width="9" height="3.4" rx="1.6" fill="${sprinkle[0]}" transform="rotate(25 68 105)"/><rect x="96" y="108" width="9" height="3.4" rx="1.6" fill="${sprinkle[1]}" transform="rotate(-30 100 109)"/><rect x="124" y="104" width="9" height="3.4" rx="1.6" fill="${sprinkle[2]}" transform="rotate(40 128 105)"/><rect x="84" y="88" width="9" height="3.4" rx="1.6" fill="${sprinkle[2]}" transform="rotate(-15 88 89)"/><rect x="112" y="86" width="9" height="3.4" rx="1.6" fill="${sprinkle[0]}" transform="rotate(20 116 87)"/></g>
<circle cx="102" cy="58" r="10" fill="${RED}"/><path d="M104 48C106 38 112 32 120 30" fill="none" stroke-width="2.6"/>`
}

function cookies(c) {
  const dough = c === 'brown' ? INK : GOLD, chip = c === 'brown' ? PAPER : INK
  const cookie = (cx, cy, rx) => `<path d="M${cx - rx} ${cy}V${cy + 8}A${rx} ${rx * 0.42} 0 0 0 ${cx + rx} ${cy + 8}V${cy}Z" fill="${dough}"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.42}" fill="${dough}"/>` +
    `<g fill="${chip}" stroke="none"><circle cx="${cx - rx * 0.4}" cy="${cy - 3}" r="3.4"/><circle cx="${cx + rx * 0.1}" cy="${cy + 4}" r="3.4"/><circle cx="${cx + rx * 0.5}" cy="${cy - 4}" r="3"/><circle cx="${cx - rx * 0.05}" cy="${cy - 9}" r="2.6"/><circle cx="${cx - rx * 0.6}" cy="${cy + 6}" r="2.4"/></g>`
  return `${SHADOW(180, 84)}${PLATE}${cookie(72, 120, 36)}${cookie(72, 104, 36)}${cookie(130, 132, 40)}${cookie(100, 88, 38)}`
}

function bars(c) {
  // brownies, fudge, barfi: squares stacked on a plate
  const top = fill(c), side = c === 'brown' ? INK : c === 'white' ? GOLD : top
  const sq = (x, y) => `<path d="M${x} ${y}L${x + 30} ${y - 12}L${x + 66} ${y - 4}L${x + 36} ${y + 8}Z" fill="${top}"/><path d="M${x} ${y}V${y + 22}L${x + 36} ${y + 30}V${y + 8}Z" fill="${side}"/><path d="M${x + 36} ${y + 8}V${y + 30}L${x + 66} ${y + 18}V${y - 4}Z" fill="${side}"/>`
  const bits = c === 'brown' ? `<g fill="${PAPER}" stroke="none"><path d="M70 112l8 -2l2 4l-7 2z"/><path d="M116 120l9 -1l1 4l-8 1z"/><path d="M92 86l8 -2l2 3l-7 2z"/></g>`
    : `<g fill="${GRN}" stroke-width="1.6"><rect x="66" y="108" width="7" height="3" transform="rotate(20 70 109)"/><rect x="118" y="118" width="7" height="3" transform="rotate(-20 121 119)"/><rect x="94" y="84" width="7" height="3" transform="rotate(30 97 85)"/></g>`
  return `${SHADOW(180, 84)}${PLATE}${sq(42, 116)}${sq(98, 124)}${sq(68, 92)}${bits}`
}

function pie(c) {
  const f = c === 'white' || c === 'yellow' ? YEL : fill(c === 'brown' ? 'brown' : c || 'red')
  const strip = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${INK}" stroke-width="15"/><path d="M${x1} ${y1}L${x2} ${y2}" stroke="${GOLD}" stroke-width="9"/>`
  return `${SHADOW(182, 84)}<path d="M14 112L26 156C40 172 160 172 174 156L186 112Z" fill="${BLUE}"/><ellipse cx="100" cy="112" rx="86" ry="30" fill="${GOLD}"/>
<ellipse cx="100" cy="112" rx="70" ry="22" fill="${f === YEL ? GOLD : f}"/>
${strip(56, 96, 46, 124)}${strip(86, 92, 78, 133)}${strip(118, 92, 112, 133)}${strip(150, 98, 144, 126)}
${strip(40, 104, 160, 104)}${strip(36, 120, 164, 120)}
<ellipse cx="100" cy="112" rx="78" ry="26" fill="none" stroke="${INK}" stroke-width="15"/><ellipse cx="100" cy="112" rx="78" ry="26" fill="none" stroke="${GOLD}" stroke-width="9"/>`
}

function iceCream(c) {
  const a = fill(c || 'red'), b = c === 'white' ? RED : PAPER, d = c === 'yellow' ? GRN : YEL
  const scoop = (cx, cy, r, col) => `<path d="M${cx - r} ${cy}A${r} ${r} 0 0 1 ${cx + r} ${cy}Q${cx + r * 0.6} ${cy + 9} ${cx + r * 0.3} ${cy + 4}Q${cx} ${cy + 11} ${cx - r * 0.3} ${cy + 4}Q${cx - r * 0.6} ${cy + 9} ${cx - r} ${cy}Z" fill="${col}"/>`
  return `${SHADOW(186, 40)}<path d="M88 150H112L118 178H82Z" fill="${BLUE}"/><ellipse cx="100" cy="180" rx="30" ry="6" fill="${BLUE}"/>
<path d="M36 108C36 140 64 154 100 154C136 154 164 140 164 108Z" fill="#9fc3e6"/>
${scoop(70, 106, 28, a)}${scoop(130, 106, 28, b)}${scoop(100, 86, 28, d)}
<path d="M128 70L150 30L160 36L140 76Z" fill="${GOLD}"/><path d="M134 62L152 34M140 66L156 38" fill="none" stroke-width="2"/>
<circle cx="96" cy="54" r="9" fill="${RED}"/><path d="M98 45C100 36 106 30 114 28" fill="none" stroke-width="2.6"/>`
}

function pancakes(c) {
  const syrup = c === 'red' ? RED : INK
  let stack = ''
  for (let i = 0; i < 4; i++) { const y = 140 - i * 15; stack += `<path d="M38 ${y}V${y + 10}A62 18 0 0 0 162 ${y + 10}V${y}Z" fill="${GOLD}"/><ellipse cx="100" cy="${y}" rx="62" ry="18" fill="${YEL}"/>` }
  return `${SHADOW(182, 84)}${PLATE}${stack}
<path d="M58 95C70 86 130 86 142 95C146 104 136 108 132 106L130 128C128 134 122 134 122 128L120 108C108 112 92 112 80 108L78 120C76 126 70 126 70 120L68 104C60 104 54 100 58 95Z" fill="${syrup}"/>
<path d="M88 84L106 78L120 86L102 92Z" fill="${PAPER}"/><path d="M88 84V88L102 96V92M102 96L120 90V86" fill="${YEL}" stroke-width="2.4"/>
<g fill="${BLUE}" stroke-width="2"><circle cx="34" cy="158" r="7"/><circle cx="48" cy="166" r="7"/><circle cx="160" cy="162" r="7"/><circle cx="172" cy="152" r="6"/></g>`
}

// hot: a mug (hot chocolate) or a cup on a saucer (tea, coffee); colour is what is in it
function mug(c) {
  const drink = c === 'brown' || !c ? INK : fill(c)
  return `${SHADOW(186, 56)}<path d="M146 92C182 88 182 150 146 146V132C162 134 162 104 146 106Z" fill="${RED}"/>
<path d="M50 80V160C50 174 62 182 78 182H122C138 182 150 174 150 160V80Z" fill="${RED}"/><path d="M52 112C80 122 120 122 148 112" fill="none" stroke="${PAPER}" stroke-width="6"/>
<ellipse cx="100" cy="80" rx="50" ry="14" fill="#fff"/><ellipse cx="100" cy="81" rx="43" ry="10" fill="${drink}"/>
<g fill="${PAPER}" stroke-width="2.4"><rect x="74" y="70" width="14" height="12" rx="3" transform="rotate(-12 81 76)"/><rect x="96" y="66" width="14" height="12" rx="3" transform="rotate(10 103 72)"/><rect x="114" y="74" width="13" height="11" rx="3" transform="rotate(-6 120 79)"/></g>${STEAM}`
}
function cup(c) {
  const drink = c === 'brown' ? INK : c === 'green' ? GRN : c === 'red' ? RED : GOLD
  return `${SHADOW(186, 76)}<ellipse cx="100" cy="166" rx="80" ry="18" fill="${BLUE}"/><ellipse cx="100" cy="162" rx="58" ry="11" fill="#fff"/>
<path d="M146 104C176 100 176 140 140 142V130C156 130 158 112 146 114Z" fill="#fff"/>
<path d="M44 96C44 140 66 166 100 166C134 166 156 140 156 96Z" fill="#fff"/><path d="M50 122C76 132 124 132 150 122" fill="none" stroke="${BLUE}" stroke-width="6"/>
<ellipse cx="100" cy="96" rx="56" ry="14" fill="#fff"/><ellipse cx="100" cy="97" rx="49" ry="10" fill="${drink}"/>
${c === 'brown' ? `<path d="M100 104C88 96 86 88 94 88C98 88 100 92 100 92C100 92 102 88 106 88C114 88 112 96 100 104Z" fill="${PAPER}" stroke="none"/>` : ''}${STEAM}`
}

// cold: a tall glass with cream on top (milkshake), or with ice and a fruit wheel (juice, lemonade)
function shake(c) {
  const drink = fill(c || 'red')
  return `${SHADOW(186, 44)}<path d="M54 64H146L132 176C131 181 127 184 121 184H79C73 184 69 181 68 176Z" fill="#eef3f7"/>
<path d="M58 78H142L132 176C131 181 127 184 121 184H79C73 184 69 181 68 176Z" fill="${drink}"/>
<path d="M120 4L106 110" stroke="${BLUE}" stroke-width="10"/><path d="M118 16L116 30M114 42L112 56" stroke="${PAPER}" stroke-width="4" fill="none"/>
<path d="M50 70C38 60 52 46 64 52C62 36 84 30 92 42C98 28 122 30 122 46C136 40 154 54 146 70C120 80 78 80 50 70Z" fill="${PAPER}"/>
<path d="M70 60C80 66 112 66 126 58" fill="none" stroke-width="2.4"/>
<circle cx="92" cy="30" r="10" fill="${RED}"/><path d="M94 20C96 10 102 6 108 4" fill="none" stroke-width="2.6"/>
${c === 'brown' ? '' : `<path d="M84 90L74 170" stroke="${PAPER}" stroke-width="6" opacity=".6"/>`}`
}
function juice(c) {
  const drink = c === 'white' ? YEL : fill(c || 'yellow'), wheel = c === 'green' ? GRN : c === 'red' ? RED : YEL
  return `${SHADOW(186, 46)}<path d="M56 42H144L134 176C133 181 129 184 123 184H77C71 184 67 181 66 176Z" fill="#eef3f7"/>
<path d="M59 70H141L134 176C133 181 129 184 123 184H77C71 184 67 181 66 176Z" fill="${drink}"/>
<g fill="#eef3f7" stroke-width="2.4"><rect x="72" y="80" width="24" height="22" rx="4" transform="rotate(-10 84 91)"/><rect x="102" y="88" width="24" height="22" rx="4" transform="rotate(14 114 99)"/><rect x="84" y="112" width="22" height="20" rx="4" transform="rotate(6 95 122)"/></g>
<path d="M66 6L86 120" stroke="${RED}" stroke-width="9"/>
<circle cx="146" cy="44" r="26" fill="${wheel}"/><circle cx="146" cy="44" r="19" fill="${wheel === YEL ? '#f8dc7a' : wheel}" stroke-width="2"/><path d="M146 25V63M127 44H165M133 31L159 57M159 31L133 57" fill="none" stroke-width="2"/>
<g fill="${GRN}" stroke-width="2"><ellipse cx="104" cy="34" rx="12" ry="6" transform="rotate(-30 104 34)"/></g>`
}

const MAKERS = { cake, cupcake, cookies, bars, pie, ice: iceCream, pancakes, mug, cup, shake, juice }
const HOT = ['mug', 'cup']
// what each looks like when nothing says otherwise
const DEFAULT = { cake: 'white', cupcake: 'red', cookies: 'yellow', bars: 'brown', pie: 'red', ice: 'red', pancakes: 'yellow', mug: 'brown', cup: 'yellow', shake: 'red', juice: 'yellow' }
/** The reader's picture form for sweets and drinks → our kind. */
export const FORM_KIND = { cake: 'cake', cupcake: 'cupcake', cookies: 'cookies', bars: 'bars', pie: 'pie', ice_cream: 'ice', pancakes: 'pancakes', hot_chocolate: 'mug', hot_drink: 'cup', milkshake: 'shake', juice: 'juice' }
/** The cover id for a sweet or drink: c-sw-<kind>-<colour>. */
export function sweetCover(kind, title, pictureColour) {
  const t = String(title || '').toLowerCase()
  // barfi, mysore pak, chikki are milk or gram-flour sweets, not brownies
  const def = kind === 'bars' && !/brownie|fudge/.test(t) ? (/mysore pak|chikki|besan/.test(t) ? 'yellow' : 'white') : DEFAULT[kind]
  return `c-sw-${kind}-${sweetColour(title, pictureColour) || def}`
}
export const SAVOURY_CAKE = /(fish|crab|rice|potato|corn|salmon|tuna|veg|vegetable|lentil|chickpea|prawn|shrimp|paneer|aloo) ?cakes?\b/

/** `c-sw-<kind>-<colour>` → its <symbol>, or null. */
export function sweetSymbol(id) {
  const m = /^c-sw-([a-z]+)-([a-z]+)$/.exec(id)
  if (!m || !MAKERS[m[1]] || !SWEET_COLOURS[m[2]]) return null
  return `<symbol id="${id}" viewBox="0 0 200 200"><g ${S3}>${MAKERS[m[1]](m[2])}</g></symbol>`
}
export const isHot = (id) => HOT.some((k) => id.startsWith(`c-sw-${k}-`))

/**
 * What kind of sweet or drink the dish's own name says it is, or null. Names first, so the recipes read before
 * these drawings existed get them too. A fish cake or a rice cake is not a cake.
 */
export function sweetKind(title) {
  const t = String(title || '').toLowerCase()
  if (/hot chocolate|hot cocoa|drinking chocolate/.test(t)) return 'mug'
  if (/milk ?shake|\bshake\b|smoothie|frapp|thick ?shake|falooda/.test(t)) return 'shake'
  if (/\bjuice\b|lemonade|nimbu pani|shikanji|mojito|sharbat|sherbet|cooler|iced tea|punch\b|spritzer/.test(t)) return 'juice'
  if (/coffee|latte|cappuccino|espresso|mocha|americano|\bchai\b|\btea\b|kahwa|masala milk|haldi doodh|golden milk|badam milk/.test(t)) return /mocha|hot milk|badam milk|haldi|golden milk/.test(t) ? 'mug' : 'cup'
  if (/pancake|waffle|crepe|crêpe|hotcake/.test(t)) return 'pancakes'
  if (/cupcake|muffin/.test(t)) return 'cupcake'
  if (SAVOURY_CAKE.test(t)) return null
  if (/cake|gateau|gâteau|torte|tres leches|swiss roll/.test(t)) return 'cake'
  if (/cookie|biscuit|shortbread|macaron|nankhatai/.test(t)) return 'cookies'
  if (/brownie|blondie|fudge|barfi|burfi|mysore pak|chikki|\bbars?\b/.test(t)) return 'bars'
  if (/(?<!pot |shepherd'?s |cottage |meat |chicken )\bpie\b|\btart\b|tartlet|cobbler|crumble/.test(t)) return 'pie'
  if (/ice ?cream|kulfi|gelato|sundae|sorbet|frozen yogh?urt/.test(t)) return 'ice'
  return null
}

/** The colour of a sweet or drink from its name, when the name says it; else the reader's picture colour. */
export function sweetColour(title, pictureColour) {
  const t = String(title || '').toLowerCase()
  if (/chocolate chip|choco ?chip/.test(t) && !/double|triple|cocoa/.test(t)) return 'yellow'
  if (/chocolate|choco|cocoa|brownie|coffee|mocha|espresso|latte|cappuccino|oreo|nutella|coke|cola/.test(t)) return 'brown'
  if (/strawberry|raspberry|red velvet|cherry|rose|watermelon|beetroot|berry|pomegranate/.test(t)) return 'red'
  if (/pistachio|matcha|mint|kiwi|green apple|lime|cucumber|avocado|green tea/.test(t)) return 'green'
  if (/mango|lemon|banana|orange|pineapple|butterscotch|caramel|saffron|kesar|chai|\btea\b|turmeric|haldi/.test(t)) return 'yellow'
  if (/vanilla|white|coconut|rasmalai|milk|cream/.test(t)) return 'white'
  return SWEET_COLOURS[pictureColour] ? pictureColour : null
}
