import { randomInt, randomUUID } from 'node:crypto'
import { HttpError } from './errors.js'

const INVITE_DAYS = 7
const INVITE_USES = 5
const MAX_MEMBERSHIPS = 5
const MAX_MEMBERS = 20
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no 0/O/1/I, easy to read out loud

const cleanName = (n) => {
  const s = String(n || '').trim().replace(/\s+/g, ' ')
  if (s.length < 1 || s.length > 40) throw new HttpError(400, 'bad_name', 'Give the family a name (up to 40 characters).')
  return s
}

/** Family groups. Members share recipes, collections and one shopping list. */
export function createHouseholds({ store }) {
  const db = store.db
  const member = (hid, uid) => db.prepare('SELECT role FROM members WHERE household_id = ? AND user_id = ?').get(hid, uid)
  const mustBeMember = (hid, uid) => { const m = member(hid, uid); if (!m) throw new HttpError(404, 'no_household', 'That family does not exist or you are not in it.'); return m }
  const mustBeOwner = (hid, uid) => { if (mustBeMember(hid, uid).role !== 'owner') throw new HttpError(403, 'owner_only', 'Only the person who made the family can do that.') }
  const memberships = (uid) => db.prepare('SELECT COUNT(*) AS n FROM members WHERE user_id = ?').get(uid).n

  function view(hid) {
    const h = db.prepare('SELECT id, name, owner_id FROM households WHERE id = ?').get(hid)
    const members = db.prepare('SELECT u.id, u.email, m.role FROM members m JOIN users u ON u.id = m.user_id WHERE m.household_id = ? ORDER BY m.joined_at').all(hid)
    return { id: h.id, name: h.name, scope: `h:${h.id}`, members: members.map((m) => ({ id: m.id, email: m.email, role: m.role })) }
  }

  return {
    /** Every scope this user can read and write: their own, plus each family's. */
    scopes(uid) {
      return [`u:${uid}`, ...db.prepare('SELECT household_id FROM members WHERE user_id = ?').all(uid).map((r) => `h:${r.household_id}`)]
    },

    list(uid) {
      return db.prepare('SELECT household_id FROM members WHERE user_id = ? ORDER BY joined_at').all(uid).map((r) => view(r.household_id))
    },

    create(uid, name, now = Date.now()) {
      const n = cleanName(name)
      if (memberships(uid) >= MAX_MEMBERSHIPS) throw new HttpError(400, 'too_many_households', `You can be in at most ${MAX_MEMBERSHIPS} families.`)
      const id = randomUUID()
      store.tx(() => {
        db.prepare('INSERT INTO households (id, name, owner_id, created_at) VALUES (?, ?, ?, ?)').run(id, n, uid, now)
        db.prepare("INSERT INTO members (household_id, user_id, role, joined_at) VALUES (?, ?, 'owner', ?)").run(id, uid, now)
      })
      return view(id)
    },

    rename(uid, hid, name) { mustBeOwner(hid, uid); db.prepare('UPDATE households SET name = ? WHERE id = ?').run(cleanName(name), hid); return view(hid) },

    /** Any member can invite. The code is short enough to read out, lasts a week, and works 5 times. */
    invite(uid, hid, now = Date.now()) {
      mustBeMember(hid, uid)
      let code
      do { code = Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('') } while (db.prepare('SELECT 1 FROM invites WHERE code = ?').get(code))
      db.prepare('DELETE FROM invites WHERE expires_at < ?').run(now)
      db.prepare('INSERT INTO invites (code, household_id, created_by, expires_at, uses_left) VALUES (?, ?, ?, ?, ?)').run(code, hid, uid, now + INVITE_DAYS * 86400000, INVITE_USES)
      return { code, expires_at: now + INVITE_DAYS * 86400000, uses: INVITE_USES }
    },

    join(uid, code, now = Date.now()) {
      const c = String(code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
      return store.tx(() => {
        const inv = db.prepare('SELECT household_id, expires_at, uses_left FROM invites WHERE code = ?').get(c)
        if (!inv || inv.expires_at < now || inv.uses_left < 1) throw new HttpError(400, 'invite_invalid', 'That invite code is wrong or has expired.')
        if (member(inv.household_id, uid)) return view(inv.household_id)
        if (memberships(uid) >= MAX_MEMBERSHIPS) throw new HttpError(400, 'too_many_households', `You can be in at most ${MAX_MEMBERSHIPS} families.`)
        if (db.prepare('SELECT COUNT(*) AS n FROM members WHERE household_id = ?').get(inv.household_id).n >= MAX_MEMBERS) throw new HttpError(400, 'household_full', 'That family is full.')
        db.prepare("INSERT INTO members (household_id, user_id, role, joined_at) VALUES (?, ?, 'member', ?)").run(inv.household_id, uid, now)
        db.prepare('UPDATE invites SET uses_left = uses_left - 1 WHERE code = ?').run(c)
        return view(inv.household_id)
      })
    },

    /** Leaving as the owner hands the family to the longest member; the last person out deletes it and its shared items. */
    leave(uid, hid) {
      mustBeMember(hid, uid)
      store.tx(() => {
        const h = db.prepare('SELECT owner_id FROM households WHERE id = ?').get(hid)
        db.prepare('DELETE FROM members WHERE household_id = ? AND user_id = ?').run(hid, uid)
        const heir = db.prepare('SELECT user_id FROM members WHERE household_id = ? ORDER BY joined_at LIMIT 1').get(hid)
        if (!heir) {
          db.prepare('DELETE FROM items WHERE scope = ?').run(`h:${hid}`)
          db.prepare('DELETE FROM households WHERE id = ?').run(hid)
        } else if (h.owner_id === uid) {
          db.prepare('UPDATE households SET owner_id = ? WHERE id = ?').run(heir.user_id, hid)
          db.prepare("UPDATE members SET role = 'owner' WHERE household_id = ? AND user_id = ?").run(hid, heir.user_id)
        }
      })
      return { ok: true }
    },

    remove(uid, hid, memberId) {
      mustBeOwner(hid, uid)
      if (memberId === uid) throw new HttpError(400, 'cannot_remove_self', 'Use leave to remove yourself.')
      if (!member(hid, memberId)) throw new HttpError(404, 'no_member', 'That person is not in this family.')
      db.prepare('DELETE FROM members WHERE household_id = ? AND user_id = ?').run(hid, memberId)
      return view(hid)
    },
  }
}
