import { createHash, createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto'
import { HttpError } from './errors.js'

const CODE_TTL = 10 * 60 * 1000
const MAX_ATTEMPTS = 5
const DAY = 86400000
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/

const sha = (s) => createHash('sha256').update(s).digest('hex')

export function normEmail(e) {
  const s = String(e || '').trim().toLowerCase()
  if (s.length > 254 || !EMAIL_RE.test(s)) throw new HttpError(400, 'bad_email', 'That email address does not look right.')
  return s
}

/**
 * Login with a 6-digit code sent by email. Anyone can sign up; limits stop abuse:
 * 3 codes per email per 15 minutes, 10 per IP per hour, 5 guesses per code, codes live 10 minutes.
 */
export function createAuth({ store, mailer, config }) {
  const db = store.db
  const codeHash = (email, code) => createHmac('sha256', config.codeSecret).update(`${email}:${code}`).digest('hex')

  function limited(key, max, windowMs, now) {
    db.prepare('DELETE FROM login_requests WHERE at < ?').run(now - DAY)
    const n = db.prepare('SELECT COUNT(*) AS n FROM login_requests WHERE key = ? AND at > ?').get(key, now - windowMs).n
    if (n >= max) return true
    db.prepare('INSERT INTO login_requests (key, at) VALUES (?, ?)').run(key, now)
    return false
  }

  /** Create (or find) the user and open a session. Used by verify, and by tests. */
  function openSession(email, device, now = Date.now()) {
    return store.tx(() => {
      let user = db.prepare('SELECT id, email FROM users WHERE email = ?').get(email)
      const created = !user
      if (!user) { user = { id: randomUUID(), email }; db.prepare('INSERT INTO users (id, email, created_at) VALUES (?, ?, ?)').run(user.id, email, now) }
      const token = randomBytes(32).toString('base64url')
      db.prepare('INSERT INTO sessions (token_hash, user_id, device, created_at, last_used, expires_at) VALUES (?, ?, ?, ?, ?, ?)')
        .run(sha(token), user.id, String(device || '').slice(0, 80), now, now, now + config.sessionDays * DAY)
      return { token, user: { id: user.id, email: user.email }, created }
    })
  }

  return {
    openSession,

    async requestCode({ email, ip, now = Date.now() }) {
      const e = normEmail(email)
      if (!mailer) throw new HttpError(503, 'mail_not_configured', 'Sign-in emails are not switched on yet.')
      if (limited(`ip:${ip}`, 10, 3600000, now)) throw new HttpError(429, 'too_many_codes', 'Too many sign-in attempts. Try again in an hour.')
      if (limited(`email:${e}`, 3, 15 * 60000, now)) throw new HttpError(429, 'too_many_codes', 'We already sent a few codes. Check your email or try again in 15 minutes.')
      const code = String(randomInt(0, 1000000)).padStart(6, '0')
      db.prepare('INSERT INTO login_codes (email, code_hash, expires_at, attempts) VALUES (?, ?, ?, 0) ON CONFLICT(email) DO UPDATE SET code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0')
        .run(e, codeHash(e, code), now + CODE_TTL)
      try { await mailer.sendCode(e, code) } catch (err) {
        console.error('mail failed', err?.message)
        throw new HttpError(502, 'mail_failed', 'The sign-in email could not be sent. Try again.')
      }
      return { ok: true } // same answer whether the account exists or not
    },

    verifyCode({ email, code, device, now = Date.now() }) {
      const e = normEmail(email)
      const c = String(code || '').replace(/\s/g, '')
      const row = db.prepare('SELECT code_hash, expires_at, attempts FROM login_codes WHERE email = ?').get(e)
      if (!row || row.expires_at < now) throw new HttpError(400, 'code_invalid', 'That code is wrong or has expired. Ask for a new one.')
      if (row.attempts >= MAX_ATTEMPTS) {
        db.prepare('DELETE FROM login_codes WHERE email = ?').run(e)
        throw new HttpError(429, 'too_many_attempts', 'Too many wrong codes. Ask for a new one.')
      }
      const want = Buffer.from(row.code_hash, 'hex'), got = Buffer.from(codeHash(e, c), 'hex')
      if (!/^\d{6}$/.test(c) || !timingSafeEqual(want, got)) {
        db.prepare('UPDATE login_codes SET attempts = attempts + 1 WHERE email = ?').run(e)
        throw new HttpError(400, 'code_invalid', 'That code is wrong or has expired. Ask for a new one.')
      }
      db.prepare('DELETE FROM login_codes WHERE email = ?').run(e)
      return openSession(e, device, now)
    },

    /** Bearer token -> user. Sessions slide: each day of use pushes the expiry forward. */
    authenticate(header, now = Date.now()) {
      const m = /^Bearer ([A-Za-z0-9_-]{20,100})$/.exec(String(header || ''))
      if (!m) throw new HttpError(401, 'signed_out', 'Please sign in.')
      const h = sha(m[1])
      const row = db.prepare('SELECT s.user_id, s.expires_at, s.last_used, u.email FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?').get(h)
      if (!row || row.expires_at < now) {
        if (row) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(h)
        throw new HttpError(401, 'signed_out', 'Please sign in.')
      }
      if (now - row.last_used > DAY) db.prepare('UPDATE sessions SET last_used = ?, expires_at = ? WHERE token_hash = ?').run(now, now + config.sessionDays * DAY, h)
      return { id: row.user_id, email: row.email, tokenHash: h }
    },

    logout(user) { db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(user.tokenHash) },

    /** Delete the account and everything private to it. Families it owns pass to the longest member, or are deleted if empty. */
    deleteAccount(user, confirm) {
      if (normEmail(confirm) !== user.email) throw new HttpError(400, 'confirm_mismatch', 'Type your email address to confirm.')
      store.tx(() => {
        for (const h of db.prepare('SELECT id FROM households WHERE owner_id = ?').all(user.id)) {
          const heir = db.prepare('SELECT user_id FROM members WHERE household_id = ? AND user_id <> ? ORDER BY joined_at LIMIT 1').get(h.id, user.id)
          if (heir) {
            db.prepare('UPDATE households SET owner_id = ? WHERE id = ?').run(heir.user_id, h.id)
            db.prepare("UPDATE members SET role = 'owner' WHERE household_id = ? AND user_id = ?").run(h.id, heir.user_id)
          } else {
            db.prepare('DELETE FROM items WHERE scope = ?').run(`h:${h.id}`)
            db.prepare('DELETE FROM households WHERE id = ?').run(h.id)
          }
        }
        db.prepare('DELETE FROM items WHERE scope = ?').run(`u:${user.id}`)
        db.prepare('DELETE FROM usage WHERE device = ?').run(user.id)
        db.prepare('DELETE FROM users WHERE id = ?').run(user.id) // sessions + memberships cascade
      })
      return { ok: true }
    },
  }
}
