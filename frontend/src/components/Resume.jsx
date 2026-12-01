import { Icon } from './Icon.jsx'
import SectionHead from './SectionHead.jsx'
import { useSection } from './SectionTitle.jsx'
import { useSite } from '../SiteContext.js'

/** Studies timeline — a row opens its page only when it has a link. */
export default function Resume() {
  const { experience, sections } = useSite()
  const section = useSection(sections, 'parcours')
  const rows = Array.isArray(experience) ? experience : []

  return (
    <section className="section" id="parcours">
      <div className="container">
        <SectionHead section={section} fallbackTitle="Parcours" />

        <ol className="timeline">
          {rows.map((item) => (
            <li
              className={`trow${item.url ? ' has-link' : ''}`}
              key={`${item.year}-${item.title}`}
            >
              <span className="yr">{item.year}</span>
              <h3>{item.title}</h3>
              <span className="sub">{item.description}</span>

              {/* The arrow is the "this opens something" cue: no link, no arrow. */}
              {item.url ? (
                <>
                  <span className="ar" aria-hidden="true">
                    <Icon name="arrow" width="15" height="15" />
                  </span>
                  <a
                    className="trow-link"
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Ouvrir ${item.title}`}
                  />
                </>
              ) : null}
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
