import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

const day = (d = new Date()) => d.toISOString().slice(0, 10)

/** Shared recipe cache + daily quotas. SQLite is plenty: a few thousand small rows. */
export class Store {
  constructor(path = ':memory:') {
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
    this.db = new DatabaseSync(path)
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS cache (key TEXT PRIMARY KEY, recipe TEXT NOT NULL, created_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS usage (device TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (device, day));
      CREATE TABLE IF NOT EXISTS global_usage (day TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0);
    `)
  }

  getCache(key, maxAgeDays, now = Date.now()) {
    const row = this.db.prepare('SELECT recipe, created_at FROM cache WHERE key = ?').get(key)
    if (!row) return null
    if (now - row.created_at > maxAgeDays * 86400000) { this.db.prepare('DELETE FROM cache WHERE key = ?').run(key); return null }
    return JSON.parse(row.recipe)
  }
  putCache(key, recipe, now = Date.now()) {
    this.db.prepare('INSERT OR REPLACE INTO cache (key, recipe, created_at) VALUES (?, ?, ?)').run(key, JSON.stringify(recipe), now)
  }

  /** Reserve one fresh recipe for this phone. Returns { ok, reason?, remaining }. Atomic, so two taps cannot both squeeze in. */
  reserve(device, deviceLimit, globalLimit, d = day()) {
    this.db.exec('BEGIN IMMEDIATE')
    try {
      const g = this.db.prepare('SELECT n FROM global_usage WHERE day = ?').get(d)?.n ?? 0
      const u = this.db.prepare('SELECT n FROM usage WHERE device = ? AND day = ?').get(device, d)?.n ?? 0
      if (u >= deviceLimit) { this.db.exec('ROLLBACK'); return { ok: false, reason: 'device', remaining: 0 } }
      if (g >= globalLimit) { this.db.exec('ROLLBACK'); return { ok: false, reason: 'global', remaining: Math.max(0, deviceLimit - u) } }
      this.db.prepare('INSERT INTO usage (device, day, n) VALUES (?, ?, 1) ON CONFLICT(device, day) DO UPDATE SET n = n + 1').run(device, d)
      this.db.prepare('INSERT INTO global_usage (day, n) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET n = n + 1').run(d)
      this.db.exec('COMMIT')
      return { ok: true, remaining: deviceLimit - u - 1 }
    } catch (e) { try { this.db.exec('ROLLBACK') } catch {} throw e }
  }
  /** Give the slot back when we failed before using the LLM (bad link etc.). */
  refund(device, d = day()) {
    this.db.prepare('UPDATE usage SET n = MAX(0, n - 1) WHERE device = ? AND day = ?').run(device, d)
    this.db.prepare('UPDATE global_usage SET n = MAX(0, n - 1) WHERE day = ?').run(d)
  }
  remaining(device, deviceLimit, d = day()) {
    return Math.max(0, deviceLimit - (this.db.prepare('SELECT n FROM usage WHERE device = ? AND day = ?').get(device, d)?.n ?? 0))
  }
  close() { this.db.close() }
}
