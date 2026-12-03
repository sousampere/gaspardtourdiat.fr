import { useEffect, useState } from 'react'
import { SiteContext } from './SiteContext.js'
import { siteFallback } from './data/content.js'
import { api } from './lib/api.js'
import GradientASCII from './components/GradientASCII.jsx'
import Header from './components/Header.jsx'
import Hero from './components/Hero.jsx'
import Services from './components/Services.jsx'
import Resume from './components/Resume.jsx'
import Experiences from './components/Experiences.jsx'
import Projects from './components/Projects.jsx'
import About from './components/About.jsx'
import Contact from './components/Contact.jsx'

const asArray = (v) => (Array.isArray(v) ? v : [])

/** Turns the API's section array into a key → section map. */
function sectionsToMap(sections) {
  const map = { ...siteFallback.sections }
  for (const s of asArray(sections)) {
    if (!s?.key) continue
    map[s.key] = {
      title: s.title ?? '',
      subtitle: s.subtitle ?? '',
      kicker: s.kicker ?? '',
      intro: s.intro ?? '',
      ctaLabel: s.ctaLabel ?? '',
    }
  }
  return map
}

/** Keeps only the list keys, always as arrays. */
function normalize(data) {
  return {
    stats: asArray(data.stats),
    services: asArray(data.services),
    experience: asArray(data.experience),
    workExperience: asArray(data.workExperience),
  }
}

export default function PublicSite() {
  const [content, setContent] = useState(siteFallback)
  const [state, setState] = useState('loading') // loading | live | fallback

  useEffect(() => {
    let alive = true
    api('/content')
      .then((data) => {
        if (!alive) return
        // Merge over the fallback so a partial API response never leaves a
        // section without data (which would crash `.map`).
        setContent({
          ...siteFallback,
          ...normalize(data),
          profile: { ...siteFallback.profile, ...(data.profile || {}) },
          about: { ...siteFallback.about, ...(data.about || {}) },
          footer: {
            ...siteFallback.footer,
            ...(data.footer || {}),
            links: asArray(data.footer?.links).length
              ? asArray(data.footer.links)
              : asArray(siteFallback.footer.links),
          },
          sections: sectionsToMap(data.sections),
          projects: [
            ...asArray(data.projects),
            ...asArray(data.githubRepos).map((r) => ({ ...r })),
          ],
        })
        setState('live')
      })
      .catch(() => {
        if (alive) setState('fallback')
      })
    return () => {
      alive = false
    }
  }, [])

  return (
    <SiteContext.Provider value={content}>
      <div className="page-bg" aria-hidden="true">
        <GradientASCII
          className="page-ascii"
          colors={["#0d6106","#87c681","#559c5e","#0da14c"]}
          shape="horizon"
          characters=" =+xX0S8#@"
          cellSize={18}
          density={0.8}
          glow={0.55}
          depthOfField={0.58}
          flicker={0.08}
          softness={0.39}
          scale={1.1}
          flow={0.15}
          speed={0.35}
          grain={0.1}
          variation={3}
          scrambleRadius={0.27}
        />
        <svg className="shield-wm" viewBox="0 0 24 24" fill="none" stroke="#3ce07f" strokeWidth="1">
          <path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3z" />
          <circle cx="12" cy="12" r="2.6" />
          <path d="M12 9.4V6M9.6 13.5l-2 1.2M14.4 13.5l2 1.2" />
        </svg>
      </div>

      {state === 'fallback' && (
        <div className="offline-banner">
          Contenu local affiché — l'API n'est pas joignable.
        </div>
      )}

      <Header />
      <main>
        <Hero />
        <Services />
        <Resume />
        <Experiences />
        <Projects />
        <About />
        <Contact />
      </main>
    </SiteContext.Provider>
  )
}
