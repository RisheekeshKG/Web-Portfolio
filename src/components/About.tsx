import { ScrollDecode, Whisper } from '@/components/Cipher'
import { education, manifesto, sectionById, skills } from '@/data/site'
import { CONTAINER } from '@/lib/layout'

/**
 * The stack as one band drifting across the full width, alternating solid and
 * outlined so neighbouring names stay separate. Hovering stops it. It is
 * decoration for sighted readers; the list itself is given to screen readers
 * plainly.
 */
function StackBand({ items }: { items: string[] }) {
  return (
    <div className="mt-20 border-t border-rule sm:mt-28">
      <h3 className="sr-only">Stack</h3>
      <ul className="sr-only">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <div aria-hidden="true" className="overflow-hidden py-6 sm:py-8">
        <div className="flex w-max animate-marquee hover:[animation-play-state:paused] motion-reduce:animate-none">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0 items-center">
              {items.map((item, index) => (
                <span key={item} className="flex items-center">
                  <span
                    className={`px-5 text-[clamp(2.25rem,5vw,4.75rem)] leading-none font-extrabold whitespace-nowrap wide sm:px-8 ${
                      index % 2 ? 'text-outline' : ''
                    }`}
                  >
                    {item}
                  </span>
                  <span className="font-mono text-micro text-faint">/</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/**
 * No title and no paragraphs of biography: one statement, set large, that
 * decodes word by word as it is read, then the two degrees in progress, then
 * the stack going by.
 */
export function About() {
  const section = sectionById('about')

  return (
    <section id="about" aria-labelledby="about-heading" className="w-full border-t border-rule">
      <div className={`${CONTAINER} pt-20 sm:pt-28`}>
        <div className="flex justify-end">
          <h2 id="about-heading" className="sr-only">
            {section.label}
          </h2>
          <Whisper text={section.whisper} className="flex-row-reverse text-right" />
        </div>

        <ScrollDecode
          text={manifesto}
          className="mt-10 text-[clamp(2.125rem,5.4vw,5.5rem)] leading-[1.02] font-semibold tracking-[-0.035em] text-pretty sm:mt-14"
        />

        <div className="mt-20 grid gap-x-12 gap-y-12 border-t border-rule pt-8 sm:mt-28 md:grid-cols-2">
          {education.map((entry) => (
            <div key={entry.degree}>
              <p className="text-h2 leading-none font-extrabold wide sm:text-h1">
                {entry.short ?? entry.institution}
              </p>
              <p className="mt-5 text-pretty">{entry.degree}</p>
              <p className="mt-1 text-small text-muted">
                {entry.period}
                {entry.detail && <span className="font-mono text-micro">, {entry.detail}</span>}
              </p>
            </div>
          ))}
        </div>
      </div>

      <StackBand items={skills.flatMap((group) => group.items)} />
    </section>
  )
}
