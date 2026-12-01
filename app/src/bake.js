// Speed: the crayon look comes from SVG filters (#rough, #roughUI: turbulence + displacement + grain). iPhones run
// those on the CPU, again on every frame anything moves: every slide, sheet, scroll and splash frame. So each
// drawing is "baked" once: drawn with its filter into a picture (a bitmap), then shown as that picture. Moving a
// picture costs the GPU almost nothing. Same look, none of the per-frame cost.
//
// Baked: every <svg class="d"> drawing (added at any time: watched with a MutationObserver), the shaped buttons
// (.cta) and the tab bar, and the splash's drawings (bakeSplash). The theme changing rebakes everything.

const NS = 'http://www.w3.org/2000/svg'
import { Z } from './fit.js'
// pixels per layout unit: the screen's density times the app's zoom (fit.js), capped
const dpr = () => Math.min(3.5, (window.devicePixelRatio || 1) * Z)
const cache = new Map() // hash -> Promise<url>
const done = new Map() // hash -> url, for swapping in synchronously before the next paint
const warm = new Set() // decoded pictures kept alive so their bitmaps stay ready
let filters = '' // the <filter> markup, copied from the page once

const filterDefs = () => filters || (filters = ['rough', 'roughUI'].map((id) => document.getElementById(id)?.outerHTML || '').join(''))

/** Every symbol a symbol uses (nested <use>), itself included, as markup. */
function symbolsFor(id, seen = new Set()) {
  if (seen.has(id)) return ''
  seen.add(id)
  const sym = document.getElementById(id)
  if (!sym) return ''
  let out = sym.outerHTML
  for (const u of sym.querySelectorAll('use')) {
    const ref = (u.getAttribute('href') || u.getAttribute('xlink:href') || '').slice(1)
    if (ref) out += symbolsFor(ref, seen)
  }
  return out
}

/** The custom properties a piece of markup reads, resolved where it will be shown (so colours match exactly). */
function varsFor(markup, el) {
  const cs = getComputedStyle(el)
  const names = new Set([...markup.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]))
  return [...names].map((n) => `${n}:${cs.getPropertyValue(n).trim() || 'initial'}`).join(';')
}

/** Draws an SVG document into a bitmap (a PNG blob); if the canvas refuses, the SVG itself (still drawn once). */
async function rasterize(svg, w, h) {
  const svgBlob = new Blob([svg], { type: 'image/svg+xml' })
  const src = URL.createObjectURL(svgBlob)
  const img = new Image()
  img.decoding = 'async'
  img.src = src
  await img.decode()
  try {
    const c = document.createElement('canvas')
    c.width = w; c.height = h
    c.getContext('2d').drawImage(img, 0, 0, w, h)
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'))
    if (!blob) throw new Error('no blob')
    return blob
  } catch {
    return svgBlob
  } finally {
    URL.revokeObjectURL(src)
  }
}

// ---------- kept on the phone: each picture is baked once ever, then only loaded (IndexedDB, its own database)
const PICS = 'yumyum-pics'
let picsDb = null
const idb = () => (picsDb ||= new Promise((res) => {
  const r = indexedDB.open(PICS, 1)
  r.onupgradeneeded = () => r.result.createObjectStore('p')
  r.onsuccess = () => res(r.result)
  r.onerror = () => res(null)
}))
const tx = async (mode, fn) => { const d = await idb(); if (!d) return null; return new Promise((res) => { const st = d.transaction('p', mode).objectStore('p'); const rq = fn(st); rq.onsuccess = () => res(rq.result); rq.onerror = () => res(null) }) }

/** Short stable name for a picture's recipe (FNV-1a), including the filters so a new crayon look rebakes. */
function hash(key) {
  let h1 = 0x811c9dc5, h2 = 0x01000193
  const k = key + filterDefs()
  for (let i = 0; i < k.length; i++) { const c = k.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 ^ c, 2246822519) }
  return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36) + k.length.toString(36)
}

/** Loads every kept picture into memory at start (blobs are file handles: cheap). Await before the first screen. */
export async function loadBaked() {
  const d = await idb()
  if (!d) return
  await new Promise((res) => {
    const st = d.transaction('p').objectStore('p'), keys = st.getAllKeys(), vals = st.getAll()
    vals.onsuccess = () => {
      if (keys.result.length > 2000) { tx('readwrite', (s) => s.clear()); return res() } // grew too big (many theme/size changes): start over
      keys.result.forEach((k, i) => { const url = URL.createObjectURL(vals.result[i]); done.set(k, url); cache.set(k, Promise.resolve(url)) })
      res()
    }
    vals.onerror = () => res()
  })
}

// a few pictures at a time, so baking never stalls a frame for long
let busy = 0
const waiting = []
const slot = () => busy < 2 ? (busy++, Promise.resolve()) : new Promise((r) => waiting.push(r))
const free = () => { const n = waiting.shift(); if (n) n(); else busy-- }

const memo = (key, make) => {
  const h = hash(key)
  if (!cache.has(h)) cache.set(h, slot().then(make).finally(free).then((blob) => {
    const url = URL.createObjectURL(blob)
    done.set(h, url)
    tx('readwrite', (st) => st.put(blob, h))
    return url
  }, (e) => { cache.delete(h); throw e }))
  return cache.get(h)
}
const ready = (key) => done.get(hash(key))

// ---------- drawings

const PAD = 0.08 // the wobble and grain reach a little past the drawing's box
/**
 * A drawing (the inside of an <svg class="d">, or a splash <use>) with the crayon filter, as a picture.
 * box: [x, y, w, h] of the drawing in its own units; px: its width on screen in CSS pixels.
 */
function drawing(inner, box, px, el, filter = 'rough') {
  const [x, y, w, h] = box
  const ids = [...inner.matchAll(/href="#([^"]+)"/g)].map((m) => m[1])
  const syms = ids.map((id) => symbolsFor(id)).join('')
  const allVars = varsFor(inner + syms, el)
  const size = Math.max(16, Math.ceil(px / 16) * 16) // sizes rounded so the same drawing at nearly the same size shares one picture
  const key = `${filter}|${inner}|${allVars}|${size}|${box}`
  return { key, url: () => memo(key, () => {
    const px0 = x - w * PAD, py0 = y - h * PAD, pw = w * (1 + 2 * PAD), ph = h * (1 + 2 * PAD)
    const W = Math.round(size * dpr() * (1 + 2 * PAD)), H = Math.round(W * ph / pw)
    const svg = `<svg xmlns="${NS}" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${px0} ${py0} ${pw} ${ph}" width="${W}" height="${H}">` +
      `<defs>${filterDefs()}${syms}</defs><g style="${allVars}" filter="url(#${filter})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none"/>${inner}</g></svg>`
    return rasterize(svg, W, H)
  }), pad: [x - w * PAD, y - h * PAD, w * (1 + 2 * PAD), h * (1 + 2 * PAD)] }
}

const seenD = new WeakSet()
const sizeWatch = new ResizeObserver((list) => { for (const e of list) if (e.contentRect.width > (e.target._bpx || 0) + 1) bakeD(e.target) })
/** Swaps an <svg class="d"> for its baked picture (keeps the original inside, for rebaking after a theme change). */
function bakeD(svg) {
  if (svg.closest('#splash')) return
  const inner = svg.dataset.src ?? svg.innerHTML
  if (!svg.dataset.src) svg.dataset.src = inner
  const vb = (svg.getAttribute('viewBox') || '0 0 64 64').split(/[\s,]+/).map(Number)
  // its size on screen. A hidden one (on a screen not shown yet) goes by its CSS width only when that is in pixels
  // ("46%" is not 46 pixels: that baked the recipe page's dish at a quarter size), else data-px. When it later shows
  // bigger than it was baked, the ResizeObserver below bakes it again, sharp.
  const cw = getComputedStyle(svg).width
  // layout units (unzoomed): engines differ on whether getBoundingClientRect includes zoom, so take it out
  const px = Math.max(svg.getBoundingClientRect().width / Z, cw.endsWith('px') ? parseFloat(cw) : 0, +svg.dataset.px || 0) || 72
  svg._bpx = Math.max(16, Math.ceil(px / 16) * 16)
  if (!seenD.has(svg)) { seenD.add(svg); sizeWatch.observe(svg) }
  const d = drawing(inner, vb, px, svg.firstElementChild || svg)
  const put = (url) => {
    if (svg.dataset.key === d.key && svg.classList.contains('baked')) return
    svg.dataset.key = d.key
    const [x, y, w, h] = d.pad
    svg.innerHTML = `<image href="${url}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>`
    svg.classList.add('baked')
    // on a screen not shown yet: decode the picture now, not in the middle of the slide that shows it
    if (!svg.getClientRects().length) { const im = new Image(); im.src = url; im.decode().catch(() => {}); warm.add(im) }
  }
  if (ready(d.key)) put(ready(d.key))
  else {
    // until the picture is ready, the live drawing shows (put back only if a picture was showing)
    if (svg.classList.contains('baked')) { svg.classList.remove('baked'); svg.innerHTML = inner }
    d.url().then((url) => { if (svg.dataset.src === inner) put(url) }).catch(() => {})
  }
}

// ---------- shaped buttons and the tab bar: a hand-drawn filled shape behind the text

function bakeShape(el) {
  // layout size (offsetWidth ignores zoom and transforms: the shape is drawn in the same units)
  const r = { width: el.offsetWidth, height: el.offsetHeight }
  if (!r.width || !r.height) return
  const cs = getComputedStyle(el)
  // the fill, resolved to a real colour
  const probe = document.createElement('i')
  probe.style.cssText = `position:absolute;visibility:hidden;color:${cs.getPropertyValue('--hb').trim() || 'transparent'}`
  el.appendChild(probe)
  const fill = getComputedStyle(probe).color
  probe.remove()
  // (class changes are watched to catch .red / .ghost, so only touch the class when it really changes)
  if (/rgba\(.*,\s*0\)$/.test(fill) || fill === 'transparent') { el.style.removeProperty('--hbImg'); if (el.classList.contains('baked')) el.classList.remove('baked'); return }
  const w = Math.round(r.width), h = Math.round(r.height)
  const rad = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, h / 2, w / 2)
  const key = `shape|${w}|${h}|${rad}|${fill}`
  const put = (url) => {
    const v = `url("${url}")`
    if (el.style.getPropertyValue('--hbImg') !== v) el.style.setProperty('--hbImg', v)
    if (!el.classList.contains('baked')) el.classList.add('baked')
  }
  if (ready(key)) return put(ready(key))
  memo(key, () => {
    // the filter region (see #roughUI) reaches 3% / 8% past the shape
    const mx = w * 0.04, my = h * 0.1, W = Math.round((w + 2 * mx) * dpr()), H = Math.round((h + 2 * my) * dpr())
    const svg = `<svg xmlns="${NS}" viewBox="${-mx} ${-my} ${w + 2 * mx} ${h + 2 * my}" width="${W}" height="${H}"><defs>${filterDefs()}</defs>` +
      `<rect width="${w}" height="${h}" rx="${rad}" fill="${fill}" filter="url(#roughUI)"/></svg>`
    return rasterize(svg, W, H)
  }).then(put).catch(() => {})
}

const SHAPED = '.cta, .tabs'
const ro = new ResizeObserver((list) => { for (const e of list) bakeShape(e.target) })
const watched = new WeakSet()
function watchShape(el) { if (!watched.has(el)) { watched.add(el); ro.observe(el) } else bakeShape(el) }

// ---------- everything

function scan(root) {
  if (root.nodeType !== 1) return
  if (root.matches('svg.d')) bakeD(root)
  else root.querySelectorAll('svg.d').forEach(bakeD)
  if (root.matches(SHAPED)) watchShape(root)
  root.querySelectorAll(SHAPED).forEach(watchShape)
}

/** Starts baking: everything on the page now and anything added later. Call after the sketch filters exist. */
export function startBaking() {
  scan(document.body)
  new MutationObserver((muts) => {
    for (const m of muts) {
      const t = m.target
      // the app redrew the inside of a drawing (the recipe page's cover): bake the new one
      if (t.matches?.('svg.d') && [...m.addedNodes].some((n) => n.nodeName !== 'image')) {
        delete t.dataset.src; t.classList.remove('baked'); bakeD(t); continue
      }
      for (const n of m.addedNodes) if (n.nodeType === 1 && n.nodeName !== 'image') scan(n)
    }
  }).observe(document.body, { childList: true, subtree: true })
  // .cta colours change with classes (.red, .ghost) and disabled state: rebake when those change
  new MutationObserver((muts) => {
    for (const m of muts) if (m.target.matches?.(SHAPED)) bakeShape(m.target)
  }).observe(document.body, { attributes: true, attributeFilter: ['class', 'disabled'], subtree: true })
}

/** After the theme changes: every picture again, in the new colours. */
export function rebakeAll() {
  document.querySelectorAll('svg.d.baked, svg.d[data-src]').forEach(bakeD)
  document.querySelectorAll(SHAPED).forEach(bakeShape)
}

/**
 * The splash moves its drawings every frame. Each <use> becomes a baked <image> (same place and size), so frames
 * only move pictures. Resolves when all are ready, or after `wait` ms (then the slow ones swap in when done).
 */
export function bakeSplash(root, wait = 900) {
  const uses = [...root.querySelectorAll('use')].filter((u) => !u.closest('#title'))
  const k = root.getScreenCTM()?.a || 1 // splash units -> CSS pixels
  const jobs = uses.map((u) => {
    const ux = +u.getAttribute('x') || 0, uy = +u.getAttribute('y') || 0, uw = +u.getAttribute('width'), uh = +u.getAttribute('height')
    const style = u.getAttribute('style') || ''
    const inner = `<use href="${u.getAttribute('href')}" x="${ux}" y="${uy}" width="${uw}" height="${uh}"${style ? ` style="${style}"` : ''}/>`
    // splash drawings scale up a little while they animate: bake them a bit bigger than they first appear
    const d = drawing(inner, [ux, uy, uw, uh], uw * k * 1.25, u)
    return d.url().then((url) => {
      const [x, y, w, h] = d.pad
      const img = document.createElementNS(NS, 'image')
      img.setAttribute('href', url); img.setAttribute('x', x); img.setAttribute('y', y)
      img.setAttribute('width', w); img.setAttribute('height', h); img.setAttribute('preserveAspectRatio', 'none')
      u.replaceWith(img)
    })
  })
  const all = Promise.allSettled(jobs).then(() => root.classList.add('baked'))
  return Promise.race([all, new Promise((r) => setTimeout(r, wait))])
}
