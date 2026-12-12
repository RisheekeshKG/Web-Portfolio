import { useCallback, useEffect, useRef, useState } from 'react'
import { SignalField } from '@/components/SignalField'
import { site } from '@/data/site'
import { CONTAINER } from '@/lib/layout'

function clock(timeZone: string) {
  return new Date().toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  })
}

/** Local time where I am, so a visitor knows whether a reply is hours away. */
function useLocalTime(timeZone: string) {
  const [time, setTime] = useState(() => clock(timeZone))

  useEffect(() => {
    const timer = setInterval(() => setTime(clock(timeZone)), 15_000)
    return () => clearInterval(timer)
  }, [timeZone])

  return time
}

/**
 * The first screen is one thing: the name, sampled out of noise. No pitch, no
 * credentials; the page below does the explaining. Along the bottom runs the
 * sampler's clock, where it was drawn, and a way down.
 */
export function Hero() {
  const step = useRef<HTMLSpanElement>(null)
  const status = useRef<HTMLSpanElement>(null)
  const time = useLocalTime('Asia/Kolkata')

  // Written straight to the DOM so sixty updates a second do not re-render.
  const onStep = useCallback((t: number) => {
    if (step.current) step.current.textContent = String(t).padStart(4, '0')
    if (status.current) status.current.textContent = t > 0 ? 'denoising' : 'signal recovered'
  }, [])

  return (
    <section id="top" className="flex min-h-svh w-full flex-col">
      <h1 className="sr-only">
        {site.name}, {site.role}
      </h1>

      <div className={`${CONTAINER} flex flex-1 flex-col pt-16 pb-5 sm:pb-7`}>
        <SignalField onStep={onStep} className="min-h-0 flex-1" />

        <div className="mt-4 flex items-baseline justify-between gap-x-6 font-mono text-micro whitespace-nowrap text-faint sm:grid sm:grid-cols-3">
          <p aria-hidden="true">
            t=<span ref={step}>1000</span> <span ref={status}>denoising</span>
          </p>
          <p className="hidden text-center sm:block">
            <span aria-hidden="true">11.02°N 76.96°E </span>
            <span className="sr-only">Local time in {site.location}: </span>
            {time}
          </p>
          <a href="#about" className="justify-self-end transition-colors hover:text-ink">
            scroll <span aria-hidden="true">↓</span>
          </a>
        </div>
      </div>
    </section>
  )
}
