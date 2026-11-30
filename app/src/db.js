// The phone's own copy of everything (IndexedDB). Items look exactly like the server's sync items plus a `dirty` flag
// (1 = changed here and not yet sent). Recipes open instantly and offline from here.
const NAME = 'yumyum', VERSION = 1
let opening = null

function open() {
  return (opening ||= new Promise((resolve, reject) => {
    const r = indexedDB.open(NAME, VERSION)
    r.onupgradeneeded = () => {
      const d = r.result
      const items = d.createObjectStore('items', { keyPath: ['scope', 'id'] })
      items.createIndex('dirty', 'dirty')
      d.createObjectStore('meta')
    }
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  }))
}
const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error) })
async function store(name, mode = 'readonly') { return (await open()).transaction(name, mode).objectStore(name) }

export const db = {
  async all() { return req((await store('items')).getAll()) },
  async get(scope, id) { return req((await store('items')).get([scope, id])) },
  async put(item) { return req((await store('items', 'readwrite')).put(item)) },
  async remove(scope, id) { return req((await store('items', 'readwrite')).delete([scope, id])) },
  async dirty() { return req((await store('items')).index('dirty').getAll(1)) },
  async meta(key) { return req((await store('meta')).get(key)) },
  async setMeta(key, value) { return req((await store('meta', 'readwrite')).put(value, key)) },
  async clear() {
    const d = await open()
    await Promise.all(['items', 'meta'].map((n) => req(d.transaction(n, 'readwrite').objectStore(n).clear())))
  },
}
