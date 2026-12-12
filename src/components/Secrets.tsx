import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { KEY, setPlaintext } from '@/lib/cipher'

const DECRYPT = 'decrypt'
const ENCRYPT = 'encrypt'
const AWAY = 'signal lost'

/** Once per page load, not once per mount: StrictMode mounts twice in dev. */
let greeted = false

/**
 * The page's unlisted behaviour, kept in one place:
 * - typing `decrypt` anywhere opens every enciphered aside, `encrypt` closes
 *   them again, and a short notice confirms which;
 * - the tab says the signal is lost while it is in the background;
 * - the console greets anyone who opens it with the key.
 */
export function Secrets() {
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    let typed = ''
    let timer = 0

    function announce(message: string) {
      setNotice(message)
      clearTimeout(timer)
      timer = window.setTimeout(() => setNotice(null), 3200)
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey || event.key.length !== 1) return
      const target = event.target as HTMLElement | null
      if (target?.closest('input, textarea, [contenteditable="true"]')) return

      typed = (typed + event.key.toLowerCase()).slice(-DECRYPT.length)
      if (typed === DECRYPT) {
        setPlaintext(true)
        announce('Plaintext mode. Every aside is decoded; type encrypt to undo.')
        typed = ''
      } else if (typed === ENCRYPT) {
        setPlaintext(false)
        announce('Ciphertext restored.')
        typed = ''
      }
    }

    const title = document.title
    function onVisibility() {
      document.title = document.hidden ? AWAY : title
    }

    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('visibilitychange', onVisibility)
      document.title = title
    }
  }, [])

  useEffect(() => {
    if (greeted) return
    greeted = true
    console.log(
      `%cYou opened the console, so you get the key: "${KEY}".\n%cEvery grey aside on this page is a Vigenère cipher under it. Or type "${DECRYPT}" on the page and skip the arithmetic.`,
      'font: 600 14px/1.6 monospace',
      'font: 12px/1.6 monospace; color: gray',
    )
  }, [])

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-6">
      <AnimatePresence>
        {notice && (
          <motion.p
            key={notice}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.25 }}
            className="bg-ink px-4 py-2.5 font-mono text-micro text-ground"
          >
            {notice}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}
