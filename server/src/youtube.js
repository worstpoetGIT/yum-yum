// The video's own title and description, from the official YouTube Data API (the person's own key, never the
// Gemini key, and no scraping). The title makes the recipe's name word for word; the description often lists the
// exact quantities. Any problem (no key, bad key, quota, private video) gives null: the video is still read.
export async function fetchVideoInfo(id, key, fetchImpl = fetch) {
  if (!key || !id) return null
  try {
    const res = await fetchImpl(`https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${encodeURIComponent(id)}&key=${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(6000) })
    if (!res.ok) { console.error('youtube info', res.status); return null }
    const s = (await res.json())?.items?.[0]?.snippet
    if (!s?.title) return null
    return { title: String(s.title).slice(0, 200), description: String(s.description || '').slice(0, 5000) }
  } catch (e) { console.error('youtube info failed', e?.name || 'error'); return null }
}
