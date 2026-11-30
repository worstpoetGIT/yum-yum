import { HttpError } from './errors.js'
import { assertPublicHost } from './urls.js'

const MAX_BYTES = 2_000_000
const MAX_TEXT = 40_000
const UA = 'YumYumRecipeReader/0.1 (reads a recipe page you asked for)'

function decodeEntities(s) {
  return s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(Number(n), 0x10ffff)))
}

/** Many recipe sites publish the whole recipe as schema.org JSON-LD. If present it is the most accurate source. */
export function extractJsonLdRecipe(html) {
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  let m
  while ((m = re.exec(html))) {
    try {
      const found = findRecipe(JSON.parse(m[1].trim()))
      if (found) return found
    } catch { /* some sites ship broken JSON-LD; ignore */ }
  }
  return null
}
function findRecipe(node) {
  if (!node || typeof node !== 'object') return null
  if (Array.isArray(node)) { for (const n of node) { const r = findRecipe(n); if (r) return r } return null }
  const t = node['@type']
  if (t === 'Recipe' || (Array.isArray(t) && t.includes('Recipe'))) return node
  return findRecipe(node['@graph'])
}

export function htmlToText(html) {
  const title = decodeEntities((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '').trim()
  const body = html.replace(/<(script|style|noscript|svg|nav|footer|header|form)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>|<\/(p|div|li|h\d|tr)>/gi, '\n').replace(/<[^>]+>/g, ' ')
  const text = decodeEntities(body).split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n')
  return { title, text: text.slice(0, MAX_TEXT) }
}

async function readCapped(res) {
  const reader = res.body.getReader()
  const chunks = []
  let n = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    n += value.length
    if (n > MAX_BYTES) { reader.cancel().catch(() => {}); break }
    chunks.push(value)
  }
  return Buffer.concat(chunks).toString('utf8')
}

/** Fetch an ordinary public recipe page. `fetchImpl` and `lookup` are injectable for tests. */
export async function fetchPage(url, { fetchImpl = fetch, lookup } = {}) {
  const u = new URL(url)
  await assertPublicHost(u.hostname, lookup)
  let res
  try {
    res = await fetchImpl(url, { redirect: 'follow', signal: AbortSignal.timeout(15000), headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml' } })
  } catch { throw new HttpError(422, 'unreachable', 'I could not open that link.') }
  if (!res.ok) throw new HttpError(422, 'unreachable', `That page answered with an error (${res.status}).`)
  const ct = res.headers.get('content-type') || ''
  if (!/text\/html|application\/xhtml/i.test(ct)) throw new HttpError(422, 'not_a_page', 'That link is not a web page I can read.')
  const html = await readCapped(res)
  const jsonld = extractJsonLdRecipe(html)
  const { title, text } = htmlToText(html)
  return { title, text, jsonld }
}
