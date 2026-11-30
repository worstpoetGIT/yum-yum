// The spoken languages Yum Yum understands for now. Anything else is refused with "language not detected".
// To add more later, add them here and tell the prompt (src/prompt.js reads this list).
export const SUPPORTED = { en: 'English', te: 'Telugu', hi: 'Hindi', ta: 'Tamil', kn: 'Kannada', ml: 'Malayalam' }

const NAME_TO_CODE = Object.fromEntries(Object.entries(SUPPORTED).map(([c, n]) => [n.toLowerCase(), c]))

/** "te", "Telugu", "te-IN", "TELUGU" -> "te"; unsupported or unknown -> null */
export function supportedCode(x) {
  if (typeof x !== 'string') return null
  const s = x.trim().toLowerCase()
  if (NAME_TO_CODE[s]) return NAME_TO_CODE[s]
  const base = s.split(/[-_]/)[0]
  return SUPPORTED[base] ? base : null
}

// Unicode blocks of the Indian scripts we support. Used for typed text and as a sanity check on captions.
const SCRIPTS = [
  ['hi', /[ऀ-ॿ]/g], // Devanagari (Hindi)
  ['ta', /[஀-௿]/g],
  ['te', /[ఀ-౿]/g],
  ['kn', /[ಀ-೿]/g],
  ['ml', /[ഀ-ൿ]/g],
]

/** Which supported script dominates this text? Returns a code, or null when it is plain Latin/other. */
export function detectScript(text) {
  let best = null, bestN = 0
  for (const [code, re] of SCRIPTS) {
    const n = (String(text).match(re) || []).length
    if (n > bestN) { best = code; bestN = n }
  }
  return bestN >= 3 ? best : null
}

/** Typed notes must be English for now: allow normal Latin text, digits, punctuation, fractions and degree signs. */
export function isEnglishNote(text) {
  const letters = String(text).replace(/[^\p{L}]/gu, '')
  if (!letters) return false
  const nonLatin = (letters.match(/[^\u0000-ɏ]/g) || []).length
  return nonLatin / letters.length < 0.05
}
