import { useTheme } from '@/hooks/useTheme'

/**
 * The page is black on white or white on black and nothing else, so switching
 * theme is an inversion — the half-filled disc says exactly that.
 */
export function ThemeToggle() {
  const { theme, toggle } = useTheme()
  const isDark = theme === 'dark'
  const label = isDark ? 'Invert to black on white' : 'Invert to white on black'

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={!isDark}
      aria-label={label}
      title={label}
      className="grid size-10 place-items-center text-muted transition-colors hover:text-ink"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4">
        <circle cx="12" cy="12" r="8.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M12 3.75a8.25 8.25 0 0 1 0 16.5Z"
          fill="currentColor"
          className="origin-center transition-transform duration-500 ease-out dark:rotate-180"
        />
      </svg>
    </button>
  )
}
