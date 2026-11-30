// The sign-in token lives in the iPhone Keychain / Android Keystore. In a browser (dev only) it falls back to localStorage.
import { Capacitor } from '@capacitor/core'

let store = null
async function kv() {
  if (store) return store
  if (Capacitor.isNativePlatform()) {
    const { SecureStorage } = await import('@aparajita/capacitor-secure-storage')
    store = { get: async (k) => (await SecureStorage.get(k)) || null, set: (k, v) => SecureStorage.set(k, v), remove: (k) => SecureStorage.remove(k) }
  } else {
    store = { get: async (k) => localStorage.getItem(k), set: async (k, v) => localStorage.setItem(k, v), remove: async (k) => localStorage.removeItem(k) }
  }
  return store
}
export const getToken = async () => (await kv()).get('yy-token')
export const setToken = async (t) => (await kv()).set('yy-token', t)
export const clearToken = async () => (await kv()).remove('yy-token')
// the email is not secret: remembered in plain storage so the sign-in screen can prefill it
export const lastEmail = () => localStorage.getItem('yy-email') || ''
export const rememberEmail = (e) => localStorage.setItem('yy-email', e)
