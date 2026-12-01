import { useEffect, useState } from 'react'
import { Icon, LogoMark } from './Icon.jsx'
import { useSite } from '../SiteContext.js'
import { navItems } from '../data/nav.js'
import { useActiveSection, useScrolled } from '../hooks/usePage.js'

export default function Header() {
  const { profile } = useSite()
  const [open, setOpen] = useState(false)
  const active = useActiveSection(navItems.map((n) => n.id))
  const scrolled = useScrolled()

  // Lock body scroll while the mobile menu is open.
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  const go = (id) => (event) => {
    event.preventDefault()
    setOpen(false)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}`}>
      <div className="header-inner">
        <a href="#accueil" className="brand" onClick={go('accueil')} aria-label="Retour en haut">
          <LogoMark />
          <span className="brand-text">
            <b>{[profile.firstName, profile.lastName].filter(Boolean).join(' ')}</b>
            <span>{profile.role}</span>
          </span>
        </a>

        <nav className="main-nav" aria-label="Navigation principale">
          {navItems.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={go(item.id)}
              className={active === item.id ? 'is-active' : undefined}
              aria-current={active === item.id ? 'true' : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <a className="header-cta" href="#contact" onClick={go('contact')}>
          Discutons <Icon name="arrow" width="14" height="14" />
        </a>

        <button
          className="menu-toggle"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
        >
          <Icon name={open ? 'close' : 'menu'} width="22" height="22" />
        </button>
      </div>

      <div className={`mobile-menu${open ? ' is-open' : ''}`}>
        {navItems.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            onClick={go(item.id)}
            className={active === item.id ? 'is-active' : undefined}
          >
            {item.label}
          </a>
        ))}
        <a className="mobile-cta" href="#contact" onClick={go('contact')}>
          Discutons
        </a>
      </div>
    </header>
  )
}
