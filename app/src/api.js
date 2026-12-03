// Talks to the Yum Yum server. Every error becomes { code, message } in plain words for the screen.
import { clearToken, getToken } from './session.js'

export const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '')

/** Fired when the server says this session is no longer valid, so the app can go to sign-in instead of showing stale data. */
const signedOut = () => window.dispatchEvent(new Event('yy-signed-out'))

export class ApiError extends Error {
  constructor(code, message, extra = {}) { super(message); this.code = code; this.extra = extra }
}

export async function api(path, { method = 'GET', body, auth = true, timeoutMs = 240000 } = {}) {
  const headers = {}
  if (body !== undefined) headers['content-type'] = 'application/json'
  if (auth) {
    const t = await getToken()
    if (!t) throw new ApiError('signed_out', 'Please sign in.')
    headers.authorization = `Bearer ${t}`
  }
  let res
  try {
    res = await fetch(API_BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(timeoutMs) })
  } catch (e) {
    throw new ApiError('offline', e?.name === 'TimeoutError' ? 'That took too long. Try again.' : 'You are offline. Your saved recipes still open.')
  }
  let data = null
  try { data = await res.json() } catch {}
  if (!res.ok) {
    const e = data?.error || {}
    if (res.status === 401) { await clearToken(); signedOut() }
    throw new ApiError(e.code || 'error', e.message || 'Something went wrong. Try again.', e)
  }
  return data
}

/**
 * Sends a chosen video (a saved reel or a screen recording) as the raw request body, with upload progress
 * (fetch can't report that, XMLHttpRequest can). onProgress(0..1) while bytes go up; resolves with the recipe.
 */
export async function uploadVideo(file, { used = [], rid = '', onProgress = () => {} } = {}) {
  const t = await getToken()
  if (!t) throw new ApiError('signed_out', 'Please sign in.')
  const type = /^video\//.test(file.type) ? file.type : /\.mov$/i.test(file.name || '') ? 'video/quicktime' : 'video/mp4'
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest()
    x.open('POST', `${API_BASE}/v1/recipe/video?used=${encodeURIComponent(used.join(','))}&rid=${encodeURIComponent(rid)}`)
    x.setRequestHeader('authorization', `Bearer ${t}`)
    x.setRequestHeader('content-type', type)
    x.timeout = 900000 // upload + Gemini reading a busy video (several dishes: each in turn) can take minutes
    x.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded / e.total) }
    x.onload = async () => {
      let data = null
      try { data = JSON.parse(x.responseText) } catch {}
      if (x.status >= 200 && x.status < 300) return resolve(data)
      const e = data?.error || {}
      if (x.status === 401) { await clearToken(); signedOut() }
      reject(new ApiError(e.code || 'error', e.message || (x.status === 413 ? 'That video is too big.' : 'Something went wrong. Try again.'), e))
    }
    x.onerror = () => reject(new ApiError('offline', 'The video could not be sent. Check your connection and try again.'))
    x.ontimeout = () => reject(new ApiError('offline', 'That took too long. Try again.'))
    x.send(file)
  })
}
