// Every phone gets the iPhone 15 layout (393 points wide), scaled to its own width: a 375-wide iPhone SE or a
// 360-wide Android shows the same screens a little smaller, a 430-wide Pro Max a little bigger. Nothing reflows,
// so nothing breaks. The scale is held between 0.88 and 1.12 so text never gets too small or too big.
// Short screens (iPhone SE: 667 tall) also get class "short", which tightens vertical spacing.
export const BASE_W = 393
export let Z = 1

export function fit() {
  const w = window.innerWidth || BASE_W, h = window.innerHeight || 852
  // a desktop browser shows the app in a phone frame instead (style.css, min-width 700px): no scaling there
  Z = w >= 700 ? 1 : Math.min(1.12, Math.max(0.88, w / BASE_W))
  const root = document.documentElement
  root.style.setProperty('--z', String(Z))
  root.classList.toggle('short', h / Z < 760)
  return Z
}
fit()
window.addEventListener('resize', fit)
