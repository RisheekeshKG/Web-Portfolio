import { Shelf } from '@/components/Bookshelf'
import { Plate } from '@/components/Plate'
import { Section } from '@/components/Section'
import { Song } from '@/components/Song'
import { bookshelf, hobbies } from '@/data/site'

/**
 * Hobbies on the same ruled grid the research readout uses: three side by
 * side, each on a plate of its own, then the wide ones across a full row each,
 * then music, with the song on repeat to play, and reading last as a shelf of
 * spines. The plates carry the section; each name
 * is set big with one plain line under it.
 */
export function Hobbies() {
  const narrow = hobbies.filter((hobby) => !hobby.wide)
  const wide = hobbies.filter((hobby) => hobby.wide)

  return (
    <Section id="hobbies" meta={`${hobbies.length + 2} away from the keyboard`}>
      <ul className="grid border-t border-l border-rule lg:grid-cols-3">
        {narrow.map((hobby) => (
          <li key={hobby.name} className="flex flex-col border-r border-b border-rule">
            <Plate scene={hobby.plate} className="aspect-[4/3] border-b border-rule" />
            <div className="p-5 sm:p-7">
              <h3 className="text-h2 leading-none font-extrabold wide">{hobby.name}</h3>
              <p className="mt-3 max-w-[40ch] text-small leading-snug text-pretty text-muted">
                {hobby.line}
              </p>
            </div>
          </li>
        ))}

        {wide.map((hobby) => (
          <li
            key={hobby.name}
            className="grid border-r border-b border-rule lg:col-span-3 lg:grid-cols-3"
          >
            <Plate
              scene={hobby.plate}
              className="aspect-[4/3] border-b border-rule lg:col-span-2 lg:aspect-[21/9] lg:border-r lg:border-b-0"
            />
            <div className="p-5 sm:p-7 lg:self-end">
              <h3 className="text-h2 leading-none font-extrabold wide">{hobby.name}</h3>
              <p className="mt-3 max-w-[40ch] text-small leading-snug text-pretty text-muted">
                {hobby.line}
              </p>
            </div>
          </li>
        ))}

        <li className="grid border-r border-b border-rule lg:col-span-3 lg:grid-cols-3">
          <Song className="border-b border-rule lg:order-last lg:col-span-2 lg:aspect-[21/9] lg:border-b-0 lg:border-l" />
          <div className="p-5 sm:p-7 lg:self-end">
            <h3 className="text-h2 leading-none font-extrabold wide">Music</h3>
            <p className="mt-3 max-w-[40ch] text-small leading-snug text-pretty text-muted">
              My favourite song right now.
            </p>
          </div>
        </li>

        <li className="grid gap-x-12 gap-y-10 border-r border-b border-rule p-5 sm:p-7 lg:col-span-3 lg:grid-cols-3 lg:items-end">
          <div>
            <h3 className="text-h2 leading-none font-extrabold wide">Reading</h3>
            <p className="mt-3 max-w-[40ch] text-small leading-snug text-pretty text-muted">
              I like reading.
            </p>
            <p className="mt-6 font-mono text-micro text-muted">
              {bookshelf.length} on the shelf
            </p>
          </div>
          <Shelf className="lg:col-span-2" />
        </li>
      </ul>
    </Section>
  )
}
