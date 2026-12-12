import { Plate } from '@/components/Plate'
import { Points, Section } from '@/components/Section'
import { research } from '@/data/site'

export function Research() {
  return (
    <Section id="research" meta={`${research.venue}, ${research.status.toLowerCase()}`}>
      <article className="grid gap-x-12 gap-y-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h3 className="text-h3 leading-[1.15] font-bold text-balance wide sm:text-h2 sm:leading-[1.1]">
            {research.title}
          </h3>
          <div className="mt-8 border-t border-rule pt-6">
            <Points points={research.points} />
          </div>
        </div>
        <Plate
          scene={research.plate}
          className="order-first aspect-[4/3] border border-rule lg:order-none lg:col-span-7"
        />
      </article>

      {/* The paper's results, set as one readout row — these four numbers are
          the section's argument. Each pair leads with its dt as the list
          semantics require; column-reverse puts the value above its label. */}
      <dl className="mt-16 grid grid-cols-2 border-t border-l border-rule lg:grid-cols-4">
        {research.metrics.map((metric) => {
          // The unit is set small beside the figure, so the number alone
          // carries the weight and a long unit cannot push the cell wider.
          const [figure, ...unit] = metric.value.split(' ')
          return (
            <div
              key={metric.label}
              className="flex flex-col-reverse justify-end border-r border-b border-rule p-5 sm:p-7"
            >
              <dt className="mt-3 text-small text-muted">{metric.label}</dt>
              <dd className="flex flex-wrap items-baseline gap-x-2">
                <span className="measure text-[1.75rem] leading-none sm:text-h1">
                  {figure}
                </span>
                {unit.length > 0 && (
                  <span className="text-small text-muted">{unit.join(' ')}</span>
                )}
              </dd>
            </div>
          )
        })}
      </dl>
    </Section>
  )
}
