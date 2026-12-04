import '@fontsource/eb-garamond/400.css'
import '@fontsource/eb-garamond/500.css'
import '@fontsource/eb-garamond/600.css'
import '@fontsource/shantell-sans/600.css'
import '@fontsource/shantell-sans/700.css'
import './style.css'
import { Z } from './fit.js'
import spriteHtml from './sprite.html?raw'
import { Capacitor } from '@capacitor/core'
import { api, uploadVideo } from './api.js'
import * as data from './data.js'
import { db } from './db.js'
import { EXTRA_SYMBOLS, coverFor, coverSymbol, ingredientIcon } from './icons.js'
import { addSketches, ensureSymbol, sk } from './sketch.js'
import { startBaking, rebakeAll, loadBaked } from './bake.js'
import { clearToken, getToken, lastEmail, rememberEmail, setToken } from './session.js'
import { runSplash } from './splash.js'
import { haptic } from './haptics.js'
import { onSynced, syncNow, syncSoon } from './sync.js'

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)]
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

// ---------- look: colour per recipe, font per recipe, system light/dark
const SWATCH_HUE = { Chilli: 28, Saffron: 70, Turmeric: 88, Basil: 140, Mint: 165, Sage: 125, Lagoon: 210, Blueberry: 250, Plum: 320, Beet: 350, Peach: 50, Clay: 40, Olive: 108, Teal: 190, Fig: 300, Rose: 10, Cocoa: 55, Pistachio: 118, Ink: 265, Mango: 78, Cherry: 15, Lilac: 285, Pine: 155, Sand: 85 }
// every recipe title, on every page, is in the one hand: Shantell Sans (the reader's font_mood is no longer used)
const fontFor = () => "'Shantell Sans',system-ui,sans-serif"
function hueFor(entry) {
  if (SWATCH_HUE[entry.swatch] != null) return SWATCH_HUE[entry.swatch]
  let h = 0; for (const c of entry.recipe.title || '') h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h % 360
}
function applyColour(el, entry) {
  el.classList.add('rc'); el.style.setProperty('--h', hueFor(entry))
  if (entry.custom_color) { el.classList.add('custom'); el.style.setProperty('--cus', entry.custom_color) } else el.classList.remove('custom')
}
// Appearance: System (follows the phone), Light or Dark. Kept on this phone only.
const THEME_KEY = 'yy-theme'
const themeChoice = () => { const t = localStorage.getItem(THEME_KEY); return t === 'light' || t === 'dark' ? t : 'system' }
// one button on Home, as in $?: each tap goes System -> Light -> Dark; the icon shows the current one
const THEMES = ['system', 'light', 'dark'], THEME_LABEL = { system: 'System', light: 'Light', dark: 'Dark' }
const THEME_ICON = {
  system: '<circle class="ln" cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 0 0 17z" fill="currentColor"/>',
  light: '<path class="ln" d="M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8"/>',
  dark: '<path class="ln" d="M20.5 13.5A8.5 8.5 0 1 1 10.5 3.5a6.6 6.6 0 0 0 10 10z"/>',
}
function drawThemeRow() {
  const t = themeChoice(), b = $('#themeBtn')
  b.querySelector('svg').innerHTML = THEME_ICON[t]
  b.setAttribute('aria-label', 'Appearance: ' + THEME_LABEL[t])
}
$('#themeBtn').onclick = () => {
  const next = THEMES[(THEMES.indexOf(themeChoice()) + 1) % 3]
  haptic(); localStorage.setItem(THEME_KEY, next)
  applyTheme(); toast(THEME_LABEL[next] + (next === 'system' ? ': follows the phone' : ' mode'))
}
function applyTheme() {
  const t = themeChoice(), dark = t === 'system' ? matchMedia('(prefers-color-scheme:dark)').matches : t === 'dark'
  drawThemeRow()
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  rebakeAll()
  $('meta[name=theme-color]').content = dark ? '#000' : getComputedStyle(document.documentElement).getPropertyValue('--paper').trim() || '#f2efe9'
}

/** Inputs can't draw their own crayon outline: wrap each in a .handbox that does (see style.css HAND-DRAWN). */
function handInputs(root = document) {
  root.querySelectorAll('.field-in, .addRow input, textarea.note, .field input').forEach((el) => {
    if (el.parentElement.classList.contains('handbox')) return
    const box = document.createElement('span')
    box.className = 'handbox' + (el.tagName === 'TEXTAREA' ? ' tall' : '')
    el.replaceWith(box); box.appendChild(el)
  })
}
handInputs()

// ---------- navigation
let stack = ['home']
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches
const TABS = ['home', 'saved', 'shop', 'family']
/** how: 'fwd' (deeper: slides in from the right), 'back' (slides back out), 'tab' (crossfade), 'none' */
function show(id, push = true, how = push ? 'fwd' : 'tab') {
  const prev = $('.screen.on'), next = $(`#${id}`)
  if (prev !== next) {
    $$('.screen.leaving').forEach((x) => x.classList.toggle('leaving', false))
    if (prev && how !== 'none' && !REDUCED) {
      prev.dataset.anim = how
      prev.classList.toggle('on', false); prev.classList.toggle('leaving', true)
      setTimeout(() => prev.classList.toggle('leaving', false), 420)
    } else if (prev) prev.classList.toggle('on', false)
    next.dataset.anim = REDUCED ? 'none' : how
    next.classList.add('on', 'entering')
    clearTimeout(next.enterT); next.enterT = setTimeout(() => next.classList.toggle('entering', false), 900)
  }
  if (push && stack[stack.length - 1] !== id) stack.push(id)
  $('#tabbar').style.display = 'none' // no tab icons: the four pages change by swiping sideways
  $$('.tab').forEach((t) => t.classList.toggle('on', t.dataset.go === id))
  if (id === 'home') renderHome(); if (id === 'saved') renderSaved(); if (id === 'shop') renderShop(); if (id === 'family') renderFamily()
}
function back() {
  stack.pop()
  let p = stack[stack.length - 1] || 'home'
  while (['loading', 'error'].includes(p)) { stack.pop(); p = stack[stack.length - 1] || 'home' }
  show(p, false, 'back')
}
$$('[data-back]').forEach((b) => (b.onclick = back))
$$('.tab').forEach((t) => (t.onclick = () => { if ($('.screen.on')?.id === t.dataset.go) return; haptic(); stack = [t.dataset.go]; show(t.dataset.go, false, 'tab') }))
// iPhone: tap (or hold) the very top of the screen, the status bar / Dynamic Island strip, and the page scrolls back to
// the top, as in every iPhone app. iOS can't do it itself here: the status bar is hidden and pages scroll in their own box.
const topStrip = (() => { const p = document.createElement('div'); p.style.cssText = 'position:fixed;top:0;height:var(--sat);visibility:hidden;pointer-events:none'; document.body.appendChild(p); return () => Math.max(p.offsetHeight, 24) })()
function toTop() {
  const sc = $('.screen.on .scroll'); if (!sc || sc.scrollTop < 2) return
  haptic(); sc.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' })
}
let topTouch = null
document.addEventListener('touchstart', (e) => { const t = e.touches[0]; topTouch = e.touches.length === 1 && t.clientY <= topStrip() ? { x: t.clientX, y: t.clientY } : null }, { passive: true })
document.addEventListener('touchend', (e) => {
  const t = e.changedTouches[0]
  if (topTouch && Math.hypot(t.clientX - topTouch.x, t.clientY - topTouch.y) < 12) {
    e.preventDefault() // only scroll up: never also open the recipe card that has scrolled under the strip
    toTop()
  }
  topTouch = null
}, { passive: false })
window.addEventListener('statusTap', toTop) // in case iOS ever reports the tap itself
// swipe left or right on a main page: the next or previous of Home, Recipes, Grocery list, Family. The page follows
// the finger; a short or slow drag springs back. Not inside a text box, the filter chips, or with a sheet open.
let sw = null
document.addEventListener('touchstart', (e) => {
  const cur = $('.screen.on')?.id
  sw = null
  if (!TABS.includes(cur) || e.touches.length > 1 || $('.sheet.on')) return
  if (e.target.closest('input, textarea, select, .chips, .ring, .handbox')) return
  const t = e.touches[0]; sw = { x: t.clientX, y: t.clientY, t: performance.now(), axis: null, el: $('.screen.on'), i: TABS.indexOf(cur), dx: 0 }
}, { passive: true })
document.addEventListener('touchmove', (e) => {
  if (!sw) return
  const t = e.touches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y
  if (!sw.axis) { if (Math.hypot(dx, dy) < 10) return; sw.axis = Math.abs(dx) > Math.abs(dy) * 1.3 ? 'x' : 'y' }
  if (sw.axis !== 'x') return
  e.preventDefault() // a sideways swipe doesn't scroll the page too
  const edge = (dx > 0 && sw.i === 0) || (dx < 0 && sw.i === TABS.length - 1) // nothing further that way: just give a little
  sw.dx = dx
  sw.el.style.transition = 'none'; sw.el.style.transform = `translateX(${(edge ? dx * 0.15 : dx * 1.05).toFixed(1)}px)`
}, { passive: false })
const swEnd = () => {
  if (!sw || sw.axis !== 'x') { sw = null; return }
  const { dx, el, i, t } = sw; sw = null
  const fast = Math.abs(dx) / Math.max(performance.now() - t, 1) > 0.3
  const to = i + (dx < 0 ? 1 : -1)
  if ((Math.abs(dx) > 50 || (fast && Math.abs(dx) > 24)) && to >= 0 && to < TABS.length) {
    el.style.transition = ''; el.style.transform = ''
    haptic(); stack = [TABS[to]]; show(TABS[to], false, dx < 0 ? 'pgNext' : 'pgPrev')
  } else {
    el.style.transition = 'transform .25s var(--ease)'; el.style.transform = ''
    setTimeout(() => { el.style.transition = '' }, 260)
  }
}
document.addEventListener('touchend', swEnd); document.addEventListener('touchcancel', swEnd)
function closeSheet(sh) {
  if (!sh.classList.contains('on')) return
  sh.classList.add('closing')
  setTimeout(() => sh.classList.toggle('on', false) || sh.classList.toggle('closing', false), REDUCED ? 0 : 260)
}
$$('[data-close]').forEach((b) => (b.onclick = () => $$('.sheet').forEach(closeSheet)))
$$('.sheet').forEach((sh) => (sh.onclick = (e) => { if (e.target === sh) closeSheet(sh) }))
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2000) }

// ---------- quantities
const FR = { 0.25: '¼', 0.5: '½', 0.75: '¾' }
function fmtQ(q, u) {
  if (u === 'g' || u === 'ml') { if (q >= 1000) return `${Math.round(q / 100) / 10} ${u === 'g' ? 'kg' : 'L'}`; return `${q < 100 ? Math.max(1, Math.round(q / 5) * 5) : Math.round(q / 10) * 10} ${u}` }
  if (u === 'pcs') { const r = Math.max(1, Math.round(q)); return `${r} ${r === 1 ? 'pc' : 'pcs'}` }
  const r = Math.max(0.25, Math.round(q * 4) / 4), w = Math.floor(r), f = r - w
  return `${(w || '') + (f ? FR[f] : '') || '¼'} ${u}`
}
const stomWord = (n) => `${n % 1 ? n.toFixed(1) : n} ${n === 1 ? 'stomach' : 'stomachs'}`
/** The finished-dish drawing for a recipe (assembled ones are made the first time they are needed). */
function cover(r) { const id = coverFor(r); if (id.startsWith('c-')) ensureSymbol(id, coverSymbol(id)); return sk(id) }
const fmtTime = (m) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`)
const vd = (v) => `<span class="vd ${v ? 'v' : 'n'}"></span>`

// ---------- sign in
async function signedIn() { return Boolean(await getToken()) }
function signinStep(code) { $('#stepEmail').hidden = code; $('#stepCode').hidden = !code; $('#signinMsg').textContent = '' }
$('#email').value = lastEmail()
$('#sendCode').onclick = async () => {
  const email = $('#email').value.trim()
  if (!email) return $('#email').focus()
  $('#sendCode').disabled = true
  try {
    await api('/v1/auth/request', { method: 'POST', body: { email }, auth: false })
    rememberEmail(email); signinStep(true)
    $('#signinSub').textContent = `Code sent to ${email}. It works for 10 minutes.`
    $('#code').value = ''; $('#code').focus()
  } catch (e) { $('#signinMsg').textContent = e.message } finally { $('#sendCode').disabled = false }
}
$('#otherEmail').onclick = () => { signinStep(false); $('#signinSub').textContent = 'I\'ll email you a 6-digit code. No password.' }
$('#code').oninput = () => { if ($('#code').value.replace(/\D/g, '').length === 6) $('#verify').click() }
$('#verify').onclick = async () => {
  $('#verify').disabled = true
  try {
    const r = await api('/v1/auth/verify', { method: 'POST', body: { email: $('#email').value.trim(), code: $('#code').value.replace(/\D/g, ''), device: Capacitor.getPlatform() }, auth: false })
    await setToken(r.token)
    await startSignedIn()
  } catch (e) { $('#signinMsg').textContent = e.message } finally { $('#verify').disabled = false }
}
async function signOut(local = true) {
  try { if (local) await api('/v1/auth/logout', { method: 'POST' }) } catch {}
  await clearToken(); await db.clear(); localStorage.removeItem('yy-pending-read')
  stack = ['signin']; signinStep(false); show('signin', false)
}

// ---------- recipe cards
let filter = 'All'
function cardHTML(item) {
  const e = item.data, r = e.recipe
  // a few of its ingredients, drawn small under the title (only ones we have a real drawing for)
  const bits = [...new Set(r.ingredients.map((g) => ingredientIcon(g.name)).filter((x) => x !== 'i-bowl'))].slice(0, 3)
  return `<button class="rcard rc" data-scope="${esc(item.scope)}" data-id="${esc(item.id)}">
    <div class="ttl" style="font-family:${fontFor(r)}">${esc(r.title)}</div>
    <div class="meta">${vd(r.veg)}<span>${fmtTime(r.time_minutes)}</span>${item.scope.startsWith('h:') ? '<span>· family</span>' : ''}</div>
    <div class="bits">${bits.map((b) => `<svg class="d" viewBox="0 0 64 64">${sk(b)}</svg>`).join('')}</div>
    <svg class="cover d" viewBox="0 0 200 200">${cover(r)}</svg></button>`
}
function bindCards(root, items) {
  root.querySelectorAll('.rcard').forEach((c) => {
    const item = items.find((i) => i.id === c.dataset.id && i.scope === c.dataset.scope)
    applyColour(c, item.data)
    c.onclick = () => openSaved(item)
  })
}
/** Sets markup only when it changed: going back to a list doesn't rebuild (and re-lay-out) every card. */
const setHTML = (el, html) => { if (el._html !== html) { el.innerHTML = html; el._html = html } }
async function renderHome() {
  const items = await data.recipes()
  // Home shows only the last 3 saved; every recipe lives in the Recipes tab
  setHTML($('#homeGrid'), items.length ? items.slice(0, 3).map(cardHTML).join('') : '<div class="empty-home">Your saved recipes show up here.</div>')
  bindCards($('#homeGrid'), items)
  if (data.me?.quota) $('#quotaTxt').textContent = `${data.me.quota.remaining} left today`
  updBadge()
}
async function renderSaved() {
  const all = await data.recipes()
  const cats = ['All', 'Veg', 'Non-veg', ...new Set(all.map((i) => i.data.recipe.category))]
  if (!cats.includes(filter)) filter = 'All'
  setHTML($('#chipRow'), cats.map((c) => `<button class="chip ${c === filter ? 'on' : ''}" data-f="${esc(c)}">${c === 'Veg' ? vd(true) + ' ' : c === 'Non-veg' ? vd(false) + ' ' : ''}${esc(c)}</button>`).join(''))
  $('#chipRow').querySelectorAll('.chip').forEach((c) => (c.onclick = () => { filter = c.dataset.f; renderSaved() }))
  const q = $('#search').value.trim().toLowerCase()
  const list = all.filter((i) => {
    const r = i.data.recipe
    if (filter === 'Veg' && !r.veg) return false
    if (filter === 'Non-veg' && r.veg) return false
    if (!['All', 'Veg', 'Non-veg'].includes(filter) && r.category !== filter) return false
    if (!q) return true
    return [r.title, r.cuisine, ...(r.tags || []), ...r.ingredients.map((g) => g.name)].join(' ').toLowerCase().includes(q)
  })
  $('#count2').textContent = `${all.length} saved`
  setHTML($('#savedGrid'), list.length ? list.map(cardHTML).join('') : '<div class="empty-home">Nothing matches.</div>')
  bindCards($('#savedGrid'), list)
}
$('#search').oninput = () => renderSaved()

// ---------- a link shared to the app: yumyum://share?u=<what was shared> (a link, or text with a link in it)
let lastShared = '', booted = false, heldShare = null
function openShared(url) {
  if (!booted) { heldShare = url; return } // the app is still starting: boot() hands it over when it's ready
  let u = ''
  try { const x = new URL(url); if (x.protocol !== 'yumyum:') return; u = x.searchParams.get('u') || '' } catch { return }
  const link = u.match(/https?:\/\/[^\s"'<>]+/i)?.[0]
  if (!link || link === lastShared) return // the same share arrives twice when the app starts from it
  lastShared = link
  getToken().then((t) => {
    if (!t) return toast('Sign in first, then share the link again')
    if (reading) return toast('Already reading a recipe')
    $('#url').value = link
    stack = ['home']; pending = { kind: 'link', url: link }; readRecipe()
  })
}

// ---------- reading a link or a note
let pending = null // { kind:'link'|'note', url?, text?, makes? }
const usedSwatches = async () => (await data.recipes()).map((i) => i.data.swatch).filter(Boolean)
function loadingSteps(kind) {
  const ig = kind === 'link' && /instagram\.com|instagr\.am/i.test(pending?.url || '')
  const steps = kind === 'video' ? ['Sending the video', 'Watching and listening', 'Writing every step in English', 'Working out nutrition'] : kind === 'note' ? ['Reading your note', 'Tidying the quantities', 'Working out nutrition'] : ig ? ['Opening the reel', 'Reading its caption', 'Writing every step in English', 'Working out nutrition'] : ['Opening the link', 'Watching and listening', 'Writing every step in English', 'Working out nutrition']
  $('#stepsBox').innerHTML = steps.map((s) => `<div class="stp"><i></i><span>${s}</span></div>`).join('')
  const els = $$('.stp'); let i = 0
  clearInterval(loadingSteps.t)
  els[0].classList.add('on')
  // a video moves on from step 1 when its upload finishes (see readRecipe), not on a timer
  if (kind === 'video') return
  loadingSteps.t = setInterval(() => { if (i < els.length - 1) { els[i].classList.add('done'); i++; els[i].classList.add('on') } }, kind === 'note' ? 5000 : 12000)
}
// the cooker's whistle follows the steps: 1 gentle, up to 4 (the last step) hissing hard, however many steps there are
new MutationObserver(() => {
  const els = $$('#stepsBox .stp'), on = els.filter((x) => x.classList.contains('on')).length
  $('#cooker').dataset.lvl = els.length > 1 ? String(Math.max(1, Math.round(1 + (on - 1) * 3 / (els.length - 1)))) : '1'
}).observe($('#stepsBox'), { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] })
const ERR_TITLE = { already_saved: 'Already saved', language_not_supported: 'Language not detected', needs_caption: 'Instagram needs the caption', reel_no_recipe: 'No recipe in this reel', instagram_private: 'Can’t open that reel', instagram_unreachable: 'Instagram didn’t answer', daily_limit: 'That’s today’s recipes', busy_today: 'Busy today', busy: 'Busy right now', youtube_clip: 'Clips can’t be read', offline: 'No connection', not_a_recipe: 'No recipe found', note_not_english: 'English only, for now' }
function showError(e) {
  clearInterval(loadingSteps.t)
  $('#errTitle').textContent = ERR_TITLE[e.code] || 'Something went wrong'
  let msg = e.message
  if (e.code === 'language_not_supported') msg = `I heard ${e.extra.detected || 'a language'} I don’t know yet. For now: ${(e.extra.supported || []).join(', ')}.`
  $('#errMsg').textContent = msg
  const paste = ['needs_caption', 'reel_no_recipe'].includes(e.code) // the fallback only: normally the caption is read for you
  $('#captionBox').hidden = !paste
  $('#caption').placeholder = e.code === 'reel_no_recipe' ? 'Paste the recipe here, if you have it' : 'Paste the reel’s caption here'
  const vid = ['needs_caption', 'reel_no_recipe', 'instagram_private'].includes(e.code)
  $('#errVideo').hidden = !vid; $('#errVideoHint').hidden = !vid
  $('#errBack').textContent = paste ? 'Cancel' : 'Go back'
  $('#errBack').classList.toggle('ghost', paste)
  show('error')
}
// ---------- the phone locking mid-read
// iOS freezes the app when the phone locks and its connection drops, but the server keeps reading. So a read that
// fails while the app was away is not "no internet": once the app is back, it collects that read's result by its
// request id (the server never reads or charges twice), or sends it again if the server never got it.
let away = false
document.addEventListener('visibilitychange', () => { if (document.hidden) away = true })
const visible = () => document.hidden ? new Promise((r) => { const f = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', f); r() } }; document.addEventListener('visibilitychange', f) }) : Promise.resolve()
const rid = () => (crypto.randomUUID ? crypto.randomUUID() : 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12))
// a video with several dishes reads each one in turn: that can take several minutes
const READ_MS = 900000
async function sendRead(extra, used) {
  return pending.kind === 'video' ? sendVideo(pending.file, used)
    : pending.kind === 'note'
    ? api('/v1/recipe/note', { method: 'POST', body: { text: pending.text, makes: pending.makes, used, rid: pending.rid }, timeoutMs: READ_MS })
    : api('/v1/recipe/link', { method: 'POST', body: { url: pending.url, used, rid: pending.rid, ...extra }, timeoutMs: READ_MS })
}
async function readSurvivingLock(extra, used, resuming = false) {
  away = document.hidden
  if (!resuming) {
    try { return await sendRead(extra, used) } catch (e) {
      if (e.code !== 'offline' || !(away || document.hidden)) throw e
    }
  }
  for (let tries = 0; ; tries++) {
    await visible()
    await new Promise((r) => setTimeout(r, 600)) // the network comes back a moment after unlocking
    away = false
    try { return await api(`/v1/recipe/job/${pending.rid}`, { timeoutMs: READ_MS }) } catch (e) {
      if (e.code === 'offline' && (away || document.hidden) && tries < 5) continue // locked again: wait again
      if (e.code === 'offline' && tries < 2) continue
      if (e.code !== 'no_job' && e.code !== 'offline') throw e // a real answer (no recipe, daily limit...)
    }
    // the server never got it (locked before it was sent): send it again, same id
    try { return await sendRead(extra, used) } catch (e) {
      if (e.code !== 'offline' || tries >= 5 || !(away || document.hidden)) throw e
    }
  }
}
// A read in progress is remembered on the phone (not videos: the file can't be kept), so if iOS closes the app while
// the phone is locked, the next start goes straight back to it. Forgotten when it ends, either way, or after 30 min.
const PENDING_KEY = 'yy-pending-read'
const rememberRead = (extra) => { if (pending.kind !== 'video') localStorage.setItem(PENDING_KEY, JSON.stringify({ kind: pending.kind, url: pending.url, text: pending.text, makes: pending.makes, rid: pending.rid, extra, at: Date.now() })) }
const forgetRead = () => localStorage.removeItem(PENDING_KEY)
async function resumeRead() {
  let p = null
  try { p = JSON.parse(localStorage.getItem(PENDING_KEY) || 'null') } catch {}
  if (!p || Date.now() - p.at > 30 * 60000 || !['note', 'link'].includes(p.kind)) return forgetRead()
  const { extra = {}, ...rest } = p
  if (reading) return // that read is already running (a share can start it before this check runs)
  pending = rest
  readRecipe(extra, true)
}
// Only one read at a time. Two loops would share the one global `pending`, both collect the same result and both save
// it: a share that cold-starts the app used to do exactly that (the share read, then the "carry on" resume of it).
let reading = false
async function readRecipe(extra = {}, resuming = false) {
  if (reading) return toast('Already reading a recipe')
  reading = true
  try { await readRecipeOnce(extra, resuming) } finally { reading = false }
}
/** One key per recipe source, however the link was copied: a YouTube video by its id (watch, youtu.be, shorts, live),
 * an Instagram post by its code, a web page without tracking bits, #fragment or trailing slash. */
function linkKey(url) {
  let u; try { u = new URL(String(url).trim()) } catch { return String(url || '').trim().toLowerCase() }
  const host = u.hostname.toLowerCase().replace(/^(www|m|music)\./, '')
  if (host === 'youtu.be') return 'yt:' + u.pathname.split('/')[1]
  if (host.endsWith('youtube.com')) return 'yt:' + (u.searchParams.get('v') || u.pathname.match(/\/(?:shorts|live|embed)\/([^/?#]+)/)?.[1] || u.pathname)
  if (host.endsWith('instagram.com')) { const c = u.pathname.match(/\/(?:reels?|p|tv)\/([^/?#]+)/)?.[1]; if (c) return 'ig:' + c }
  for (const k of [...u.searchParams.keys()]) if (/^(utm_|fbclid$|gclid$|igsh|si$|ref$|feature$)/i.test(k)) u.searchParams.delete(k)
  return host + u.pathname.replace(/\/+$/, '') + (u.searchParams.toString() ? '?' + u.searchParams : '')
}
const alreadySaved = async (url) => { const k = linkKey(url); return (await data.recipes()).some((i) => i.data.source_url && linkKey(i.data.source_url) === k) }
async function readRecipeOnce(extra, resuming) {
  // a link already in the recipes is refused outright: no second copy, no read spent
  if (pending.kind === 'link' && !extra.caption && await alreadySaved(pending.url)) {
    forgetRead(); $('#url').value = ''; haptic('medium')
    return showError({ code: 'already_saved', message: 'Recipe is already saved, so I don’t want to save a duplicate.' })
  }
  loadingSteps(pending.kind); show('loading')
  if (!resuming) pending.rid = rid() // a new id for every read asked for (a retry after an error is a new read)
  rememberRead(extra)
  try {
    const used = await usedSwatches()
    const r = await readSurvivingLock(extra, used, resuming)
    forgetRead()
    clearInterval(loadingSteps.t)
    if (data.me?.quota) data.me.quota.remaining = r.remaining
    const toEntry = (x) => ({ recipe: x, swatch: x.swatch, source: r.source, source_url: pending.kind === 'link' ? pending.url : null, stomachs: x.base_servings, overrides: {} })
    const list = Array.isArray(r.recipes) && r.recipes.length ? r.recipes : [r.recipe]
    // done with what it was read from: the next note or link starts empty
    if (pending.kind === 'note') { $('#noteText').value = ''; $('#noteServ').value = 4; growNote() }
    if (pending.kind === 'link') $('#url').value = ''
    if (list.length === 1) return openStomach({ entry: toEntry(list[0]), item: null, fresh: true })
    // a video that teaches several dishes: each one is its own recipe, all saved now (last first, so the list shows
    // them in the video's order), and the first one opens
    let first = null
    for (let i = list.length - 1; i >= 0; i--) first = await data.saveRecipe(toEntry(list[i]))
    haptic('success'); renderHome()
    openStomach({ entry: structuredClone(first.data), item: first, fresh: true })
    toast(`${list.length} dishes in this one: all saved`)
  } catch (e) { forgetRead(); showError(e) }
}
$('#pasteBtn').onclick = async () => {
  try {
    const text = Capacitor.isNativePlatform() ? (await (await import('@capacitor/clipboard')).Clipboard.read()).value || '' : await navigator.clipboard.readText()
    // a copied screenshot comes through as data:image/...; only a web link belongs here
    const link = String(text).match(/https?:\/\/[^\s"'<>]+/i)?.[0]
    if (!link) return toast('Copy a link first')
    $('#url').value = link
  } catch { $('#url').focus() }
}
$('#goLink').onclick = () => {
  const url = $('#url').value.trim()
  if (!url) return $('#url').focus()
  pending = { kind: 'link', url }; readRecipe()
}
$('#url').onkeydown = (e) => { if (e.key === 'Enter') $('#goLink').click() }
$('#captionGo').onclick = () => { const c = $('#caption').value.trim(); if (c.length < 20) return $('#caption').focus(); stack.pop(); readRecipe({ caption: c }) }
$('#goNote').onclick = () => show('note')
/** The note grows with its text, so the whole page scrolls (no small box scrolling inside itself). */
function growNote() {
  const t = $('#noteText'), sc = t.closest('.scroll'), keep = sc.scrollTop
  t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; sc.scrollTop = keep
  // keep the line being typed in view above the keyboard
  if (document.activeElement === t && t.selectionEnd === t.value.length) { const r = t.getBoundingClientRect(), v = sc.getBoundingClientRect(); if (r.bottom > v.bottom - 90) sc.scrollTop += r.bottom - v.bottom + 90 }
}
$('#noteText').addEventListener('input', growNote)
// ---------- a chosen video: a reel saved from Instagram, or a screen recording of one
async function sendVideo(file, used) {
  const first = $('.stp span')
  const r = await uploadVideo(file, { used, rid: pending.rid, onProgress: (p) => { first.textContent = p < 1 ? `Sending the video · ${Math.round(p * 100)}%` : 'Sending the video' ; if (p >= 1) nextStep() } })
  return r
}
function nextStep() {
  const els = $$('.stp'), i = els.findIndex((x) => x.classList.contains('on') && !x.classList.contains('done'))
  if (i < 0 || i >= els.length - 1) return
  els[i].classList.add('done'); els[i + 1].classList.add('on')
  // after the upload, the reading steps move on with time like a link does
  clearInterval(loadingSteps.t)
  loadingSteps.t = setInterval(() => { const e = $$('.stp'), j = e.findIndex((x) => x.classList.contains('on') && !x.classList.contains('done')); if (j >= 0 && j < e.length - 1) { e[j].classList.add('done'); e[j + 1].classList.add('on') } }, 15000)
}
const pickVideo = () => { $('#videoIn').value = ''; $('#videoIn').click() }
$('#goVideo').onclick = pickVideo
$('#errVideo').onclick = () => { stack.pop(); pickVideo() }
$('#videoIn').onchange = () => {
  const file = $('#videoIn').files?.[0]
  if (!file) return
  if (file.size > 250 * 1024 * 1024) return toast('That video is too big (250 MB at most)')
  pending = { kind: 'video', file }; readRecipe()
}
$('#noteGo').onclick = () => {
  const text = $('#noteText').value.trim()
  if (text.length < 20) return toast('Write a bit more first')
  pending = { kind: 'note', text, makes: parseFloat($('#noteServ').value) || undefined }; readRecipe()
}

// ---------- how many stomachs
let cur = null // { entry, item } : item is the saved db item, or null for a fresh recipe
function openStomach(c) { cur = c; $('#stomTitle').textContent = c.entry.recipe.title; drawStomach(); show('stom') }
function drawStomach(bump = false) {
  const n = cur.entry.stomachs, r = cur.entry.recipe, fill = Math.max(0.06, Math.min(1, n / 8))
  $('#bigNum').textContent = n % 1 ? n.toFixed(1) : n
  if (bump) { const el = $('#bigNum'); el.classList.toggle('pop', false); void el.offsetWidth; el.classList.add('pop') }
  $('#bigWord').textContent = n === 1 ? 'stomach' : 'stomachs'
  const P = 'M44 10C44 22 54 24 60 30C80 30 100 40 102 70C104 108 80 128 54 124C28 120 16 100 24 78C30 62 46 60 46 46C46 36 38 30 44 10Z'
  // drawn once; after that only the fill moves, so it rises and falls smoothly
  if (!$('#stomSvg .stomFill')) $('#stomSvg').innerHTML = `<defs><clipPath id="sc"><path d="${P}"/></clipPath></defs>
    <rect class="stomFill" clip-path="url(#sc)" x="0" y="20" width="120" height="108" fill="color-mix(in oklab,var(--danger) 30%,var(--paper))"/>
    <path d="${P}" fill="none" stroke="var(--ink)" stroke-width="1.8" stroke-linejoin="round"/>
    <circle cx="64" cy="72" r="2.6" fill="var(--ink)"/><circle cx="84" cy="74" r="2.6" fill="var(--ink)"/><path d="M66 90Q76 98 86 90" fill="none" stroke="var(--ink)" stroke-width="1.8" stroke-linecap="round"/>`
  $('#stomSvg .stomFill').style.transform = `scaleY(${fill})`
  $('#qchips').innerHTML = [1, 2, 2.5, 3, 4, 6].map((v) => `<button class="chip ${v === n ? 'on' : ''}" data-v="${v}">${v}</button>`).join('')
  $$('#qchips .chip').forEach((c) => (c.onclick = () => { haptic(); cur.entry.stomachs = +c.dataset.v; drawStomach(true) }))
  $('#stomHint').textContent = r.servings_estimated ? `The video didn’t say; it looks like it feeds about ${r.base_servings}. Halves count.` : `The original feeds ${r.base_servings}. Halves count: one light eater? Try 2.5.`
}
$('#minus').onclick = () => { haptic(); cur.entry.stomachs = Math.max(0.5, cur.entry.stomachs - 0.5); drawStomach(true) }
$('#plus').onclick = () => { haptic(); cur.entry.stomachs = Math.min(50, cur.entry.stomachs + 0.5); drawStomach(true) }
$('#stomGo').onclick = async () => { if (cur.item) cur.item = await data.updateRecipe(cur.item, { stomachs: cur.entry.stomachs }); openRecipe() }

// ---------- the recipe
function openSaved(item) { cur = { entry: structuredClone(item.data), item }; openRecipe() }
function amountOf(g) {
  const o = cur.entry.overrides?.[g.key]
  if (o) return o
  const q = g.qty * cur.entry.stomachs / cur.entry.recipe.base_servings
  return fmtQ(q, g.unit)
}
/** The plain name of an ingredient for a sentence: "Turmeric powder (pasupu)" -> "turmeric powder". */
const plainName = (n) => String(n).split('(')[0].split(',')[0].trim().toLowerCase()
/**
 * A step's {key} tokens become the amount for the chosen stomachs. The model is told to write the ingredient's name
 * right after each token ("{eggs} eggs"), but sometimes doesn't ("Crack {eggs} into a bowl"). If the name isn't
 * there, add it, so a step can never read "Crack 2 into a bowl".
 */
function stepText(text) {
  const r = cur.entry.recipe
  return esc(text).replace(/\{([a-z][a-z0-9_]*)(?::(\d+)\/(\d+))?\}/g, (m, k, n, d, at, whole) => {
    const g = r.ingredients.find((x) => x.key === k)
    if (!g) return ''
    // {oil:1/3}: this step uses a third of the listed oil
    const share = d ? +n / +d : 1
    const o = cur.entry.overrides?.[k]
    const q = g.qty * cur.entry.stomachs / r.base_servings * share
    const amount = o ? (share === 1 ? o : o.replace(/\d+(?:[.,]\d+)?/, (x) => String(+(parseFloat(x.replace(',', '.')) * share).toFixed(2))))
      : g.unit === 'pcs' ? Math.max(1, Math.round(q)) : fmtQ(q, g.unit)
    const name = plainName(g.name)
    const after = whole.slice(at + m.length, at + m.length + 48).toLowerCase()
    // the name (or its main word, ignoring plurals) already follows the amount: leave it
    const words = name.split(/\s+/).filter((w) => w.length > 2)
    const named = words.some((w) => after.includes(w.replace(/(es|s)$/, '')))
    return `<strong>${esc(String(amount))}${named ? '' : ' ' + esc(name)}</strong>`
  })
}
// A recipe just read and saved: going back would land on the "how many stomachs" screen, which is done with.
// So its top button becomes Home, and back (Android's button too) goes straight home.
const BACK_SVG = $('#rBack').innerHTML
const HOME_SVG = '<svg viewBox="0 0 30 20"><path class="ln" d="M4.5 10.2C8 7.4 11.6 4.6 15 2.2C18.6 4.7 22.1 7.5 25.6 10.3M7.8 8.2C7.6 11.2 7.7 14.4 8 17.6C12.6 17.9 17.4 17.9 22.1 17.6C22.3 14.5 22.3 11.3 22.1 8.1M13 17.5C12.9 15.6 13 13.8 13.2 12.1C14.5 12 15.8 12 17 12.2C17.1 14 17.1 15.8 17 17.5"/></svg>'
function recipeNav() {
  const home = Boolean(cur.fresh && cur.item)
  if (home) stack = ['home', 'recipe']
  $('#rBack').innerHTML = home ? HOME_SVG : BACK_SVG
  $('#rBack').setAttribute('aria-label', home ? 'Home' : 'Back')
}
async function openRecipe(how) {
  const e = cur.entry, r = e.recipe
  recipeNav()
  applyColour($('#recipe'), e)
  $('#rTitle').textContent = r.title; $('#rTitle').style.fontFamily = fontFor(r)
  // long names must fit above the colour button: shrink the type instead of spilling over
  const len = r.title.length
  $('#rTitle').style.fontSize = len > 44 ? '24px' : len > 30 ? '28px' : len > 18 ? '32px' : ''
  $('#crumbTxt').textContent = [r.cuisine, r.category].filter(Boolean).join(' • ')
  $('#timePill').innerHTML = `<svg viewBox="0 0 24 24"><circle class="ln" cx="12" cy="12" r="8.5"/><path class="ln" d="M12 7.5V12l3 2"/></svg>${fmtTime(r.time_minutes)}`
  $('#heroIc').innerHTML = cover(r)
  if (how !== 'back') { ring.reset(); nutRing.reset() } // a newly opened recipe starts at its first card
  await drawRecipe(); if (how === 'back') show('recipe', false, 'back'); else { show('recipe'); $('#recipe .scroll').scrollTop = 0 }
  requestAnimationFrame(() => { ring.layout(); nutRing.layout() }) // now the wheels have their real width
}
// ---------- the ingredient ring
// Cards sit on a wheel seen slightly from above: the front card is big and bright, the ones round the back small,
// dim and higher up. Dragging turns the wheel (every card travels left on a leftward swipe), it keeps turning a little
// when let go, then settles with one card facing you.
function makeRing(id) {
  let angle = 0, vel = 0, raf = 0, drag = null, moved = false, lastF = null
  const el = () => $('#' + id), cards = () => $$('#' + id + ' .ing'), count = () => cards().length
  const step = () => (Math.PI * 2) / Math.max(count(), 1)
  const front = () => { const n = count(); return n ? ((Math.round(-angle / step()) % n) + n) % n : 0 }
  function layout() {
    const n = count(), w = el()?.clientWidth || 360
    const rx = n < 3 ? 0 : Math.min(w / 2 - 34, 168), ry = 34 // the wheel's width, and how far the back rises
    cards().forEach((c, i) => {
      const a = angle + i * step(), cos = Math.cos(a), sin = Math.sin(a)
      const near = (cos + 1) / 2 // 1 at the front, 0 at the back
      const x = rx * sin, y = -ry * (1 - near) * 2 + ry * 0.2, sc = 0.5 + 0.5 * near ** 1.4
      c.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${sc.toFixed(3)}) rotateY(${(sin * 48).toFixed(1)}deg)`
      c.style.setProperty('--fade', (0.8 * (1 - near ** 1.6)).toFixed(3))
      c.style.zIndex = String(Math.round(near * 100))
      c.style.pointerEvents = near > 0.35 ? '' : 'none'
    })
    const f = front()
    cards().forEach((c, i) => c.classList.toggle('front', i === f))
    if (lastF !== null && f !== lastF) haptic() // a tick each time a new card turns to the front
    lastF = f
  }
  function settle() {
    cancelAnimationFrame(raf)
    const tick = () => {
      if (Math.abs(vel) > 0.0015) { angle += vel; vel *= 0.93; layout(); raf = requestAnimationFrame(tick); return }
      const target = -Math.round(-angle / step()) * step(), d = target - angle // then ease onto the nearest card
      if (Math.abs(d) < 0.002) { angle = target; layout(); return }
      angle += d * (REDUCED ? 1 : 0.18); layout(); raf = requestAnimationFrame(tick)
    }
    if (REDUCED) vel = 0
    tick()
  }
  function to(i) { // turn the shortest way round until card i faces you
    const n = count(); if (!n) return
    let d = (-i * step() - angle) % (Math.PI * 2)
    if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2
    vel = 0; const goal = angle + d
    cancelAnimationFrame(raf)
    const tick = () => { const left = goal - angle; if (Math.abs(left) < 0.002 || REDUCED) { angle = goal; layout(); return } angle += left * 0.2; layout(); raf = requestAnimationFrame(tick) }
    tick()
  }
  function bind() {
    const e = el()
    e.addEventListener('pointerdown', (ev) => {
      if (count() < 2) return
      cancelAnimationFrame(raf); drag = { x: ev.clientX, y: ev.clientY, last: ev.clientX, t: performance.now(), id: ev.pointerId, axis: null }; moved = false; vel = 0
    })
    e.addEventListener('pointermove', (ev) => {
      if (!drag || ev.pointerId !== drag.id) return
      const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y
      if (!drag.axis) { if (Math.hypot(dx, dy) < 7) return; drag.axis = 'x'; e.setPointerCapture(ev.pointerId) } // any drag on the cards moves them; the page never scrolls from here
      moved = true
      const w = (e.clientWidth || 360) * 0.55, now = performance.now()
      const dA = (ev.clientX - drag.last) / w // finger moves left → every card travels left with it
      angle += dA; vel = dA / Math.max(now - drag.t, 8) * 16; drag.last = ev.clientX; drag.t = now
      layout()
    })
    const end = (ev) => { if (!drag || ev.pointerId !== drag.id) return; const wasX = drag.axis === 'x'; drag = null; if (wasX) settle() }
    e.addEventListener('pointerup', end); e.addEventListener('pointercancel', end)
    // the cards own every touch that starts on them (iOS can still scroll the page from touch-action:none areas otherwise)
    e.addEventListener('touchmove', (ev) => ev.preventDefault(), { passive: false })
    e.addEventListener('click', (ev) => { if (moved) { ev.stopPropagation(); ev.preventDefault(); moved = false } }, true) // a swipe is not a tap
    addEventListener('resize', () => layout())
  }
  return { layout, to, front, bind, reset() { angle = 0; vel = 0; lastF = null; cancelAnimationFrame(raf) } }
}
const ring = makeRing('ings'), nutRing = makeRing('nutRing')
ring.bind(); nutRing.bind()

async function drawRecipe() {
  const e = cur.entry, r = e.recipe, rid = cur.item?.id || 'new'
  $('#servPill').innerHTML = `${vd(r.veg)} ${stomWord(e.stomachs)} ▾`
  $('#servPill').onclick = () => show('stom')
  const inList = await Promise.all(r.ingredients.map((g) => (cur.item ? data.inShop(rid, g.key) : false)))
  $('#ings').innerHTML = r.ingredients.map((g, i) => `<div class="ing" data-i="${i}"><svg class="d" viewBox="0 0 64 64">${sk(ingredientIcon(g.name))}</svg>
    <div class="txt"><button class="q ${g.estimated ? 'est' : ''}" data-k="${esc(g.key)}"><span>${esc(amountOf(g))}</span></button>${esc(g.name)}</div>
    <button class="plus ${inList[i] ? 'on' : ''}" data-k="${esc(g.key)}" aria-label="${inList[i] ? 'Take ' + esc(g.name) + ' off' : 'Add ' + esc(g.name) + ' to'} the grocery list">${inList[i] ? '✓' : '+'}</button></div>`).join('')
  // a card round the back is brought to the front first; its buttons work once it faces you
  const atFront = (b) => Number(b.closest('.ing').dataset.i) === ring.front()
  $$('#ings .plus').forEach((b) => (b.onclick = async () => {
    if (!atFront(b)) return ring.to(+b.closest('.ing').dataset.i)
    if (b.classList.contains('on')) { await data.removeFromShop(cur.item.id, b.dataset.k); haptic('light'); toast('Taken off the grocery list'); updBadge() } // tap ✓ again: undo
    else { haptic(); await addLines(r.ingredients.filter((g) => g.key === b.dataset.k)) }
    drawRecipe()
  }))
  $$('#ings .q').forEach((b) => (b.onclick = () => (atFront(b) ? editAmount(b) : ring.to(+b.closest('.ing').dataset.i))))
  $$('#ings .ing').forEach((c) => c.addEventListener('click', (ev) => { if (!ev.target.closest('button')) ring.to(+c.dataset.i) }))
  ring.layout()
  $('#stepsList').innerHTML = r.steps.map((st) => `<li><div><b>${esc(st.title)}</b><p>${stepText(st.text)}</p></div></li>`).join('')
  drawNutrition()
  const src = e.source_url ? `From <a href="${esc(e.source_url)}" target="_blank" rel="noopener">${esc(e.source_url)}</a>. ` : e.source === 'note' ? 'From your note. ' : e.source === 'video' ? 'From a video you chose. ' : ''
  const how = e.source === 'instagram' ? 'Read from the reel’s caption (Instagram never shares the video itself), so steps the caption doesn’t spell out follow how the dish is usually made. ' : ''
  $('#recipeFoot').innerHTML = `${src}${how}${r.language_code === 'zxx' ? 'No speech in the video: read from what was shown on screen.' : `Detected language: ${esc(r.language_name)}.`}`
  drawDock()
}
// ---------- edit a saved recipe (any: read from a link, a video or a note)
const UNITS = ['g', 'ml', 'tsp', 'tbsp', 'pcs']
const TOK = /\{([a-z][a-z0-9_]*)(?::(\d+\/\d+))?\}/g
let editing = null // { orig: recipe }
function growTA(t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px' }
function ingRow(g = {}) {
  return `<div class="erow" data-k="${esc(g.key || '')}"><input class="ein eq" inputmode="decimal" value="${g.qty != null ? esc(String(+(+g.qty).toFixed(2))) : ''}" placeholder="2" aria-label="Amount">
    <select class="ein eu" aria-label="Unit">${UNITS.map((u) => `<option ${u === (g.unit || 'g') ? 'selected' : ''}>${u}</option>`).join('')}</select>
    <input class="ein en" value="${esc(g.name || '')}" placeholder="Ingredient" aria-label="Ingredient"><button class="ex" aria-label="Remove">×</button></div>`
}
function stepRow(st = {}, r) {
  // {key} tokens show as [Ingredient name] ({key:1/2} as [1/2 Ingredient name]): readable, and turned back into amounts on save
  const text = String(st.text || '').replace(TOK, (m, k, sh) => { const g = r.ingredients.find((x) => x.key === k); return g ? `[${sh ? sh + ' ' : ''}${g.name}]` : '' })
  return `<li><div class="sb"><input class="ein st" value="${esc(st.title || '')}" placeholder="Step title"><textarea class="ein sx" rows="2" placeholder="What to do">${esc(text)}</textarea></div><button class="ex" aria-label="Remove">×</button></li>`
}
function bindEdit() {
  $$('#edit .ex').forEach((x) => (x.onclick = () => { haptic(); x.closest('.erow, li').remove() }))
  $$('#edit textarea').forEach((t) => { growTA(t); t.oninput = () => growTA(t) })
}
function openEdit() {
  const r = cur.entry.recipe
  editing = { orig: r }
  $('#eTitle').value = r.title
  $('#eServ').value = r.base_servings; $('#eTime').value = r.time_minutes || ''
  $('#eIngs').innerHTML = r.ingredients.map((g) => ingRow(g)).join('')
  $('#eSteps').innerHTML = r.steps.map((st) => stepRow(st, r)).join('')
  show('edit'); bindEdit()
}
$('#eAddIng').onclick = () => { $('#eIngs').insertAdjacentHTML('beforeend', ingRow()); bindEdit(); $('#eIngs .erow:last-child .eq').focus() }
$('#eAddStep').onclick = () => { $('#eSteps').insertAdjacentHTML('beforeend', stepRow({}, editing.orig)); bindEdit(); $('#eSteps li:last-child .st').focus() }
/** Grams for an edited line, for nutrition: scaled from what the reader worked out when only the amount changed. */
function gramsOf(old, qty, unit) {
  if (old && old.unit === unit && old.qty > 0 && old.grams > 0) return old.grams * qty / old.qty
  return unit === 'g' || unit === 'ml' ? qty : unit === 'tsp' ? qty * 4 : unit === 'tbsp' ? qty * 12 : qty * 50
}
$('#eSave').onclick = async () => {
  const o = editing.orig
  const title = $('#eTitle').value.trim()
  if (!title) return toast('Give it a name')
  const used = new Set()
  const keyFor = (name) => { let k = name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24); if (!/^[a-z]/.test(k)) k = 'i_' + k; let n = k, i = 2; while (used.has(n) || o.ingredients.some((g) => g.key === n)) n = `${k}_${i++}`; return n }
  const ings = []
  for (const row of $$('#eIngs .erow')) {
    const name = row.querySelector('.en').value.trim(), qty = parseFloat(row.querySelector('.eq').value.replace(',', '.')), unit = row.querySelector('.eu').value
    if (!name) continue
    if (!(qty > 0)) return toast(`How much ${name}?`)
    const old = o.ingredients.find((g) => g.key === row.dataset.k)
    const key = old ? old.key : keyFor(name)
    used.add(key)
    const same = old && old.qty === qty && old.unit === unit && old.name === name
    ings.push({ ...(old || {}), key, name, qty, unit, grams: Math.round(gramsOf(old, qty, unit) * 10) / 10, estimated: same ? old.estimated : false, eaten_fraction: old?.eaten_fraction ?? 1, food_query: old && old.name === name ? old.food_query : name })
  }
  if (!ings.length) return toast('Add at least one ingredient')
  // [Name] back to {key}: by the ingredient's name now, or what it was called before
  const byName = (n) => { const l = n.trim().toLowerCase(); return ings.find((g) => g.name.toLowerCase() === l) || ings.find((g) => o.ingredients.find((x) => x.key === g.key)?.name.toLowerCase() === l) }
  const steps = $$('#eSteps li').map((li) => ({ title: li.querySelector('.st').value.trim(), text: li.querySelector('.sx').value.trim() }))
    .filter((st) => st.text).map((st, i) => ({ ...(o.steps[i] || {}), title: st.title || `Step ${i + 1}`, text: st.text.replace(/\[(?:(\d+)\/(\d+)\s+)?([^\]]+)\]/g, (m, a, b, n) => { const g = byName(n); return g ? (b && +a > 0 && +a < +b ? `{${g.key}:${a}/${b}}` : `{${g.key}}`) : n }) }))
  if (!steps.length) return toast('Add at least one step')
  const base = parseFloat($('#eServ').value) || o.base_servings
  const recipe = { ...o, title, base_servings: base, time_minutes: parseInt($('#eTime').value, 10) || o.time_minutes, ingredients: ings, steps, edited: true }
  $('#eSave').disabled = true
  try {
    const matched = (o.nutrition?.matched || []).map((m) => ({ ...m, name: o.ingredients.find((g) => g.key === m.key)?.name }))
    const n = await api('/v1/recipe/nutrition', { method: 'POST', timeoutMs: 60000, body: { base_servings: base, ingredients: ings.map(({ key, name, grams, eaten_fraction }) => ({ key, name, grams, eaten_fraction })), matched } })
    recipe.nutrition = n.nutrition
  } catch { toast('Saved. Nutrition updates next time you edit online.') }
  cur.entry = { ...cur.entry, recipe, overrides: {} }
  cur.item = await data.updateRecipe(cur.item, { recipe, overrides: {} })
  $('#eSave').disabled = false
  haptic('success')
  stack.pop(); openRecipe('back')
}

function editAmount(b) {
  if (b.classList.contains('edit')) return
  const old = b.textContent.trim()
  b.classList.add('edit'); b.innerHTML = `<input value="${esc(old)}" inputmode="decimal">`
  const inp = b.querySelector('input'); inp.focus(); inp.select()
  inp.onblur = async () => {
    const v = inp.value.trim()
    cur.entry.overrides = { ...(cur.entry.overrides || {}), [b.dataset.k]: v && v !== old ? v : cur.entry.overrides?.[b.dataset.k] }
    if (!cur.entry.overrides[b.dataset.k]) delete cur.entry.overrides[b.dataset.k]
    if (cur.item) cur.item = await data.updateRecipe(cur.item, { overrides: cur.entry.overrides })
    drawRecipe()
  }
  inp.onkeydown = (ev) => { if (ev.key === 'Enter') inp.blur() }
}
const DV = { protein_g: 50, carbs_g: 275, fat_g: 78, fibre_g: 28, sugar_g: 50, sat_fat_g: 20 }
function drawNutrition() {
  const n = cur.entry.recipe.nutrition, r = cur.entry.recipe
  $('#nutNone').hidden = Boolean(n); $('#nutRing').hidden = !n
  if (!n) { $('#nutRing').innerHTML = ''; return }
  const p = n.per_serving
  const card = (i, cls, inner) => `<div class="ing nut ${cls}" data-i="${i}">${inner}</div>`
  const cards = [
    `<span class="lab">Energy</span><span class="big">${p.kcal}<small>kcal</small></span><span class="sub">${stomWord(cur.entry.stomachs)}: about ${Math.round(p.kcal * cur.entry.stomachs).toLocaleString()} kcal in all</span>`,
    ...[['Protein', 'protein_g'], ['Carbs', 'carbs_g'], ['Fat', 'fat_g'], ['Sat. fat', 'sat_fat_g'], ['Fibre', 'fibre_g'], ['Sugar', 'sugar_g']].map(([l, k]) => {
      const pct = Math.round((p[k] / DV[k]) * 100)
      return `<span class="lab">${l}</span><span class="big">${p[k]}<small>g</small></span><span class="sub">${pct}% of a day<i class="bar"><b style="width:${Math.min(100, pct)}%"></b></i></span>`
    }),
    ...[['Sodium', p.sodium_mg, 'mg'], ['Potassium', p.potassium_mg, 'mg'], ['Calcium', p.calcium_mg, 'mg'], ['Iron', p.iron_mg, 'mg'], ['Vitamin A', p.vit_a_ug, 'µg'], ['Vitamin C', p.vit_c_mg, 'mg'], ['Cholesterol', p.cholesterol_mg, 'mg']]
      .filter(([, v]) => v != null).map(([l, v, u]) => `<span class="lab">${l}</span><span class="big">${v}<small>${u}</small></span><span class="sub"></span>`),
  ].map((inner, i) => card(i, '', inner))
  cards.push(card(cards.length, 'note', `<span class="sub">One stomach = the whole dish ÷ ${r.base_servings}${r.servings_estimated ? ' (estimated)' : ''}. From ${esc(n.source)}, ${n.coverage_pct}% of the ingredients matched. A guide, not medical advice.</span>`))
  $('#nutRing').innerHTML = cards.join('')
  $$('#nutRing .ing').forEach((c) => c.addEventListener('click', () => nutRing.to(+c.dataset.i)))
  nutRing.layout()
}
function drawDock() {
  const fam = data.family()
  if (!cur.item) { $('#recipeDock').innerHTML = '<button class="cta" id="saveRecipe">Save recipe</button>'; $('#saveRecipe').onclick = saveCurrent; return }
  const shared = cur.item.scope.startsWith('h:')
  $('#recipeDock').innerHTML = `${fam && !shared ? '<button class="cta" id="shareFam">Share with family</button>' : `<span class="cta ghost">${shared ? 'In your family' : 'Saved'} ✓</span>`}<button class="btn2" id="editRecipe">Edit</button><button class="btn2" id="delRecipe">Delete</button>`
  $('#editRecipe').onclick = () => { haptic(); openEdit() }
  if ($('#shareFam')) $('#shareFam').onclick = async () => { cur.item = await data.shareRecipe(cur.item); toast(`Shared with ${fam.name}`); drawDock() }
  $('#delRecipe').onclick = async () => { if (!confirm('Delete this recipe?')) return; haptic('medium'); await data.deleteRecipe(cur.item); toast('Deleted'); stack = ['saved']; show('saved', false, 'back') }
}
async function saveCurrent() {
  cur.item = await data.saveRecipe(cur.entry)
  haptic('success'); toast('Saved'); drawDock(); renderHome(); if ($('.screen.on')?.id === 'recipe') recipeNav()
}
async function addLines(lines) {
  if (!cur.item) await saveCurrent() // the grocery list points at a saved recipe
  const f = cur.entry.stomachs / cur.entry.recipe.base_servings
  const n = await data.addToShop(lines.map((g) => ({ key: g.key, name: g.name, unit: g.unit, qty: g.qty * f, icon: ingredientIcon(g.name) })), cur.entry.recipe.title, cur.item.id)
  haptic(n ? 'success' : 'light'); toast(n ? `Added ${n} to the grocery list` : 'Updated for your stomachs'); updBadge()
}
$('#addAll').onclick = async () => { await addLines(cur.entry.recipe.ingredients); drawRecipe() }

// colour sheet
$('#colorBtn').onclick = async () => {
  const used = new Set(await usedSwatches())
  $('#swatches').innerHTML = Object.entries(SWATCH_HUE).map(([name, h]) => {
    const isMine = cur.entry.swatch === name && !cur.entry.custom_color
    return `<button class="swatch rc ${used.has(name) && !isMine ? 'used' : ''} ${isMine ? 'sel' : ''}" style="--h:${h}" title="${name}" aria-label="${name}" data-n="${name}"></button>`
  }).join('')
  $('#swatches').querySelectorAll('.swatch').forEach((b) => (b.onclick = async () => {
    if (b.classList.contains('used')) return
    cur.entry.swatch = b.dataset.n; delete cur.entry.custom_color
    if (cur.item) cur.item = await data.updateRecipe(cur.item, { swatch: cur.entry.swatch, custom_color: null })
    applyColour($('#recipe'), cur.entry); $('#colorBtn').click()
  }))
  $('#colorSheet').classList.add('on')
}
$('#wheel').oninput = async (ev) => {
  cur.entry.custom_color = ev.target.value; applyColour($('#recipe'), cur.entry)
  clearTimeout($('#wheel').t); $('#wheel').t = setTimeout(async () => { if (cur.item) cur.item = await data.updateRecipe(cur.item, { custom_color: cur.entry.custom_color }) }, 400)
}

// ---------- grocery list (one per family: everyone sees, adds and ticks the same list)
async function updBadge() { const n = (await data.shopItems()).filter((i) => !i.data.done).length; $('#badge').textContent = n; $('#badge').style.display = n ? 'grid' : 'none' }
async function renderShop() {
  const items = await data.shopItems()
  const fam = data.family()
  $('#shopWho').textContent = fam ? `shared with ${fam.name}` : ''
  $('#shopShare').hidden = Boolean(fam)
  $('#shopShare').innerHTML = 'Just yours for now. <a href="#" id="toFamily">Start or join a family</a> and everyone in it sees, adds to and ticks this same list.'
  if (!fam) $('#toFamily').onclick = (ev) => { ev.preventDefault(); stack = ['family']; show('family', false, 'tab') }
  const sub = (d) => {
    const bits = []
    if (d.from) bits.push(`for ${Object.values(d.from).join(', ')}`)
    if (fam && d.done && d.doneBy) bits.push(`got by ${d.doneBy}`)
    else if (fam && d.by) bits.push(`added by ${d.by}`)
    return bits.length ? `<small>${esc(bits.join(' · '))}</small>` : ''
  }
  const row = (it) => `<div class="srow ${it.data.done ? 'done' : ''}"><button class="ck" data-id="${esc(it.id)}" aria-label="Done"></button>${it.data.icon ? `<svg class="d" viewBox="0 0 64 64">${sk(it.data.icon)}</svg>` : ''}
    <div class="nm"><b>${esc(it.data.name)}</b>${sub(it.data)}</div>${it.data.qty != null ? `<span class="qq">${esc(fmtQ(it.data.qty, it.data.unit))}</span>` : ''}<button class="rm" data-id="${esc(it.id)}" aria-label="Remove">✕</button></div>`
  const todo = items.filter((i) => !i.data.done), got = items.filter((i) => i.data.done)
  $('#shopList').innerHTML = !items.length ? '<div class="empty">Nothing here yet.<br>Tap + on a recipe, or type an item above.</div>'
    : (todo.length ? `<div class="shead"><h3>To buy</h3><span class="muted">${todo.length}</span></div>${todo.map(row).join('')}` : '')
    + (got.length ? `<div class="shead"><h3>In the basket</h3><button class="btn2" id="clearDone">Clear</button></div>${got.map(row).join('')}` : '')
  $$('#shopList .ck').forEach((b) => (b.onclick = async () => { haptic(); await data.toggleShop(items.find((i) => i.id === b.dataset.id)); renderShop(); updBadge() }))
  $$('#shopList .rm').forEach((b) => (b.onclick = async () => { await data.removeShop(items.find((i) => i.id === b.dataset.id)); renderShop(); updBadge() }))
  if ($('#clearDone')) $('#clearDone').onclick = async () => { for (const i of got) await data.removeShop(i); renderShop() }
  updBadge()
}
$('#shopAdd').onclick = async () => { const v = $('#shopIn').value.trim(); if (!v) return; haptic(); await data.addManual(v); $('#shopIn').value = ''; renderShop() }
$('#shopIn').onkeydown = (e) => { if (e.key === 'Enter') $('#shopAdd').click() }

// ---------- family & account
async function renderFamily() {
  const me = data.me
  if (!me) return
  $('#acctEmail').textContent = me.user.email
  $('#acctQuota').textContent = me.quota ? `${me.quota.remaining} of ${me.quota.limit} new recipes left today` : ''
  const fam = data.family()
  if (!fam) {
    $('#famBox').innerHTML = `<div class="card"><h3>Start a family</h3><p class="hint">Share recipes and one grocery list with the people you cook for.</p>
      <div class="row2"><input class="field-in" id="famName" placeholder="Family name" maxlength="40"><button class="btn2" id="famCreate">Create</button></div></div>
      <div class="card"><h3>Join a family</h3><p class="hint">Got an invite code? Type it here.</p>
      <div class="row2"><input class="field-in" id="joinCode" placeholder="8-letter code" autocapitalize="characters" maxlength="10"><button class="btn2" id="famJoin">Join</button></div></div>`
    handInputs($('#famBox'))
    $('#famCreate').onclick = () => familyAction(() => api('/v1/households', { method: 'POST', body: { name: $('#famName').value } }), 'Family created')
    $('#famJoin').onclick = () => familyAction(() => api('/v1/households/join', { method: 'POST', body: { code: $('#joinCode').value } }), 'Welcome to the family')
    return
  }
  const isOwner = fam.members.find((m) => m.id === me.user.id)?.role === 'owner'
  const groc = await data.shopItems(), left = groc.filter((i) => !i.data.done).length
  $('#famBox').innerHTML = `<button class="card famGroc" id="famGroc"><h3>Grocery list</h3><p class="hint" style="margin:2px 0 0">${left ? `${left} to buy` : 'Nothing to buy right now'} · everyone in ${esc(fam.name)} sees and ticks the same list</p></button>
    <div class="card"><h3>${esc(fam.name)}</h3>
    ${fam.members.map((m) => `<div class="member"><span>${esc(m.email)}${m.id === me.user.id ? ' (you)' : ''}</span><small>${m.role === 'owner' ? 'made it' : isOwner ? `<button class="btn2 rmMember" data-id="${esc(m.id)}">Remove</button>` : ''}</small></div>`).join('')}
    <div id="inviteBox"></div>
    <div class="row2"><button class="btn2" id="famInvite">Invite someone</button><button class="btn2" id="famLeave">Leave</button></div></div>`
  $('#famGroc').onclick = () => { stack = ['shop']; show('shop', false, 'tab') }
  $('#famInvite').onclick = async () => {
    try { const inv = await api(`/v1/households/${fam.id}/invite`, { method: 'POST' }); $('#inviteBox').innerHTML = `<div class="invite">${esc(inv.code)}</div><p class="hint">Give this code to the person you want to add. It works for a week, up to ${inv.uses} people.</p>` } catch (e) { toast(e.message) }
  }
  $('#famLeave').onclick = () => { if (confirm(`Leave ${fam.name}? Its shared recipes and grocery list leave your phone.`)) familyAction(() => api(`/v1/households/${fam.id}/leave`, { method: 'POST' }), 'You left the family') }
  $$('.rmMember').forEach((b) => (b.onclick = () => { if (confirm('Remove this person from the family?')) familyAction(() => api(`/v1/households/${fam.id}/members/${b.dataset.id}`, { method: 'DELETE' }), 'Removed') }))
}
async function familyAction(fn, ok) {
  try { await fn(); await data.loadMe(); await data.moveShopToFamily(); await syncNow(); toast(ok); renderFamily() } catch (e) { toast(e.message) }
}
$('#signOut').onclick = () => { if (confirm('Sign out of Yum Yum on this phone?')) signOut() }
$('#delAccount').onclick = async () => {
  const confirmEmail = $('#delConfirm').value.trim()
  if (!confirmEmail) return $('#delConfirm').focus()
  if (!confirm('Delete your account for good? This cannot be undone.')) return
  try { await api('/v1/account', { method: 'DELETE', body: { confirm: confirmEmail } }); await signOut(false); toast('Account deleted') } catch (e) { toast(e.message) }
}

// ---------- start
// ---------- pictures for recipes saved before the reader described them: asked for once each, 20 at a time
let backfilling = false
async function backfillPictures() {
  if (backfilling) return
  backfilling = true
  try {
    const tried = JSON.parse(localStorage.getItem('yy-pic-tried') || '{}')
    const todo = (await data.recipes()).filter((i) => !i.data.recipe.picture && !tried[i.id]).slice(0, 60)
    let changed = false
    for (let k = 0; k < todo.length; k += 20) {
      const batch = todo.slice(k, k + 20)
      const r = await api('/v1/recipe/pictures', { method: 'POST', timeoutMs: 60000, body: { recipes: batch.map((i) => {
        const x = i.data.recipe
        return { id: String(i.id).slice(0, 64), title: String(x.title).slice(0, 120), category: String(x.category || '').slice(0, 40), cuisine: String(x.cuisine || '').slice(0, 60), ingredients: (x.ingredients || []).map((g) => String(g.name).slice(0, 120)).slice(0, 60) }
      }) } })
      for (const i of batch) {
        tried[i.id] = 1
        const pic = r.pictures?.[String(i.id).slice(0, 64)]
        if (pic) { await data.updateRecipe(i, { recipe: { ...i.data.recipe, picture: pic } }); changed = true }
      }
      localStorage.setItem('yy-pic-tried', JSON.stringify(tried))
    }
    if (changed) { const on = $('.screen.on')?.id; if (on === 'home') renderHome(); if (on === 'saved') renderSaved() }
  } catch { /* offline or busy: tried again next start */ } finally { backfilling = false }
}

async function startSignedIn() {
  // Home is already showing (drawn from this phone's copy, under the splash): check with the server in the
  // background, never in front of the person. Only a first sign-in (nothing on the phone yet) waits for it.
  const shown = $('#home.on') && data.me
  const online = data.loadMe().catch((e) => { if (e.code === 'signed_out') signOut(false); return null })
  if (!shown) {
    await online
    if (!data.me) { show('signin', false); return }
    stack = ['home']; show('home', false)
  }
  if (localStorage.getItem(PENDING_KEY)) { stack = ['home']; resumeRead() } // iOS closed the app mid-read: carry on else online.then((m) => { if (m && $('.screen.on')?.id === 'home') renderHome() })
  await online
  if (!data.me) return
  await data.moveShopToFamily() // repairs lists made before joining a family (idempotent)
  syncNow().catch(() => {}).then(backfillPictures)
}
// the server ended this session (expired, signed out elsewhere, account deleted): back to sign-in, never stale screens
window.addEventListener('yy-signed-out', () => { if ($('.screen.on')?.id !== 'signin') signOut(false) })
onSynced(async () => {
  const on = $('.screen.on')?.id
  if (on === 'home') renderHome(); if (on === 'saved') renderSaved(); if (on === 'shop') renderShop()
  updBadge()
})
async function boot() {
  document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${spriteHtml.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')}<defs>${EXTRA_SYMBOLS}</defs></svg>`)
  addSketches(document.body.firstElementChild)
  await loadBaked() // pictures baked on earlier launches
  startBaking()
  if (Capacitor.isNativePlatform()) {
    const { StatusBar } = await import('@capacitor/status-bar')
    StatusBar.hide().catch(() => {}) // minimalist mode, always on: no clock, signal or battery over the app
    const { App } = await import('@capacitor/app')
    App.addListener('appStateChange', ({ isActive }) => { if (isActive) { StatusBar.hide().catch(() => {}); syncSoon(300) } })
    App.addListener('backButton', () => { if (stack.length > 1) back(); else App.minimizeApp() })
    // shared to Yum Yum from YouTube, Instagram or a browser (Android share sheet / iPhone share extension)
    App.addListener('appUrlOpen', ({ url }) => openShared(url))
    // keyboard over the page (capacitor.config: resize none): the page stays full screen, screens just end above it
    const { Keyboard } = await import('@capacitor/keyboard')
    const root = document.documentElement
    Keyboard.addListener('keyboardWillShow', ({ keyboardHeight }) => { root.style.setProperty('--kb', keyboardHeight / Z + 'px'); root.classList.add('kb'); setTimeout(() => document.activeElement?.scrollIntoView?.({ block: 'nearest' }), 280) })
    Keyboard.addListener('keyboardWillHide', () => { root.style.setProperty('--kb', '0px'); root.classList.remove('kb') })
  }
  applyTheme(); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', applyTheme)
  const splash = runSplash()
  const isIn = await signedIn()
  // the first screen is drawn while the splash still covers it, so the splash fades straight into it (no blank)
  if (isIn && (await data.loadMe({ online: false }).catch(() => null))) { stack = ['home']; show('home', false, 'none'); renderSaved() } // the Recipes tab too, so its first open is instant
  else if (!isIn) { stack = ['signin']; show('signin', false, 'none') }
  await splash
  applyTheme()
  if (isIn) await startSignedIn()
  // opened from the share sheet: start that read now that the app is ready (start-up drew Home; the read goes on top)
  booted = true
  if (heldShare) openShared(heldShare)
  if (Capacitor.isNativePlatform()) (await import('@capacitor/app')).App.getLaunchUrl().then((r) => r?.url && openShared(r.url)).catch(() => {})
  setInterval(() => { if (!document.hidden) syncSoon(0) }, 60000)
}
boot()
