// Talks to the Yum Yum server. Every error becomes { code, message } in plain words for the screen.
import { clearToken, getToken } from './session.js'

export const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '')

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
    if (res.status === 401) await clearToken()
    throw new ApiError(e.code || 'error', e.message || 'Something went wrong. Try again.', e)
  }
  return data
}
