// Recipes, shopping list and the signed-in person, on top of the local database. Every change is saved here first
// (works offline) and synced shortly after.
import { api } from './api.js'
import { db } from './db.js'
import { syncSoon } from './sync.js'

const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10))
const now = () => Date.now()

export let me = null // { user: {id, email}, households: [...], quota }
export async function loadMe({ online = true } = {}) {
  if (online) {
    try { me = await api('/v1/me'); await db.setMeta('me', me); return me } catch (e) { if (e.code === 'signed_out') throw e }
  }
  me = (await db.meta('me')) || me
  return me
}
export const myScope = () => `u:${me.user.id}`
/** The shopping list lives in the family when there is one, so everyone at home sees it. */
export const shopScope = () => me?.households?.[0]?.scope || myScope()
export const family = () => me?.households?.[0] || null
/** A short name for the signed-in person, shown on grocery items they add or tick (the part of the email before @). */
export const myName = () => String(me?.user?.email || '').split('@')[0] || 'someone'

async function write(scope, kind, id, data, deleted = false) {
  const item = { scope, id, kind, data: deleted ? null : data, updated_at: now(), deleted: deleted ? 1 : 0, dirty: 1 }
  await db.put(item)
  syncSoon()
  return item
}

// ---------- recipes
export async function recipes() {
  return (await db.all()).filter((i) => i.kind === 'recipe' && !i.deleted && i.data)
    .sort((a, b) => (b.data.saved_at || 0) - (a.data.saved_at || 0))
}
export async function saveRecipe(entry, scope = myScope()) {
  return write(scope, 'recipe', uuid(), { ...entry, saved_at: now() })
}
export const updateRecipe = (item, patch) => write(item.scope, 'recipe', item.id, { ...item.data, ...patch })
export const deleteRecipe = (item) => write(item.scope, 'recipe', item.id, null, true)
/** Share with the family: the recipe moves to the family scope, so every member can open and edit it. */
export async function shareRecipe(item) {
  const fam = family()
  if (!fam || item.scope === fam.scope) return item
  const moved = await write(fam.scope, 'recipe', item.id, item.data)
  await write(item.scope, 'recipe', item.id, null, true)
  return moved
}

// ---------- shopping list
export async function shopItems() {
  return (await db.all()).filter((i) => i.kind === 'shop_item' && !i.deleted && i.data && i.scope === shopScope())
    .sort((a, b) => a.data.name.localeCompare(b.data.name))
}
const shopKey = (name, unit) => `${String(name).split('(')[0].split(',')[0].trim().toLowerCase()}|${unit || ''}`
/** Add ingredients (already scaled to the chosen stomachs). Same ingredient + unit from different recipes becomes one line. */
export async function addToShop(lines, recipeTitle, recipeId) {
  const items = await shopItems()
  let added = 0
  for (const g of lines) {
    const key = shopKey(g.name, g.unit)
    const existing = items.find((i) => i.data.key === key && !i.data.manual)
    const src = { ...(existing?.data.src || {}), [`${recipeId}|${g.key}`]: g.qty }
    const data = {
      key, name: g.name.split('(')[0].split(',')[0].trim(), unit: g.unit, icon: g.icon,
      qty: Object.values(src).reduce((a, b) => a + b, 0), src,
      from: { ...(existing?.data.from || {}), [recipeId]: recipeTitle }, done: false,
      by: existing?.data.by || myName(),
    }
    if (!existing || existing.data.src?.[`${recipeId}|${g.key}`] == null) added++
    const item = await write(shopScope(), 'shop_item', existing?.id || uuid(), data)
    if (!existing) items.push(item); else existing.data = data
  }
  return added
}
/** After creating or joining a family: move the private shopping list into the family's, so nobody's items vanish. */
export async function moveShopToFamily() {
  const fam = family()
  if (!fam) return 0
  const mine = (await db.all()).filter((i) => i.kind === 'shop_item' && !i.deleted && i.data && i.scope === myScope())
  for (const it of mine) { await write(fam.scope, 'shop_item', it.id, it.data); await write(it.scope, 'shop_item', it.id, null, true) }
  return mine.length
}
export async function addManual(name) {
  return write(shopScope(), 'shop_item', uuid(), { key: `m|${name.toLowerCase()}`, name, manual: true, done: false, by: myName() })
}
export const toggleShop = (item) => write(item.scope, 'shop_item', item.id, { ...item.data, done: !item.data.done, doneBy: item.data.done ? null : myName() })
export const removeShop = (item) => write(item.scope, 'shop_item', item.id, null, true)
/** Undo adding one recipe ingredient: drop its share of the line, and the whole line when nothing else is left on it. */
export async function removeFromShop(recipeId, key) {
  const id = `${recipeId}|${key}`
  for (const it of await shopItems()) {
    if (it.data.src?.[id] == null) continue
    const src = { ...it.data.src }; delete src[id]
    if (!Object.keys(src).length) { await removeShop(it); continue }
    const from = { ...(it.data.from || {}) }
    if (!Object.keys(src).some((k) => k.startsWith(recipeId + '|'))) delete from[recipeId]
    await write(it.scope, 'shop_item', it.id, { ...it.data, src, from, qty: Object.values(src).reduce((a, b) => a + b, 0) })
  }
}
export async function inShop(recipeId, key) {
  return (await shopItems()).some((i) => Object.keys(i.data.src || {}).some((k) => k === `${recipeId}|${key}`))
}
