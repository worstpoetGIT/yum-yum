// The app draws everything like a crayon print: black crayon lines on paper, flat fills in a few spot colours
// (cobalt, vermilion, mustard, leaf green: enough that turmeric never looks like chilli, or a chilli like a slug). The drawings live once, as colour cartoons (the splash still uses those). At
// start we make a print twin of every drawing, `sk-<id>`: each colour is sorted into blue, red, mustard, green, black or bare paper,
// shadows and white shine are dropped, and a filter adds the wobble and the crayon grain.

const hex = (c) => {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c).trim())
  if (!m) return null
  const h = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1]
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
}
const lum = (c) => { const v = hex(c); return v ? 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] : null }
const isInk = (c) => !c || c === 'none' || c === 'var(--ink)' || c === 'currentColor'
const PAPER = 'var(--skp, var(--paper))'
/** Which of the four inks a colour prints in. */
export function spot(c) {
  const v = hex(c)
  if (!v) return PAPER
  const [r, g, b] = v, max = Math.max(r, g, b), min = Math.min(r, g, b), L = lum(c), sat = max ? (max - min) / max : 0
  if (L < 0.2) return 'var(--ink)'
  if (sat < 0.22 || (L > 0.8 && sat < 0.45)) return PAPER // whites, creams, greys: left as paper
  let hue = 0
  if (max === r) hue = ((g - b) / (max - min) + 6) % 6
  else if (max === g) hue = (b - r) / (max - min) + 2
  else hue = (r - g) / (max - min) + 4
  hue *= 60
  if (hue >= 15 && hue < 50 && L < 0.41) return 'var(--ink)' // dark browns: tamarind, garam masala, cinnamon (meat stays red)
  if (hue >= 34 && hue < 72) return 'var(--sYellow)' // turmeric, ghee, yolk, cumin: never red, or turmeric reads as chilli
  if (hue < 34 || hue >= 300) return 'var(--sRed)'
  if (hue < 170) return 'var(--sGreen)' // leaves, chillies, peas, cardamom
  return 'var(--sBlue)' // water, blue rims
}

export function sketchSymbol(sym, doc = document) {
  const s = sym.cloneNode(true)
  s.id = 'sk-' + sym.id
  const all = [s, ...s.querySelectorAll('*')]
  for (const el of all) {
    if (!el.isConnected && el !== s && !s.contains(el)) continue // inside something already dropped
    // a drawing inside a drawing (chicken legs on the biryani) must be the crayon version too
    if (el.tagName === 'use') { const h = el.getAttribute('href'); if (h && /^#(?!sk-)/.test(h)) el.setAttribute('href', '#sk-' + h.slice(1)) }
    const fill = el.getAttribute('fill'), stroke = el.getAttribute('stroke'), sw = el.getAttribute('stroke-width')
    // drop-shadows (black blobs) and white shine lines mean nothing in a pencil sketch
    if (fill && /^#0{3}(0{3})?$/.test(fill)) { el.remove(); continue }
    if (stroke && !isInk(stroke)) {
      // coloured lines keep their colour as a crayon (noodles mustard, the naruto swirl red); pure white shine goes
      const L = lum(stroke)
      if (L != null && L > 0.93) { el.remove(); continue }
      const v = /^var\((--[a-z]+)\s*(?:,\s*([^)]+))?\)$/.exec(stroke.trim())
      el.setAttribute('stroke', v ? `var(${v[1]}${v[2] ? ', ' + spot(v[2]) : ''})` : spot(stroke))
    }
    if (fill && !isInk(fill)) {
      // `var(--c, #colour)`: the caller's colour (already a spot ink, see sk()) or this default, sorted too
      const v = /^var\((--[a-z]+)\s*(?:,\s*([^)]+))?\)$/.exec(fill.trim())
      el.setAttribute('style', `fill:${v ? `var(${v[1]}${v[2] ? ', ' + spot(v[2]) : ''})` : spot(fill)}`)
    }
    if (sw) el.setAttribute('stroke-width', String(Math.round(parseFloat(sw) * 0.85 * 100) / 100))
  }
  return s
}

/** Adds the sketch twins next to the originals, plus the crayon filters (#rough for drawings, a gentler #roughUI for buttons and boxes). */
export function addSketches(svgRoot) {
  const doc = svgRoot.ownerDocument
  const defs = doc.createElementNS('http://www.w3.org/2000/svg', 'defs')
  for (const sym of [...svgRoot.querySelectorAll('symbol')]) if (!sym.id.startsWith('sk-')) defs.appendChild(sketchSymbol(sym, doc))
  defs.insertAdjacentHTML('beforeend', `<filter id="rough" x="-6%" y="-6%" width="112%" height="112%">
    <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="7" result="wob"/>
    <feDisplacementMap in="SourceGraphic" in2="wob" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="drawn"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.95" numOctaves="1" seed="3" result="grain"/>
    <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -3.2 0 0 0 2.75" result="tooth"/>
    <feComposite in="drawn" in2="tooth" operator="in"/></filter>
    <filter id="roughUI" x="-3%" y="-8%" width="106%" height="116%">
    <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="11" result="wob"/>
    <feDisplacementMap in="SourceGraphic" in2="wob" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="drawn"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="5" result="grain"/>
    <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.1 0 0 0 1.55" result="tooth"/>
    <feComposite in="drawn" in2="tooth" operator="in"/></filter>`)
  svgRoot.appendChild(defs)
}

/** Adds a drawing made on demand (an assembled cover) and its crayon twin, once. */
export function ensureSymbol(id, markup) {
  if (!markup || document.getElementById('sk-' + id)) return
  const host = document.getElementById('sk-i-pan').parentNode // the sketches' own defs, inside the sprite
  const tpl = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  tpl.innerHTML = markup
  const sym = tpl.firstElementChild
  host.appendChild(sym)
  host.appendChild(sketchSymbol(sym))
}

/** `<use>` for a drawing spec (its colour sorted into a spot ink too) ('i-onion' or 'i-powder|#f0b81c'), in its sketch form. */
export const sk = (spec) => { const [id, c] = String(spec).split('|'); return `<use href="#sk-${id}"${c ? ` style="--c:${spot(c)}"` : ''}/>` }
