import type { CSSProperties } from 'react'
import { bookshelf, type Book } from '@/data/site'

/**
 * Spine height. Derived from the title so it is stable between renders and
 * varies the way a real shelf does — nothing is encoded in it, it is the one
 * piece of this section that is purely visual.
 */
function spineHeight(book: Book) {
  return 216 + ((book.title.length * 7) % 56)
}

/**
 * Three bindings in rotation — solid ink, outline, and a dark grey cloth — so
 * a monochrome shelf still reads as separate books rather than one block.
 */
const BINDINGS = [
  'border-ink bg-ink text-ground',
  'border-muted bg-ground text-ink',
  'border-rule bg-panel text-muted',
]

function Spine({ book, index }: { book: Book; index: number }) {
  const height = spineHeight(book)

  return (
    <li
      style={{ height: `${height}px` } as CSSProperties}
      title={`${book.title}, ${book.author}`}
      className={`relative w-13 shrink-0 border transition duration-300 ease-out group-hover/shelf:opacity-40 hover:opacity-100! motion-safe:hover:-translate-y-3 sm:w-16 lg:w-20 ${
        BINDINGS[index % BINDINGS.length]
      }`}
    >
      <span aria-hidden="true" className="absolute inset-x-2 top-5 h-px bg-current opacity-30" />
      <span aria-hidden="true" className="absolute inset-x-2 bottom-5 h-px bg-current opacity-30" />

      {/* The text block is as wide as the spine is tall, then rotated to run
          up the spine. It is placed by hand rather than centred by grid or
          flex: an item wider than its container falls back to start
          alignment, which would swing the rotated text clear of the spine. */}
      <span className="absolute inset-0 overflow-hidden">
        <span
          style={{ width: `${height - 48}px` }}
          className="absolute top-1/2 left-1/2 block -translate-x-1/2 -translate-y-1/2 -rotate-90 text-center"
        >
          <span className="block text-small leading-tight font-bold text-pretty wide">
            {book.spine ?? book.title}
          </span>
          <span className="mt-1 block font-mono text-micro leading-tight opacity-70">
            {book.author}
          </span>
        </span>
      </span>
    </li>
  )
}

/**
 * The reading shelf: spines standing on a full-width board, the one under
 * the pointer lifting while the rest dim. Shown under the hobbies.
 */
export function Shelf({ className = '' }: { className?: string }) {
  return (
    <div className={className}>
      <ul className="group/shelf flex items-end gap-2 sm:gap-3">
        {bookshelf.map((book, index) => (
          <Spine key={book.title} book={book} index={index} />
        ))}
      </ul>

      {/* The board, full width, so the shelf reads as furniture the books
          stand on rather than a strip that stops where they do. */}
      <div className="h-px w-full bg-ink" />
    </div>
  )
}
