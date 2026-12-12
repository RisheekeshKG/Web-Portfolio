/**
 * The page's cryptic layer.
 *
 * Asides and headings are enciphered with a Vigenère cipher under one key, so
 * what a visitor sees before it decodes is real ciphertext — solvable by hand
 * with the key — rather than decorative noise. Only letters shift; spaces and
 * punctuation pass straight through, so a ciphertext is exactly as long as its
 * plaintext and decoding never moves the layout.
 */

export const KEY = 'signal'

export function encipher(text: string, key = KEY) {
  return shift(text, key, 1)
}

export function decipher(text: string, key = KEY) {
  return shift(text, key, -1)
}

function shift(text: string, key: string, direction: 1 | -1) {
  let k = 0
  return text.replace(/[a-z]/gi, (char) => {
    const base = char <= 'Z' ? 65 : 97
    const step = (key.toLowerCase().charCodeAt(k++ % key.length) - 97) * direction
    return String.fromCharCode(((char.charCodeAt(0) - base + step + 26) % 26) + base)
  })
}

/** What a character flickers through on its way to the plaintext. */
export const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789#%&*+=<>/\\'
const LETTERS = 'abcdefghijklmnopqrstuvwxyz'

export function randomGlyph(set = GLYPHS) {
  return set[Math.floor(Math.random() * set.length)]
}

/**
 * Plan for one decode run: when each position starts to flicker and when it
 * lands. Mostly left to right, with enough jitter that it reads as a signal
 * locking on rather than a typewriter.
 */
export function plan(length: number) {
  return Array.from({ length }, (_, index) => {
    const land = 0.25 + (index / Math.max(1, length - 1)) * 0.55 + Math.random() * 0.2
    return { flicker: Math.max(0, land - 0.3 - Math.random() * 0.15), land }
  })
}

/**
 * The string at `progress` (0..1) between `from` and `to`, which are the same
 * length. A space stays a space throughout so words keep their shape.
 */
export function frame(
  from: string,
  to: string,
  progress: number,
  steps: { flicker: number; land: number }[],
  letterCase: 'match' | 'lower' = 'match',
) {
  let out = ''
  for (let index = 0; index < to.length; index++) {
    const target = to[index]
    const step = steps[index]
    if (target === ' ' || progress >= step.land) out += target
    else if (progress >= step.flicker) {
      const glyph = randomGlyph(letterCase === 'lower' ? LETTERS : GLYPHS)
      out += /[A-Z]/.test(target) ? glyph.toUpperCase() : glyph
    } else out += from[index] ?? target
  }
  return out
}

/* Plaintext mode: typing `decrypt` anywhere opens every aside at once. A tiny
   store rather than context, so the keyboard listener and every aside can
   reach it without a provider around the tree. */

let plaintext = false
const listeners = new Set<() => void>()

export function setPlaintext(value: boolean) {
  if (plaintext === value) return
  plaintext = value
  listeners.forEach((listener) => listener())
}

export function subscribePlaintext(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getPlaintext() {
  return plaintext
}
