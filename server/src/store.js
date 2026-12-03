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
      -- Gemini models out of their free daily allowance, and when it comes back (kept across restarts)
      CREATE TABLE IF NOT EXISTS model_quota (model TEXT PRIMARY KEY, until INTEGER NOT NULL);
    `)
    this.db.exec('PRAGMA foreign_keys = ON')
    this.db.exec(`
      -- accounts: open sign-up with a 6-digit email code, opaque session tokens (only their hash is stored)
      CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, created_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS login_codes (email TEXT PRIMARY KEY, code_hash TEXT NOT NULL, expires_at INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS login_requests (key TEXT NOT NULL, at INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS login_requests_key ON login_requests (key, at);
      CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        device TEXT, created_at INTEGER NOT NULL, last_used INTEGER NOT NULL, expires_at INTEGER NOT NULL);
      -- family groups: members share recipes, collections and one shopping list
      CREATE TABLE IF NOT EXISTS households (id TEXT PRIMARY KEY, name TEXT NOT NULL, owner_id TEXT NOT NULL REFERENCES users(id), created_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS members (household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role TEXT NOT NULL, joined_at INTEGER NOT NULL, PRIMARY KEY (household_id, user_id));
      CREATE TABLE IF NOT EXISTS invites (code TEXT PRIMARY KEY, household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
        created_by TEXT NOT NULL, expires_at INTEGER NOT NULL, uses_left INTEGER NOT NULL);
      -- everything the phone syncs. scope is 'u:<user id>' (private) or 'h:<household id>' (shared)
      CREATE TABLE IF NOT EXISTS items (scope TEXT NOT NULL, id TEXT NOT NULL, kind TEXT NOT NULL, data TEXT NOT NULL, updated_at INTEGER NOT NULL,
        deleted INTEGER NOT NULL DEFAULT 0, seq INTEGER NOT NULL, updated_by TEXT, PRIMARY KEY (scope, id));
      CREATE INDEX IF NOT EXISTS items_scope_seq ON items (scope, seq);
      CREATE TABLE IF NOT EXISTS counters (name TEXT PRIMARY KEY, value INTEGER NOT NULL);
      INSERT OR IGNORE INTO counters (name, value) VALUES ('seq', 0);
    `)
  }

  /** Run fn inside one write transaction (SQLite serialises writers, so this is atomic). */
  tx(fn) {
    this.db.exec('BEGIN IMMEDIATE')
    try { const r = fn(); this.db.exec('COMMIT'); return r } catch (e) { try { this.db.exec('ROLLBACK') } catch {} throw e }
  }
  nextSeq() { return this.db.prepare("UPDATE counters SET value = value + 1 WHERE name = 'seq' RETURNING value").get().value }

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
  spentModels(now = Date.now()) {
    this.db.prepare('DELETE FROM model_quota WHERE until <= ?').run(now)
    return new Map(this.db.prepare('SELECT model, until FROM model_quota').all().map((r) => [r.model, r.until]))
  }
  markModelSpent(model, until) { this.db.prepare('INSERT OR REPLACE INTO model_quota (model, until) VALUES (?, ?)').run(model, until) }
  close() { this.db.close() }
}
