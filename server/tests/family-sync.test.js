import test from 'node:test'
import assert from 'node:assert/strict'
import { H, makeApp, uid } from './helpers.js'

const req = (app, method, url, payload, headers) => app.inject({ method, url, payload, headers })
const push = (t, who, changes) => req(t.app, 'POST', '/v1/sync/push', { changes }, H(who))
const pull = (t, who, cursors = {}) => req(t.app, 'POST', '/v1/sync/pull', { cursors }, H(who))
const recipe = (id, scope, updated_at, data = { title: id }) => ({ id, scope, kind: 'recipe', data, updated_at })

async function family(t, owner = 'boss', ...others) {
  const fam = (await req(t.app, 'POST', '/v1/households', { name: 'Home' }, H(owner))).json()
  for (const o of others) {
    const { code } = (await req(t.app, 'POST', `/v1/households/${fam.id}/invite`, null, H(owner))).json()
    assert.equal((await req(t.app, 'POST', '/v1/households/join', { code: code.toLowerCase() }, H(o))).statusCode, 200)
  }
  return fam
}

test('a family shares its shopping list and recipes; private items stay private', async () => {
  const t = await makeApp()
  const fam = await family(t, 'boss', 'wife')
  await push(t, 'boss', [{ id: 's1', scope: fam.scope, kind: 'shop_item', data: { name: 'Onions', qty: 400, unit: 'g' }, updated_at: 10 }])
  await push(t, 'boss', [recipe('secret', `u:${uid('boss')}`, 10)])
  const w = (await pull(t, 'wife')).json()
  assert.deepEqual(w.changes.map((c) => c.id), ['s1'])
  assert.equal(w.changes[0].data.name, 'Onions')
  assert.equal(w.changes[0].by, uid('boss'))
  // the wife can tick it off, and the change comes back to the boss
  await push(t, 'wife', [{ id: 's1', scope: fam.scope, kind: 'shop_item', data: { name: 'Onions', qty: 400, unit: 'g', done: true }, updated_at: 20 }])
  const b = (await pull(t, 'boss')).json()
  assert.equal(b.changes.find((c) => c.id === 's1').data.done, true)
  await t.close()
})

test('nobody can read or write a scope they do not belong to', async () => {
  const t = await makeApp()
  const fam = await family(t, 'boss')
  const r = (await push(t, 'stranger', [recipe('x', fam.scope, 5), recipe('y', `u:${uid('boss')}`, 5)])).json()
  assert.deepEqual(r.applied, [])
  assert.deepEqual(r.skipped.map((s) => s.reason), ['not your scope', 'not your scope'])
  await push(t, 'boss', [recipe('mine', fam.scope, 5)])
  const s = (await pull(t, 'stranger', { [fam.scope]: 0, [`u:${uid('boss')}`]: 0 })).json()
  assert.deepEqual(s.changes, [])
  assert.deepEqual(s.gone.sort(), [fam.scope, `u:${uid('boss')}`].sort())
  await t.close()
})

test('newest edit wins, older edits are ignored, deletes leave a tombstone', async () => {
  const t = await makeApp()
  const me = `u:${uid('boss')}`
  await push(t, 'boss', [recipe('r', me, 100, { v: 'new' })])
  const old = (await push(t, 'boss', [recipe('r', me, 50, { v: 'old' })])).json()
  assert.deepEqual(old.skipped, [{ id: 'r', reason: 'older' }])
  assert.equal((await push(t, 'boss', [{ id: 'r', scope: me, kind: 'recipe', deleted: true, updated_at: 200 }])).json().applied[0], 'r')
  const c = (await pull(t, 'boss')).json().changes.find((x) => x.id === 'r')
  assert.deepEqual([c.deleted, c.data], [true, null])
  await t.close()
})

test('cursors: only new changes come down, and a late joiner still gets the family’s old items', async () => {
  const t = await makeApp()
  const fam = await family(t, 'boss')
  await push(t, 'boss', [recipe('old1', fam.scope, 1), recipe('old2', fam.scope, 2)])
  const first = (await pull(t, 'boss')).json()
  assert.equal(first.changes.length, 2)
  assert.deepEqual((await pull(t, 'boss', first.cursors)).json().changes, [])
  await push(t, 'boss', [recipe('new', fam.scope, 3)])
  assert.deepEqual((await pull(t, 'boss', first.cursors)).json().changes.map((c) => c.id), ['new'])
  // sister joins a week later with no cursor for the family: she receives everything
  const { code } = (await req(t.app, 'POST', `/v1/households/${fam.id}/invite`, null, H('boss'))).json()
  await req(t.app, 'POST', '/v1/households/join', { code }, H('sister'))
  const s = (await pull(t, 'sister', { [`u:${uid('sister')}`]: 0 })).json()
  assert.deepEqual(s.changes.map((c) => c.id).sort(), ['new', 'old1', 'old2'])
  await t.close()
})

test('bad changes are refused one by one, not the whole batch', async () => {
  const t = await makeApp()
  const me = `u:${uid('boss')}`
  const fam = await family(t, 'boss')
  const r = (await push(t, 'boss', [
    recipe('ok', me, 1),
    { id: 'bad id!', scope: me, kind: 'recipe', data: {}, updated_at: 1 },
    { id: 'k', scope: me, kind: 'weird', data: {}, updated_at: 1 },
    { id: 'f', scope: me, kind: 'recipe', data: {}, updated_at: Date.now() + 3600000 },
    { id: 'big', scope: me, kind: 'shop_item', data: { x: 'y'.repeat(3000) }, updated_at: 1 },
    { id: 'set', scope: fam.scope, kind: 'setting', data: {}, updated_at: 1 },
    { id: 'nodata', scope: me, kind: 'recipe', updated_at: 1 },
  ])).json()
  assert.deepEqual(r.applied, ['ok'])
  assert.deepEqual(r.skipped.map((s) => s.reason), ['bad id', 'unknown kind', 'bad updated_at', 'too big', 'this kind cannot be shared', 'data must be an object'])
  await t.close()
})

test('families: owner-only actions, invite codes expire or run out, leaving hands over or deletes', async () => {
  const t = await makeApp()
  const fam = await family(t, 'boss', 'wife')
  assert.equal((await req(t.app, 'PATCH', `/v1/households/${fam.id}`, { name: 'Nope' }, H('wife'))).json().error.code, 'owner_only')
  assert.equal((await req(t.app, 'PATCH', `/v1/households/${fam.id}`, { name: 'Our Home' }, H('boss'))).json().name, 'Our Home')
  assert.equal((await req(t.app, 'POST', '/v1/households/join', { code: 'ZZZZZZZZ' }, H('x'))).json().error.code, 'invite_invalid')
  const { code } = (await req(t.app, 'POST', `/v1/households/${fam.id}/invite`, null, H('wife'))).json() // members can invite
  for (const p of ['a1', 'a2', 'a3', 'a4', 'a5']) assert.equal((await req(t.app, 'POST', '/v1/households/join', { code }, H(p))).statusCode, 200, p)
  assert.equal((await req(t.app, 'POST', '/v1/households/join', { code }, H('a6'))).json().error.code, 'invite_invalid') // 5 uses
  assert.equal((await req(t.app, 'DELETE', `/v1/households/${fam.id}/members/${uid('a1')}`, null, H('boss'))).json().members.length, 6)
  // owner leaves: the longest member (wife) becomes owner
  await req(t.app, 'POST', `/v1/households/${fam.id}/leave`, null, H('boss'))
  const w = (await req(t.app, 'GET', '/v1/households', null, H('wife'))).json().households[0]
  assert.equal(w.members.find((m) => m.email === 'wife@example.com').role, 'owner')
  // last one out deletes the family and its shared items
  const solo = await family(t, 'solo')
  await push(t, 'solo', [recipe('r', solo.scope, 1)])
  await req(t.app, 'POST', `/v1/households/${solo.id}/leave`, null, H('solo'))
  assert.equal(t.store.db.prepare('SELECT COUNT(*) AS n FROM items WHERE scope = ?').get(solo.scope).n, 0)
  await t.close()
})

test('invite codes expire after a week', async () => {
  const t = await makeApp()
  const { createHouseholds } = await import('../src/households.js')
  const h = createHouseholds({ store: t.store })
  const fam = h.create(uid('boss'), 'Home')
  const now = Date.now()
  const { code } = h.invite(uid('boss'), fam.id, now)
  assert.throws(() => h.join(uid('late'), code, now + 8 * 86400000), { code: 'invite_invalid' })
  await t.close()
})

test('limits: at most 5 families per person', async () => {
  const t = await makeApp()
  for (let i = 0; i < 5; i++) assert.equal((await req(t.app, 'POST', '/v1/households', { name: `F${i}` }, H('busy'))).statusCode, 200)
  assert.equal((await req(t.app, 'POST', '/v1/households', { name: 'F6' }, H('busy'))).json().error.code, 'too_many_households')
  await t.close()
})
