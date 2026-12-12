import { useEffect, useRef } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Plate } from '@/components/Plate'
import { lockScroll, unlockScroll } from '@/hooks/useLenis'
import type { Project } from '@/data/site'

const easeOutExpo = [0.16, 1, 0.3, 1] as const

function SourceLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="link text-small text-muted"
    >
      {label}
    </a>
  )
}

/**
 * The detail a row is too small to hold. The row carries the name; this carries
 * the claim, the sketch of it working, and the evidence.
 */
export function ProjectDialog({
  project,
  onClose,
}: {
  project: Project
  onClose: () => void
}) {
  const panel = useRef<HTMLDivElement>(null)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }

    lockScroll()
    window.addEventListener('keydown', onKeyDown)
    panel.current?.focus()

    return () => {
      unlockScroll()
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-60 flex items-end justify-center sm:items-center">
      <motion.div
        aria-hidden="true"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="absolute inset-0 bg-ground/85 backdrop-blur-sm"
      />

      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-dialog-title"
        tabIndex={-1}
        initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
        animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
        exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.99 }}
        transition={{ duration: 0.28, ease: easeOutExpo }}
        className="relative max-h-[88dvh] w-full max-w-2xl overflow-y-auto border border-rule bg-ground p-6 outline-none sm:p-10"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 grid size-10 place-items-center border border-rule text-muted transition-colors hover:border-ink hover:bg-ink hover:text-ground sm:top-6 sm:right-6"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            aria-hidden="true"
            className="size-4"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        <h3
          id="project-dialog-title"
          className="pr-14 text-h2 leading-[1.05] font-bold wide"
        >
          {project.title}
        </h3>

        <p className="mt-3 text-pretty">{project.subtitle}</p>

        <Plate scene={project.plate} className="mt-6 aspect-[16/9] border border-rule" />

        <div className="mt-6 space-y-3 border-t border-rule pt-6">
          {project.points.map((point) => (
            <p
              key={point}
              className="max-w-[70ch] leading-relaxed text-pretty text-muted"
            >
              {point}
            </p>
          ))}
        </div>

        <ul className="mt-6 flex flex-wrap gap-1.5">
          {project.tags.map((tag) => (
            <li key={tag} className="chip">
              {tag}
            </li>
          ))}
        </ul>

        {(project.href || project.repo) && (
          <p className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-rule pt-5">
            {project.href && <SourceLink href={project.href} label="Live site" />}
            {project.repo && <SourceLink href={project.repo} label="Source" />}
          </p>
        )}
      </motion.div>
    </div>
  )
}
