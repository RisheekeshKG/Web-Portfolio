import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useReducedMotion } from 'motion/react'
import { frame, getPlaintext, plan, subscribePlaintext } from '@/lib/cipher'

/**
 * The text shown for `target`, animated from whatever was on screen the last
 * time it changed: each character flickers and then lands. A run interrupted
 * halfway starts the next one from where it stopped, so hovering in and out
 * quickly never snaps.
 *
 * Under reduced motion the target is shown at once.
 */
export function useScramble(
  target: string,
  {
    initial = target,
    duration = 700,
    letterCase = 'match',
  }: { initial?: string; duration?: number; letterCase?: 'match' | 'lower' } = {},
) {
  const [display, setDisplay] = useState(initial)
  const current = useRef(initial)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    if (current.current === target) return

    // Under reduced motion the render below shows the target directly; the
    // ref only has to agree, so a later run would start from the right text.
    if (reducedMotion) {
      current.current = target
      return
    }

    const from = current.current
    const steps = plan(target.length)
    const start = performance.now()
    let raf = 0

    function tick(now: number) {
      const progress = Math.min(1, (now - start) / duration)
      const next = progress >= 1 ? target : frame(from, target, progress, steps, letterCase)
      current.current = next
      setDisplay(next)
      if (progress < 1) raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, duration, letterCase, reducedMotion])

  return reducedMotion ? target : display
}

export function usePlaintext() {
  return useSyncExternalStore(subscribePlaintext, getPlaintext, () => false)
}
