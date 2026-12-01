// Reading an Instagram reel's caption without anyone pasting it.
// Instagram publishes a public "embed" page for every public post (the one websites use to show a reel). It carries
// the caption text and the cover picture, but never the video, and it only works for public posts. We fetch only
// fixed instagram.com addresses built from the reel's code, so a link can never point this at anything else.
import { HttpError } from './errors.js'

const CODE_RE = /^[A-Za-z0-9_-]{5,40}$/
const UA = 'Mozilla/5.0 (compatible; YumYum/1.0; +https://github.com/worstpoetGIT/yum-yum)'

/** The reel's code from /reel/X, /reels/X, /p/X or /tv/X, or null (share links have no code until resolved). */
export function reelCode(url) {
  const m = new URL(url).pathname.match(/^\/(?:reel|reels|p|tv)\/([^/]+)/)
  return m && CODE_RE.test(m[1]) ? m[1] : null
}

async function get(url, fetchImpl, opts = {}) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), 10000)
  try { return await fetchImpl(url, { headers: { 'user-agent': UA, 'accept-language': 'en' }, signal: ctrl.signal, ...opts }) }
  catch { throw new HttpError(502, 'instagram_unreachable', 'Instagram did not answer. Try again in a moment.') }
  finally { clearTimeout(t) }
}

/** instagram.com/share/... links redirect to the reel: follow that one hop (only to instagram.com) to learn its code. */
export async function resolveReel(url, fetchImpl = fetch) {
  const direct = reelCode(url)
  if (direct) return direct
  const m = new URL(url).pathname.match(/^\/share\/(?:reel\/)?([A-Za-z0-9_-]{4,40})\/?$/)
  if (!m) throw new HttpError(400, 'bad_url', 'That Instagram link is not a reel or post.')
  const res = await get(`https://www.instagram.com/share/${m[1]}`, fetchImpl, { redirect: 'manual' })
  const loc = res.headers?.get?.('location')
  let code = null
  try { const to = new URL(loc, 'https://www.instagram.com'); if (/(^|\.)instagram\.com$/.test(to.hostname)) code = reelCode(to.href) } catch {}
  if (!code) throw new HttpError(422, 'instagram_private', 'I could not open that reel. It may be private or deleted.')
  return code
}

const decode = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')

/** Pulls the caption out of the embed page's HTML: { author, caption } (caption '' when the post has none). */
export function captionFromEmbed(html) {
  const block = html.match(/<div class="Caption"[^>]*>([\s\S]*?)<div class="CaptionComments"/) || html.match(/<div class="Caption"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/)
  if (!block) return null
  const author = (block[1].match(/class="CaptionUsername"[^>]*>([^<]*)</) || [])[1] || ''
  let text = block[1].replace(/<a[^>]*class="CaptionUsername"[^>]*>[^<]*<\/a>/, '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '')
  text = decode(text).replace(/View all [\d,]+ comments?/i, '').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim()
  return { author: decode(author).trim(), caption: text }
}

export async function fetchReelCaption(code, fetchImpl = fetch) {
  const res = await get(`https://www.instagram.com/reel/${code}/embed/captioned/`, fetchImpl)
  if (res.status === 404) throw new HttpError(422, 'instagram_private', 'I could not open that reel. It may be private or deleted.')
  if (!res.ok) throw new HttpError(502, 'instagram_unreachable', 'Instagram did not answer. Try again in a moment.')
  const html = (await res.text()).slice(0, 2_000_000)
  const found = captionFromEmbed(html)
  if (!found) throw new HttpError(422, 'needs_caption', 'Instagram would not show me this reel’s caption. Paste it here and I’ll read it.')
  return found
}

/** Does this caption actually hold a recipe, or is it just a title and hashtags? */
export function captionHasRecipe(caption) {
  const words = caption.replace(/#\S+/g, '').replace(/@\S+/g, '').trim()
  if (words.length < 80) return false
  const signs = (words.match(/\d|\b(tsp|tbsp|cups?|grams?|g|kg|ml|litres?|pinch|teaspoon|tablespoon|ingredients?|method|recipe|add|cook|fry|boil|mix|marinate|grind|roast|saute|sauté)\b/gi) || []).length
  return signs >= 4
}
