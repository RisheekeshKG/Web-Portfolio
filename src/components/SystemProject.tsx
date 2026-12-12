import { Plate } from '@/components/Plate'
import { Section } from '@/components/Section'
import { systemProjects, type Role } from '@/data/site'

/**
 * One entry, so it gets the whole width rather than a row in a list of one:
 * the rover and what its camera sees side by side on one ruled panel, then
 * the account under the rover and the number the camera's model produced
 * under the camera.
 */
function RoverEntry({ role }: { role: Role }) {
  return (
    <article>
      {role.plate && (
        <div className="grid border-t border-l border-rule lg:grid-cols-12">
          <Plate
            scene={role.plate}
            className={`aspect-square border-r border-b border-rule sm:aspect-[4/3] ${
              role.view ? 'lg:col-span-7' : 'lg:col-span-12 lg:aspect-[21/9]'
            }`}
          />
          {role.view && (
            <Plate
              scene={role.view}
              className="aspect-[4/3] border-r border-b border-rule lg:col-span-5 lg:aspect-auto"
            />
          )}
        </div>
      )}

      <div className="mt-10 grid gap-x-12 gap-y-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="text-small text-muted">
            {role.href ? (
              <a href={role.href} target="_blank" rel="noreferrer" className="link">
                {role.org}
              </a>
            ) : (
              role.org
            )}
            , team competition work
          </p>
          <h3 className="mt-3 text-h2 leading-[1.05] font-bold wide">{role.title}</h3>

          <div className="mt-8 space-y-4 border-t border-rule pt-6">
            {role.points.map((point) => (
              <p key={point} className="max-w-[68ch] leading-relaxed text-pretty text-muted">
                {point}
              </p>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5">
          {role.result && (
            <p>
              <span className="measure block text-[clamp(4.5rem,8vw,8rem)] leading-[0.8]">
                {role.result.value}
              </span>
              <span className="mt-3 block text-small text-muted">{role.result.label}</span>
            </p>
          )}

          {role.tags && (
            <ul className="mt-8 flex flex-wrap gap-1.5">
              {role.tags.map((tag) => (
                <li key={tag} className="chip">
                  {tag}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </article>
  )
}

export function SystemProject() {
  return (
    <Section id="system" meta="Mars rover, with PSG Team Aurora">
      <div className="space-y-16">
        {systemProjects.map((role) => (
          <RoverEntry key={`${role.org}-${role.title}`} role={role} />
        ))}
      </div>
    </Section>
  )
}
