import { Icon } from './Icon.jsx'
import SectionHead from './SectionHead.jsx'
import { useSection } from './SectionTitle.jsx'
import { useSite } from '../SiteContext.js'

export default function Resume() {
  const { experience, sections } = useSite()
  const section = useSection(sections, 'parcours')

  return (
    <section className="section" id="parcours">
      <div className="container">
        <SectionHead section={section} fallbackTitle="Parcours" />

        <ol className="timeline">
          {experience.map((item) => (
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
