import { Icon } from './Icon.jsx'
import SectionHead from './SectionHead.jsx'
import { useSection } from './SectionTitle.jsx'
import { useSite } from '../SiteContext.js'

/** Professional timeline — same visual language as Parcours (studies). */
export default function Experiences() {
  const { workExperience, sections } = useSite()
  const section = useSection(sections, 'experiences')
  const rows = Array.isArray(workExperience) ? workExperience : []

  if (rows.length === 0) return null

  return (
    <section className="section" id="experiences">
      <div className="container">
        <SectionHead section={section} fallbackTitle="Expériences" />

        <ol className="timeline">
          {rows.map((item) => (
            <li className="trow" key={`${item.year}-${item.title}`}>
              <span className="yr">{item.year}</span>
              <h3>{item.title}</h3>
              <span className="sub">{item.description}</span>
              <span className="ar" aria-hidden="true">
                <Icon name="arrow" width="15" height="15" />
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
