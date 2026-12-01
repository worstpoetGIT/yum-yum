// A light tick under the finger for taps, a firmer one for big moments, a success buzz on saves (the $? feel).
// Phones only: browsers on iPhone have no vibration, so on the web this quietly does nothing.
import { Capacitor } from '@capacitor/core'
let H = null
if (Capacitor.isNativePlatform()) import('@capacitor/haptics').then((m) => (H = m)).catch(() => {})
export function haptic(kind = 'light') {
  if (!H) return
  const { Haptics, ImpactStyle, NotificationType } = H
  if (kind === 'success') Haptics.notification({ type: NotificationType.Success }).catch(() => {})
  else Haptics.impact({ style: kind === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light }).catch(() => {})
}
