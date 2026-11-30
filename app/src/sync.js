// Offline-first sync with the server: send what changed here, then fetch what changed elsewhere (per scope),
// newest edit wins. Runs at start, a moment after every change, when the app comes back to the front, and every minute.
import { api } from './api.js'
import { db } from './db.js'

let running = false, again = false, timer = null
const listeners = new Set()
export const onSynced = (fn) => { listeners.add(fn); return () => listeners.delete(fn) }

export function syncSoon(ms = 1500) { clearTimeout(timer); timer = setTimeout(() => syncNow().catch(() => {}), ms) }

export async function syncNow() {
  if (running) { again = true; return }
  running = true
  let changed = false
  try {
    // 1. push local changes
    const dirty = await db.dirty()
    for (let i = 0; i < dirty.length; i += 400) {
      const chunk = dirty.slice(i, i + 400)
      const r = await api('/v1/sync/push', { method: 'POST', body: { changes: chunk.map((it) => ({ id: it.id, scope: it.scope, kind: it.kind, updated_at: it.updated_at, deleted: !!it.deleted, ...(it.deleted ? {} : { data: it.data }) })) } })
      const skipped = new Map(r.skipped.map((s) => [s.id, s.reason]))
      for (const it of chunk) {
        const reason = skipped.get(it.id)
        if (reason === 'not your scope') { await db.remove(it.scope, it.id); changed = true; continue } // left that family
        const cur = await db.get(it.scope, it.id)
        if (cur && cur.updated_at === it.updated_at) await db.put({ ...cur, dirty: 0 }) // sent (or the server already had newer)
      }
    }
    // 2. pull everything newer, scope by scope
    let cursors = (await db.meta('cursors')) || {}
    for (let page = 0; page < 50; page++) {
      const r = await api('/v1/sync/pull', { method: 'POST', body: { cursors } })
      for (const c of r.changes) {
        const local = await db.get(c.scope, c.id)
        if (local?.dirty && local.updated_at > c.updated_at) continue // our unsent edit is newer
        if (c.deleted) { if (local) { await db.remove(c.scope, c.id); changed = true } continue }
        await db.put({ scope: c.scope, id: c.id, kind: c.kind, data: c.data, updated_at: c.updated_at, deleted: 0, dirty: 0, by: c.by })
        changed = true
      }
      for (const s of r.gone) { for (const it of (await db.all()).filter((x) => x.scope === s)) await db.remove(s, it.id); changed = true; delete r.cursors[s] }
      cursors = r.cursors
      await db.setMeta('cursors', cursors)
      if (!r.more) break
    }
  } finally {
    running = false
    if (changed) listeners.forEach((fn) => fn())
    if (again) { again = false; syncSoon(200) }
  }
}
