import dns from 'node:dns/promises'
import net from 'node:net'
import { HttpError } from './errors.js'

const YT_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be'])
const IG_HOSTS = new Set(['instagram.com', 'www.instagram.com', 'instagr.am'])
const ID_RE = /^[A-Za-z0-9_-]{11}$/

/** Turns whatever the person pasted into { type, canonical, id? }. Throws a friendly error for junk. */
export function classifyUrl(input) {
  let u
  try { u = new URL(String(input).trim()) } catch { throw new HttpError(400, 'bad_url', 'That does not look like a link.') }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new HttpError(400, 'bad_url', 'Only web links can be read.')
  const host = u.hostname.toLowerCase()
  if (YT_HOSTS.has(host)) {
    let id = null
    if (host === 'youtu.be') id = u.pathname.slice(1).split('/')[0]
    else if (u.pathname === '/watch') id = u.searchParams.get('v')
    // a clip link names only the clip, never the video, and Google's reader can't open clip pages (tested 2026-12-03)
    else if (u.pathname.startsWith('/clip/')) throw new HttpError(422, 'youtube_clip', 'YouTube clips can’t be read, only whole videos. Open the clip, tap the video’s title under it, and share that video instead.')
    else {
      const m = u.pathname.match(/^\/(shorts|embed|live)\/([^/]+)/)
      if (m) id = m[2]
    }
    if (!id || !ID_RE.test(id)) throw new HttpError(400, 'bad_url', 'That YouTube link has no video in it.')
    return { type: 'youtube', id, canonical: `https://www.youtube.com/watch?v=${id}` }
  }
  if (IG_HOSTS.has(host)) return { type: 'instagram', canonical: `${u.origin}${u.pathname}` }
  u.hash = ''
  return { type: 'web', canonical: u.toString() }
}

const PRIVATE_V4 = [/^10\./, /^127\./, /^169\.254\./, /^172\.(1[6-9]|2\d|3[01])\./, /^192\.168\./, /^0\./, /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./]
export function isPrivateAddress(addr) {
  if (net.isIPv4(addr)) return PRIVATE_V4.some((re) => re.test(addr))
  if (net.isIPv6(addr)) {
    const a = addr.toLowerCase()
    return a === '::1' || a === '::' || a.startsWith('fc') || a.startsWith('fd') || a.startsWith('fe80') || a.startsWith('::ffff:')
  }
  return true
}

/** SSRF guard: a pasted link must never make the server talk to its own network. */
export async function assertPublicHost(hostname, lookup = dns.lookup) {
  if (net.isIP(hostname)) {
    if (isPrivateAddress(hostname)) throw new HttpError(400, 'bad_url', 'That address cannot be read.')
    return
  }
  if (hostname === 'localhost' || hostname.endsWith('.local') || hostname.endsWith('.internal')) throw new HttpError(400, 'bad_url', 'That address cannot be read.')
  let addrs
  try { addrs = await lookup(hostname, { all: true }) } catch { throw new HttpError(422, 'unreachable', 'I could not open that link.') }
  if (!addrs.length || addrs.some((a) => isPrivateAddress(a.address))) throw new HttpError(400, 'bad_url', 'That address cannot be read.')
}
