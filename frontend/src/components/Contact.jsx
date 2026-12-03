import { useCallback, useEffect, useRef, useState } from 'react'
import { Icon } from './Icon.jsx'
import { TitleText, useSection } from './SectionTitle.jsx'
import { useSite } from '../SiteContext.js'

/** Replaces {year}/{name}/{city}/{email} with the profile values. */
function fillTokens(text, vars) {
  return String(text ?? '').replace(/\{(year|name|city|email)\}/g, (match, key) => vars[key] ?? match)
}

async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* fallback below */
  }
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.top = '-9999px'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(area)
    return ok
  } catch {
    return false
  }
}

export default function Contact() {
  const { profile, sections, footer } = useSite()
  const section = useSection(sections, 'contact')
  const [copied, setCopied] = useState(false)
  const resetTimer = useRef(null)

  useEffect(() => () => clearTimeout(resetTimer.current), [])

  const copyEmail = useCallback(async () => {
    if (!profile.email) return
    const ok = await copyToClipboard(profile.email)
    if (!ok) return
    setCopied(true)
    clearTimeout(resetTimer.current)
    resetTimer.current = setTimeout(() => setCopied(false), 2000)
  }, [profile.email])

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
          <button
            type="button"
            className={`btn fill copy-email${copied ? ' is-copied' : ''}`}
            onClick={copyEmail}
            disabled={!profile.email}
            aria-live="polite"
            title="Copier l'adresse email"
          >
            {copied ? 'Copié !' : ctaLabel}
            <Icon name={copied ? 'check' : 'arrowRight'} width="16" height="16" />
          </button>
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
