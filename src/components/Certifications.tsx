import { useId } from 'react'
import { Decode } from '@/components/Cipher'
import { certifications } from '@/data/site'

/**
 * The issuer's initials for the middle of its seal: the first letter, and
 * every capital that follows a small letter, so freeCodeCamp is fCC and
 * NVIDIA stays N.
 */
function monogram(issuer: string) {
  return [...issuer].filter((ch, i) => i === 0 || (/[A-Z]/.test(ch) && /[a-z]/.test(issuer[i - 1]))).join('')
}

const TEETH = 64

/** The serrated rim of a seal, as a polygon round the centre of a 200 box. */
const RIM = Array.from({ length: TEETH * 2 }, (_, i) => {
  const r = i % 2 ? 93 : 98
  const a = (i / (TEETH * 2)) * Math.PI * 2
  return `${(100 + r * Math.cos(a)).toFixed(2)},${(100 + r * Math.sin(a)).toFixed(2)}`
}).join(' ')

/**
 * An embossed seal: a serrated rim and the issuer's name run round a ring,
 * turning slowly, and the issuer's initials upright in the middle. Hovering
 * the certificate stamps it: the middle fills with ink.
 */
function Seal({ issuer, className = '' }: { issuer: string; className?: string }) {
  const ring = `seal-ring-${useId().replace(/:/g, '')}`
  const initials = monogram(issuer)
  const words = `${issuer.toUpperCase()} · CERTIFICATE · `.repeat(2)

  return (
    <svg
      viewBox="0 0 200 200"
      aria-hidden="true"
      className={`transition-transform duration-300 ease-out group-hover:scale-95 ${className}`}
    >
      <defs>
        <path id={ring} d="M 100,27 a 73,73 0 1,1 0,146 a 73,73 0 1,1 0,-146" />
      </defs>

      <g className="origin-center animate-seal [transform-box:fill-box] motion-reduce:animate-none">
        <polygon points={RIM} fill="none" stroke="currentColor" strokeWidth="1" className="text-muted" />
        <circle cx="100" cy="100" r="86" fill="none" stroke="currentColor" strokeWidth="0.75" className="text-faint" />
        <text className="fill-muted font-mono text-[10px]">
          <textPath href={`#${ring}`} textLength={2 * Math.PI * 73} lengthAdjust="spacing">
            {words}
          </textPath>
        </text>
      </g>

      <circle cx="100" cy="100" r="60" stroke="currentColor" strokeWidth="1" className="fill-transparent text-ink transition-colors duration-300 group-hover:fill-ink" />
      <text
        x="100"
        y="100"
        textAnchor="middle"
        dominantBaseline="central"
        className={`fill-ink font-extrabold wide transition-colors duration-300 group-hover:fill-ground ${
          initials.length > 1 ? 'text-[34px]' : 'text-[56px]'
        }`}
      >
        {initials}
      </text>
    </svg>
  )
}

/**
 * Certificates as certificates: each on its own sheet of the ruled grid, the
 * seal of whoever issued it turning in the corner, the issuer set big and
 * the course under it.
 */
export function Certifications() {
  return (
    <div className="mt-24">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 pb-8">
        <h3 className="text-h2 leading-none font-extrabold wide sm:text-h1">
          <Decode text="Certifications" />
        </h3>
        <p className="text-small whitespace-nowrap text-muted">{certifications.length} earned</p>
      </div>

      <ul className="grid border-t border-l border-rule sm:grid-cols-2 lg:grid-cols-3">
        {certifications.map((item) => (
          <li
            key={item.name}
            className="group flex flex-col justify-between gap-8 border-r border-b border-rule p-5 sm:min-h-72 sm:gap-10 sm:p-7"
          >
            <Seal issuer={item.issuer} className="size-24 self-end sm:size-32" />
            <div>
              <p className="text-[clamp(1.5rem,2.6vw,2.25rem)] leading-none font-extrabold wide">
                <Decode text={item.issuer} />
              </p>
              <p className="mt-3 max-w-[34ch] text-small leading-snug text-pretty text-muted">
                {item.name}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
