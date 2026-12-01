import { Icon } from './Icon.jsx'
import { TitleText, useSection } from './SectionTitle.jsx'
import { useSite } from '../SiteContext.js'

export default function Contact() {
  const { profile, sections } = useSite()
  const section = useSection(sections, 'contact')

  return (
    <section className="section" id="contact">
      <div className="container">
        <div className="cta">
          {section.subtitle && (
            <div className="sqline">
              <span>▣</span> {section.subtitle}
            </div>
          )}
          <h2>
            <TitleText text={section.title} accentClass="accent-cta" />
          </h2>
          {section.kicker && <p>{section.kicker}</p>}
          <a className="btn fill" href={`mailto:${profile.email}`}>
            {profile.email} <Icon name="arrowRight" width="16" height="16" />
          </a>
        </div>

        <footer className="site-footer">
          <span>© 2026 {profile.firstName} {profile.lastName}</span>
          <span className="footer-links">
            {profile.socials.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noreferrer">
                {s.label}
              </a>
            ))}
            <a href={`mailto:${profile.email}`}>Email</a>
          </span>
          <span>Fait à {profile.location?.split(',')[0] || 'Paris'} — v2.0</span>
        </footer>
      </div>
    </section>
  )
}
