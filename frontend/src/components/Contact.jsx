import { Icon } from './Icon.jsx'
import { TitleText, useSection } from './SectionTitle.jsx'
import { useSite } from '../SiteContext.js'

/** Replaces {year}/{name}/{city}/{email} with the profile values. */
function fillTokens(text, vars) {
  return String(text ?? '').replace(/\{(year|name|city|email)\}/g, (match, key) => vars[key] ?? match)
}

export default function Contact() {
  const { profile, sections, footer } = useSite()
  const section = useSection(sections, 'contact')

  const vars = {
    year: String(new Date().getFullYear()),
    name: [profile.firstName, profile.lastName].filter(Boolean).join(' '),
    city: profile.location?.split(',')[0]?.trim() || 'Paris',
    email: profile.email || '',
  }

  const copyright = footer?.copyright?.trim() || '© {year} {name}'
  const note = footer?.note?.trim() || 'Fait à {city}'
  const links = footer?.links?.length
    ? footer.links
    : [
        ...(profile.socials || []),
        ...(profile.email ? [{ label: 'Email', href: `mailto:${profile.email}` }] : []),
      ]
  const ctaLabel = section.ctaLabel || profile.email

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
            {ctaLabel} <Icon name="arrowRight" width="16" height="16" />
          </a>
        </div>

        <footer className="site-footer">
          <span>{fillTokens(copyright, vars)}</span>
          <span className="footer-links">
            {links.map((link, i) => (
              <a
                key={`${link.label}-${i}`}
                href={fillTokens(link.href, vars)}
                target="_blank"
                rel="noreferrer"
              >
                {fillTokens(link.label, vars)}
              </a>
            ))}
          </span>
          <span>{fillTokens(note, vars)}</span>
        </footer>
      </div>
    </section>
  )
}
