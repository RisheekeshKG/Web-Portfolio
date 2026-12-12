import { Whisper } from '@/components/Cipher'
import { site } from '@/data/site'
import { CONTAINER } from '@/lib/layout'

/** Base64 is not a cipher, which is rather the point of putting it here. */
const SIGN_OFF = 'thanks for reading this far.'
const ENCODED = btoa(SIGN_OFF)

/**
 * The end of the transmission. The aside here is the hint for the whole
 * page's cipher layer — and, fittingly, it is itself enciphered.
 */
export function Footer() {
  return (
    <footer className="border-t border-rule">
      <div className={`${CONTAINER} grid gap-x-12 gap-y-8 py-12 lg:grid-cols-12`}>
        <div className="space-y-3 lg:col-span-8">
          <p className="font-mono text-micro text-faint">
            <span aria-hidden="true" title="end of transmission">
              ␄ {ENCODED}
            </span>
            <span className="sr-only">{SIGN_OFF}</span>
          </p>
          <Whisper text="type decrypt anywhere. encrypt undoes it." />
        </div>

        <div className="flex flex-wrap items-baseline gap-x-8 gap-y-2 text-small text-muted lg:col-span-4 lg:justify-end">
          <p>
            © {new Date().getFullYear()} {site.name}
          </p>
          <a href="#top" className="link">
            Back to top
          </a>
        </div>
      </div>
    </footer>
  )
}
