import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { usePlaintext, useScramble } from '@/hooks/useScramble'
import { encipher } from '@/lib/cipher'

/**
 * Text that arrives enciphered and decodes the first time it scrolls into
 * view. Used for section titles, so every heading on the page lands the same
 * way the hero does: out of noise, once.
 *
 * Each word holds its own width with an invisible copy of the plaintext, and
 * the animated text sits over it, so nothing reflows while letters change and
 * a long title still wraps between words. Screen readers get the plaintext
 * from the start.
 */
export function Decode({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [seen, setSeen] = useState(false)
  const display = useScramble(seen ? text : encipher(text), {
    initial: encipher(text),
    duration: 900,
  })

  useEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true)
          observer.disconnect()
        }
      },
      { threshold: 0.6 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const words = text.split(' ')
  const shown = display.split(' ')

  return (
    <span ref={ref}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, index) => (
          <span key={`${word}-${index}`}>
            {index > 0 && ' '}
            <span className="relative inline-block whitespace-nowrap">
              <span className="invisible">{word}</span>
              <span className="absolute inset-y-0 left-0 overflow-visible">
                {shown[index]}
              </span>
            </span>
          </span>
        ))}
      </span>
    </span>
  )
}

function ReadWord({ word, cipher, read }: { word: string; cipher: string; read: boolean }) {
  const display = useScramble(read ? word : cipher, { initial: cipher, duration: 420 })
  const box = useRef<HTMLSpanElement>(null)
  const shown = useRef<HTMLSpanElement>(null)
  const [squeeze, setSqueeze] = useState(1)

  // Ciphertext can run wider than the word it stands for, and at this size it
  // would run into the next one. Narrow it to fit rather than cut it off.
  useEffect(() => {
    let cancelled = false
    function measure() {
      if (cancelled || !box.current || !shown.current) return
      setSqueeze(Math.min(1, box.current.offsetWidth / Math.max(1, shown.current.offsetWidth)))
    }
    document.fonts.ready.then(measure)
    window.addEventListener('resize', measure)
    return () => {
      cancelled = true
      window.removeEventListener('resize', measure)
    }
  }, [])

  return (
    <span ref={box} className="relative inline-block whitespace-nowrap">
      <span className="invisible">{word}</span>
      <span
        ref={shown}
        style={read ? undefined : { transform: `scaleX(${squeeze})` }}
        className={`absolute inset-y-0 left-0 origin-left transition-colors duration-500 ${
          read ? 'text-ink' : 'text-faint'
        }`}
      >
        {display}
      </span>
    </span>
  )
}

/**
 * A paragraph that decodes as it is read. Every word waits as dim ciphertext
 * and resolves into plaintext in full ink in reading order, paced so the last
 * word lands as the paragraph reaches the middle of the screen. What has been read
 * stays read: scrolling back up does not encrypt it again.
 *
 * Screen readers, reduced motion and plaintext mode get the plaintext at once.
 */
export function ScrollDecode({ text, className = '' }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null)
  const plaintext = usePlaintext()
  const reducedMotion = useReducedMotion()
  const [count, setCount] = useState(0)
  const words = text.split(' ')
  const cipher = encipher(text).split(' ')
  const total = words.length

  useEffect(() => {
    const node = ref.current
    if (!node) return
    let raf = 0

    function measure() {
      raf = 0
      // Starts as the first line rises past 85% of the screen and finishes
      // as the last one reaches the middle.
      const rect = node!.getBoundingClientRect()
      const vh = window.innerHeight
      const progress = (vh * 0.85 - rect.top) / Math.max(1, rect.height + vh * 0.35)
      const next = Math.max(0, Math.min(total, Math.ceil(progress * total)))
      setCount((current) => Math.max(current, next))
    }

    function onScroll() {
      if (!raf) raf = requestAnimationFrame(measure)
    }

    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [total])

  const shown = plaintext || reducedMotion ? total : count

  return (
    <p ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, index) => (
          <span key={`${word}-${index}`}>
            {index > 0 && ' '}
            <ReadWord word={word} cipher={cipher[index]} read={index < shown} />
          </span>
        ))}
      </span>
    </p>
  )
}

/**
 * A section's aside, shown as ciphertext. Hovering decodes it; clicking or
 * pressing Enter pins it open, which is also how it opens on a touch screen.
 * Typing `decrypt` anywhere on the page opens every one of them.
 *
 * It is a button so a keyboard can reach it, and a screen reader is given the
 * plaintext rather than the ciphertext, which would be read out as gibberish.
 */
export function Whisper({ text, className = '' }: { text: string; className?: string }) {
  const plaintext = usePlaintext()
  const [hover, setHover] = useState(false)
  const [pinned, setPinned] = useState(false)
  const open = plaintext || hover || pinned
  const ciphertext = encipher(text)
  const display = useScramble(open ? text : ciphertext, {
    initial: ciphertext,
    duration: 650,
    letterCase: 'lower',
  })

  return (
    <button
      type="button"
      aria-pressed={pinned}
      onClick={() => setPinned((value) => !value)}
      onPointerEnter={(event) => event.pointerType === 'mouse' && setHover(true)}
      onPointerLeave={() => setHover(false)}
      title={open ? undefined : 'Enciphered. Hover or tap to read.'}
      className={`group/whisper inline-flex max-w-full items-baseline gap-2 text-left font-mono text-micro leading-5 transition-colors duration-300 ${
        open ? 'text-ink' : 'text-faint hover:text-muted'
      } ${className}`}
    >
      <span aria-hidden="true" className="shrink-0">
        {open ? '○' : '●'}
      </span>
      <span aria-hidden="true" className="break-words">
        {display}
      </span>
      <span className="sr-only">{text}</span>
    </button>
  )
}
