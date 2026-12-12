import { Certifications } from '@/components/Certifications'
import { Section } from '@/components/Section'
import { competitions } from '@/data/site'

/** A podium finish is signal; everything else is a shade quieter. */
const podium = (rank: string) => /^(first|second|third|winner)/i.test(rank)

/**
 * The events, set large, each with its placement as a tag at the end of the
 * line. A podium finish is inverted, ink on white, so the top of the record
 * shows at a glance; the rest are outlined and the event name steps down to
 * grey.
 */
export function Achievements() {
  return (
    <Section id="achievements" meta={`${competitions.length} placements`}>
      <ul className="border-t border-rule">
        {competitions.map((item) => {
          const top = podium(item.title)
          return (
            <li
              key={`${item.title}-${item.event}`}
              className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-3 border-b border-rule py-5 sm:grid-cols-[4rem_1fr_auto] sm:gap-x-10 sm:py-6"
            >
              <p className="font-mono text-micro text-faint">{item.year}</p>
              <p
                className={`text-[clamp(1.5rem,3.4vw,3rem)] leading-none font-extrabold text-balance wide max-sm:col-span-2 max-sm:row-start-2 ${
                  top ? 'text-ink' : 'text-muted'
                }`}
              >
                {item.event}
              </p>
              <p
                className={`justify-self-end px-2 font-mono text-micro leading-6 whitespace-nowrap max-sm:col-start-2 max-sm:row-start-1 ${
                  top ? 'bg-ink text-ground' : 'border border-rule text-muted'
                }`}
              >
                {item.title}
              </p>
            </li>
          )
        })}
      </ul>

      <Certifications />
    </Section>
  )
}
