import { Section } from '@/components/Section'
import { site } from '@/data/site'

/**
 * The one thing on the page that is never enciphered. The address is set as
 * the largest text after the hero, because it is the only action the page
 * asks of anyone.
 */
export function Contact() {
  return (
    <Section id="contact" title="Say hello" meta={site.availability}>
      <p className="max-w-[52ch] text-lead leading-[1.5] text-pretty">
        I am always happy to talk about AI systems, computer vision, or
        interesting engineering problems. Email is the fastest way to reach me.
      </p>

      {/* Sized to fit a 390px viewport on one line. */}
      <a
        href={`mailto:${site.email}`}
        className="group mt-12 block w-fit max-w-full text-[clamp(1.125rem,5.4vw,5rem)] leading-none font-extrabold wide"
      >
        <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_2px] bg-left-bottom bg-no-repeat pb-2 transition-[background-size] duration-500 ease-out group-hover:bg-[length:100%_2px] group-focus-visible:bg-[length:100%_2px]">
          {site.email}
        </span>
      </a>

      <dl className="mt-16 grid gap-x-12 gap-y-6 border-t border-rule pt-8 sm:grid-cols-3">
        <div>
          <dt className="text-small text-muted">Phone</dt>
          <dd className="mt-1.5">
            <a href={`tel:${site.phone.replace(/\s/g, '')}`} className="link">
              {site.phone}
            </a>
          </dd>
        </div>

        <div>
          <dt className="text-small text-muted">Based in</dt>
          <dd className="mt-1.5">{site.location}</dd>
        </div>

        <div>
          <dt className="text-small text-muted">Elsewhere</dt>
          <dd className="mt-1.5 flex flex-wrap gap-x-6 gap-y-1">
            {Object.values(site.links).map((link) => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noreferrer"
                className="link"
              >
                {link.label}
              </a>
            ))}
          </dd>
        </div>
      </dl>
    </Section>
  )
}
