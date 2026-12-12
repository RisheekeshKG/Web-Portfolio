import { useEffect, useState } from 'react'

/**
 * How far down the viewport a section's top has to come before it counts as
 * the one being read: just under the fixed header, past the 80px a jump from
 * the nav leaves above a section.
 */
const READING_LINE = 120

/**
 * Tracks which section is being read so the nav can mark it: the last one,
 * in page order, whose top has passed the reading line. Above the first
 * section, on the hero, nothing is.
 *
 * Worked out from positions on scroll rather than with an
 * IntersectionObserver: an observer counts a section that only touches its
 * edge as visible, so jumping to a section from the nav used to mark the one
 * before it, whose bottom sat exactly on that edge.
 */
export function useActiveSection(ids: readonly string[]) {
  const [active, setActive] = useState<string | null>(null)

  useEffect(() => {
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null)

    if (elements.length === 0) return

    let frame = 0

    function update() {
      frame = 0
      let current: string | null = null
      for (const el of elements) {
        if (el.getBoundingClientRect().top <= READING_LINE) current = el.id
      }
      setActive(current)
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [ids])

  return active
}
