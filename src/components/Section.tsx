import type { ReactNode } from 'react'
import { Decode, Whisper } from '@/components/Cipher'
import { sectionById, type SectionId } from '@/data/site'
import { CONTAINER } from '@/lib/layout'

type SectionProps = {
  id: SectionId
  /** Displayed title, when it should differ from the menu label. */
  title?: string
  /**
   * A fact about the section's contents — a count, a date range, a status —
   * rather than a decorative index.
   */
  meta?: string
  children: ReactNode
}

/**
 * Every section opens the same way: a wide, heavy title that decodes as it
 * arrives, and on the other side the section's one fact and its enciphered
 * aside.
 */
export function Section({ id, title, meta, children }: SectionProps) {
  const section = sectionById(id)

  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="w-full border-t border-rule"
    >
      <div className={`${CONTAINER} py-20 sm:py-28`}>
        <div className="grid gap-y-6 lg:grid-cols-12 lg:items-end">
          <h2
            id={`${id}-heading`}
            className="text-display leading-[0.9] font-extrabold wide lg:col-span-8"
          >
            <Decode text={title ?? section.label} />
          </h2>

          <div className="flex flex-col items-start gap-1.5 lg:col-span-4 lg:items-end lg:pb-2 lg:text-right">
            {meta && <p className="text-small text-muted">{meta}</p>}
            <Whisper text={section.whisper} className="lg:flex-row-reverse lg:text-right" />
          </div>
        </div>

        <div className="mt-14 sm:mt-20">{children}</div>
      </div>
    </section>
  )
}

/**
 * A measured outcome. The brightest, widest thing in its block, so a number
 * always reads as the point of the entry.
 */
export function Result({ value, label }: { value: string; label: string }) {
  return (
    <p>
      <span className="measure block text-h1 leading-none">{value}</span>
      <span className="mt-2 block text-small leading-snug text-muted">{label}</span>
    </p>
  )
}

/** Body copy inside an entry: bulletless, because the rules already separate. */
export function Points({ points }: { points: string[] }) {
  return (
    <ul className="max-w-[68ch] space-y-3">
      {points.map((point) => (
        <li key={point} className="leading-relaxed text-pretty text-muted">
          {point}
        </li>
      ))}
    </ul>
  )
}
