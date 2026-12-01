import SectionHead from './SectionHead.jsx'
import { useSection } from './SectionTitle.jsx'
import { useSite } from '../SiteContext.js'

export default function About() {
  const { about, sections } = useSite()
  const section = useSection(sections, 'apropos')

  return (
    <section className="section" id="apropos">
      <div className="container">
        <SectionHead section={section} fallbackTitle="À propos" />

        <div className="about">
          <div>
            <h2 className="about-heading">{about.heading}</h2>
            <p>{about.paragraph}</p>
            <div className="skills">
              {about.skills.map((s) => (
                <span key={s}>{s}</span>
              ))}
            </div>
          </div>

          <div className="panel">
            {about.facts.map((f) => (
              <div className="row" key={f.label}>
                <span className="k">{f.label}</span>
                <b>{f.value}</b>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
