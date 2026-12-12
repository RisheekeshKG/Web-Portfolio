import { useRef, useState } from 'react'
import { AnimatePresence } from 'motion/react'
import { Plate } from '@/components/Plate'
import { ProjectDialog } from '@/components/ProjectDialog'
import { Section } from '@/components/Section'
import { projects, type Project } from '@/data/site'

/** The GitHub mark, so a repository link is recognisable without a label. */
function GitHubMark() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-4">
      <path d="M12 2C6.48 2 2 6.48 2 12c0 4.42 2.87 8.17 6.84 9.5.5.09.68-.22.68-.48 0-.24-.01-.87-.01-1.7-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02a9.6 9.6 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.69-4.57 4.94.36.31.68.92.68 1.85 0 1.34-.01 2.42-.01 2.75 0 .27.18.58.69.48A10 10 0 0 0 22 12c0-5.52-4.48-10-10-10Z" />
    </svg>
  )
}

/**
 * One name, set large. On a wide screen hovering or focusing a row puts its
 * plate in the panel beside the list and dims the other names, so the pointer
 * always rests on one bright line; on a narrow one every row carries its own
 * plate above the name. Either way the whole row opens the dialog.
 *
 * The heading stays a real heading and the trigger is a button stretched over
 * the row, so the outline of the section survives.
 */
function ProjectRow({
  project,
  active,
  onPreview,
  onOpen,
  triggerRef,
}: {
  project: Project
  active: boolean
  onPreview: () => void
  onOpen: () => void
  triggerRef: (node: HTMLButtonElement | null) => void
}) {
  return (
    <li className="group relative border-b border-rule" onPointerEnter={onPreview}>
      <Plate scene={project.plate} className="mt-6 aspect-[16/10] border border-rule lg:hidden" />

      <div className="flex items-center justify-between gap-6 pt-5 pb-6 lg:py-6">
        <h3
          className={`text-[clamp(2rem,4.4vw,4rem)] leading-[0.95] font-extrabold wide transition-colors duration-300 ${
            active ? '' : 'lg:group-hover/list:text-faint lg:group-has-focus-visible/list:text-faint'
          }`}
        >
          {project.title}
        </h3>

        {/* Raised above the stretched trigger so it takes its own click
            instead of opening the dialog. */}
        {project.repo && (
          <a
            href={project.repo}
            target="_blank"
            rel="noreferrer"
            aria-label={`${project.title} source on GitHub`}
            className={`relative z-10 grid size-10 shrink-0 place-items-center border border-rule text-muted transition hover:border-ink hover:bg-ink hover:text-ground focus-visible:opacity-100 ${
              active ? 'lg:opacity-100' : 'lg:opacity-0'
            }`}
          >
            <GitHubMark />
          </a>
        )}
      </div>

      <p className="-mt-3 max-w-[52ch] pb-6 text-pretty text-muted lg:sr-only">
        {project.subtitle}
      </p>

      <button
        ref={triggerRef}
        type="button"
        onClick={onOpen}
        onFocus={onPreview}
        aria-haspopup="dialog"
        className="absolute inset-0 focus-visible:outline-offset-[-1px]"
      >
        <span className="sr-only">{`${project.title}, read more`}</span>
      </button>

    </li>
  )
}

export function Projects() {
  const [open, setOpen] = useState<number | null>(null)
  const [active, setActive] = useState(0)
  const triggers = useRef<(HTMLButtonElement | null)[]>([])
  const current = projects[active]

  // Focus goes back where it came from, so closing the dialog does not drop a
  // keyboard reader at the top of the page.
  function close() {
    const index = open
    setOpen(null)
    if (index !== null) triggers.current[index]?.focus()
  }

  return (
    <Section id="projects" meta={`${projects.length} selected`}>
      <p className="max-w-[58ch] text-pretty text-muted">
        Built end to end, each one solving a problem I actually ran into. Open
        one for what it does and what it is made of.
      </p>

      <div className="mt-12 grid gap-x-12 lg:grid-cols-12">
        <ul className="group/list border-t border-rule lg:col-span-7">
          {projects.map((project, index) => (
            <ProjectRow
              key={project.title}
              project={project}
              active={index === active}
              onPreview={() => setActive(index)}
              onOpen={() => setOpen(index)}
              triggerRef={(node) => {
                triggers.current[index] = node
              }}
            />
          ))}
        </ul>

        {/* The panel repeats what the rows already say to a screen reader. */}
        <div aria-hidden="true" className="hidden lg:col-span-5 lg:block">
          <div className="sticky top-24">
            <Plate scene={current.plate} className="aspect-[4/3] border border-rule" />
            <p className="mt-5 text-lead leading-snug text-pretty">{current.subtitle}</p>
            <p className="mt-3 font-mono text-micro text-muted">{current.tags.join(' / ')}</p>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {open !== null && <ProjectDialog project={projects[open]} onClose={close} />}
      </AnimatePresence>
    </Section>
  )
}
