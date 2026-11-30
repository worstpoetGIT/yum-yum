import { HttpError } from './errors.js'

// what the phone can store, how big one item may be, and how many of each a scope may hold
export const KINDS = {
  recipe: { maxBytes: 200_000, maxCount: 3000 },
  collection: { maxBytes: 8_000, maxCount: 300 },
  shop_item: { maxBytes: 2_000, maxCount: 2000 },
  setting: { maxBytes: 4_000, maxCount: 50, privateOnly: true },
}
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/
const MAX_PUSH = 500
const PAGE = 1000
const FUTURE_SLACK = 5 * 60 * 1000

/**
 * Offline-first sync. The phone keeps its own copy and talks in "changes":
 *   push: [{ id, scope, kind, data, updated_at, deleted }] -> newest updated_at wins (ties keep the server copy)
 *   pull: { cursors: { scope: seq } } -> everything newer than each cursor, per scope,
 * so joining a family later still downloads all of its old items (its cursor starts at 0).
 */
export function createSync({ store, households }) {
  const db = store.db

  function check(c, scopes, now) {
    if (!c || typeof c !== 'object') return 'not an object'
    if (!ID_RE.test(c.id || '')) return 'bad id'
    if (!scopes.includes(c.scope)) return 'not your scope'
    const k = KINDS[c.kind]
    if (!k) return 'unknown kind'
    if (k.privateOnly && !c.scope.startsWith('u:')) return 'this kind cannot be shared'
    if (!Number.isFinite(c.updated_at) || c.updated_at < 0 || c.updated_at > now + FUTURE_SLACK) return 'bad updated_at'
    if (!c.deleted && (c.data === null || typeof c.data !== 'object')) return 'data must be an object'
    if (JSON.stringify(c.data ?? {}).length > k.maxBytes) return 'too big'
    return null
  }

  return {
    push(user, changes, now = Date.now()) {
      if (!Array.isArray(changes)) throw new HttpError(400, 'bad_request', 'changes must be a list')
      if (changes.length > MAX_PUSH) throw new HttpError(400, 'too_many_changes', `Send at most ${MAX_PUSH} changes at once.`)
      const scopes = households.scopes(user.id)
      const applied = [], skipped = []
      store.tx(() => {
        for (const c of changes) {
          const bad = check(c, scopes, now)
          if (bad) { skipped.push({ id: c?.id, reason: bad }); continue }
          const cur = db.prepare('SELECT updated_at FROM items WHERE scope = ? AND id = ?').get(c.scope, c.id)
          if (cur && cur.updated_at >= c.updated_at) { skipped.push({ id: c.id, reason: 'older' }); continue }
          if (!cur && !c.deleted) {
            const n = db.prepare('SELECT COUNT(*) AS n FROM items WHERE scope = ? AND kind = ? AND deleted = 0').get(c.scope, c.kind).n
            if (n >= KINDS[c.kind].maxCount) { skipped.push({ id: c.id, reason: 'limit reached' }); continue }
          }
          const data = c.deleted ? '{}' : JSON.stringify(c.data) // deleted items keep only a tombstone
          db.prepare(`INSERT INTO items (scope, id, kind, data, updated_at, deleted, seq, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(scope, id) DO UPDATE SET kind = excluded.kind, data = excluded.data, updated_at = excluded.updated_at,
            deleted = excluded.deleted, seq = excluded.seq, updated_by = excluded.updated_by`)
            .run(c.scope, c.id, c.kind, data, c.updated_at, c.deleted ? 1 : 0, store.nextSeq(), user.id)
          applied.push(c.id)
        }
      })
      return { applied, skipped }
    },

    pull(user, cursors = {}) {
      const scopes = households.scopes(user.id)
      const changes = [], next = {}
      let more = false
      for (const scope of scopes) {
        const since = Number.isInteger(cursors[scope]) ? cursors[scope] : 0
        const rows = db.prepare('SELECT id, kind, data, updated_at, deleted, seq, updated_by FROM items WHERE scope = ? AND seq > ? ORDER BY seq LIMIT ?').all(scope, since, PAGE + 1)
        if (rows.length > PAGE) { more = true; rows.length = PAGE }
        next[scope] = rows.length ? rows[rows.length - 1].seq : since
        for (const r of rows) changes.push({ scope, id: r.id, kind: r.kind, data: r.deleted ? null : JSON.parse(r.data), updated_at: r.updated_at, deleted: !!r.deleted, by: r.updated_by })
      }
      // scopes the phone had but lost (left or removed from a family): it should drop that local data
      const gone = Object.keys(cursors).filter((s) => !scopes.includes(s))
      return { changes, cursors: next, more, gone }
    },
  }
}
