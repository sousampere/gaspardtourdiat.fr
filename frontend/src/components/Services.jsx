import { Icon } from './Icon.jsx'
import SectionHead from './SectionHead.jsx'
import { useSection } from './SectionTitle.jsx'
import { useSite } from '../SiteContext.js'

export default function Services() {
  const { services, sections } = useSite()
  const section = useSection(sections, 'services')

  return (
    <section className="section" id="services">
      <div className="container">
        <SectionHead section={section} fallbackTitle="Ce que je construis" />

        <div className="services">
          {services.map((s, i) => (
            <article className="svc" key={s.title}>
              <span className="n">/{String(i + 1).padStart(2, '0')}</span>
              <div className="ico">
                <Icon name={s.icon} width="23" height="23" />
              </div>
              <h3>{s.title}</h3>
              <p>{s.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
