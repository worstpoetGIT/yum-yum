// A light tick under the finger for taps, a firmer one for big moments, a success buzz on saves (the $? feel).
// Phones only: browsers on iPhone have no vibration, so on the web this quietly does nothing.
import { Capacitor } from '@capacitor/core'
let H = null
if (Capacitor.isNativePlatform()) import('@capacitor/haptics').then((m) => (H = m)).catch(() => {})
let lastAt = 0
export function haptic(kind = 'light') {
  if (!H) return
  // one tap, one tick: the every-tap tick and a screen's own haptic for the same tap don't both buzz (a stronger one,
  // like the success buzz on a save, still plays)
  const now = performance.now()
  if (kind === 'light' && now - lastAt < 150) return
  lastAt = now
  const { Haptics, ImpactStyle, NotificationType } = H
  if (kind === 'success') Haptics.notification({ type: NotificationType.Success }).catch(() => {})
  else Haptics.impact({ style: kind === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light }).catch(() => {})
}

// Every touchable thing in the app gives a light tick when tapped: buttons, links, cards, chips, toggles, text boxes,
// and anything with a tap handler. One listener for the whole app, so new screens get it without extra code.
const TOUCHABLE = 'button, a[href], [role=button], [role=radio], [role=tab], label, summary, select, input, textarea, .rcard, .ing, .chip, [data-go], [data-back]'
export function touchable(el) {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    if (n.disabled) return false
    if (n.onclick || n.matches?.(TOUCHABLE)) return true
  }
  return false
}
if (typeof document !== 'undefined') document.addEventListener('click', (e) => { if (touchable(e.target)) haptic() }, true)
