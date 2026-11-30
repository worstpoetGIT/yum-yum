// Splash sounds (our own recordings in public/sfx). On the phone they go through the native audio plugin in
// "ambient" mode: they mix with whatever music is playing, never pause it, never show up as media, and stay
// silent when the silent switch is on. In a browser they use Web Audio (browsers need a tap before any sound).
import { Capacitor } from '@capacitor/core'

const FILES = { shatter: 'sfx/shatter.wav', bell: 'sfx/bell.wav' }
const VOLUME = { shatter: 0.9, bell: 0.6 }
let native = null, ctx = null
const buffers = {}
let readyPromise = null

async function prepare() {
  if (Capacitor.isNativePlatform()) {
    const { NativeAudio } = await import('@capacitor-community/native-audio')
    await NativeAudio.configure({ focus: false, fade: false }).catch(() => {}) // focus:false = ambient, mixes with music
    for (const [id, path] of Object.entries(FILES)) {
      await NativeAudio.preload({ assetId: id, assetPath: `public/${path}`, audioChannelNum: 1, isUrl: false, volume: VOLUME[id] }).catch(() => {})
    }
    native = NativeAudio
    return
  }
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient' } catch {}
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return
  ctx = new AC()
  addEventListener('pointerdown', () => ctx.state === 'suspended' && ctx.resume(), { passive: true })
  await Promise.all(Object.entries(FILES).map(async ([id, path]) => {
    try { buffers[id] = await ctx.decodeAudioData(await (await fetch(path)).arrayBuffer()) } catch {}
  }))
}

export const sound = {
  ready() { return (readyPromise ||= prepare().catch(() => {})) },
  play(id) {
    if (native) { native.play({ assetId: id }).catch(() => {}); return }
    if (!ctx || ctx.state !== 'running' || !buffers[id]) return
    const src = ctx.createBufferSource(), g = ctx.createGain()
    src.buffer = buffers[id]; g.gain.value = VOLUME[id]
    src.connect(g).connect(ctx.destination); src.start()
  },
}
