import { useEffect, useState } from 'react'
import { SectionMenu } from '@/components/SectionMenu'
import { ThemeToggle } from '@/components/ThemeToggle'
import { useActiveSection } from '@/hooks/useActiveSection'
import { navSections, sectionIds, sections, site } from '@/data/site'
import { CONTAINER } from '@/lib/layout'

/**
 * A plain bar: the name, three links (Home and the primary sections), and the
 * controls. Everything else lives behind the index button, so the bar stays
 * quiet. Once the page has moved it gains a ground and a rule so it reads over
 * the content; at the top it sits on the hero with nothing behind it. Below
 * `md` the links give way to the section you are in.
 */
export function Header() {
  const active = useActiveSection(sectionIds)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 24)
    }

    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const here = sections.find((section) => section.id === active)
  // Home is the hero, which is not a tracked section: it is current whenever
  // no section is.
  const links = [
    { href: '#top', label: 'Home', current: active === null },
    ...navSections.map((section) => ({
      href: `#${section.id}`,
      label: section.label,
      current: active === section.id,
    })),
  ]

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 border-b transition-colors duration-300 ${
        scrolled
          ? 'border-rule bg-ground/85 backdrop-blur-md'
          : 'border-transparent bg-transparent'
      }`}
    >
      <div className={`${CONTAINER} flex h-14 items-center gap-6`}>
        <a href="#top" className="text-small font-semibold tracking-[-0.01em] wide">
          {site.name}
        </a>

        <nav aria-label="Main" className="ml-auto hidden md:block">
          <ul className="flex items-center gap-8">
            {links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  aria-current={link.current ? 'true' : undefined}
                  className={`text-small transition-colors ${
                    link.current ? 'text-ink' : 'text-muted hover:text-ink'
                  }`}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <p
          aria-hidden="true"
          className={`ml-auto truncate font-mono text-micro text-muted transition-opacity md:hidden ${
            scrolled && here ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {here?.label}
        </p>

        <div className="-mr-2 flex shrink-0 items-center md:ml-2">
          <ThemeToggle />
          <SectionMenu active={active} />
        </div>
      </div>
    </header>
  )
}
