import { Icon } from './Icon.jsx'
import { TitleText, useSection } from './SectionTitle.jsx'
import { useSite } from '../SiteContext.js'

export default function Hero() {
  const { profile, stats, sections } = useSite()
  const section = useSection(sections, 'accueil')

  return (
    <section className="hero section" id="accueil">
      <div className="container hero-grid">
        <div className="hero-copy">
          <h1>
            {section.title.split('|').map((line, i) => (
              <span
                className={line.includes('*') ? 'title-line is-solid' : 'title-line is-outline'}
                key={i}
              >
                <TitleText text={line} accentClass="accent-solid" />
              </span>
            ))}
          </h1>
          <p className="lead">
            Étudiant à <b>{profile.school}</b>. Je développe des logiciels robustes et
            sécurisés, du <b>bas niveau en C</b> jusqu'aux interfaces web en <b>React</b>.
            Code propre, performance mesurée, zéro compromis.
          </p>
          <div className="hero-actions">
            <a className="btn fill" href="#projets">
              Voir mes projets <Icon name="arrowRight" width="16" height="16" />
            </a>
            <a className="btn ghost" href="#contact">
              Me contacter
            </a>
          </div>
        </div>

        <div className="portrait">
          <svg className="connect" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d="M8 20 C 26 18, 30 34, 42 38" />
            <path d="M94 34 C 78 32, 76 46, 66 48" />
            <path d="M12 78 C 28 76, 30 64, 42 62" />
          </svg>

          <span className="float f1" title="Sécurité">
            <Icon name="shield" width="25" height="25" />
          </span>
          <span className="float f2" title="Déploiement">
            <Icon name="deploy" width="25" height="25" />
          </span>
          <span className="float f3" title="Code">
            <Icon name="code" width="25" height="25" />
          </span>

          <div className={`blob${profile.photoUrl ? ' has-photo' : ''}`}>
            {profile.photoUrl ? (
              <img
                className="blob-photo"
                src={profile.photoUrl}
                alt={`${profile.firstName} ${profile.lastName}`}
              />
            ) : (
              <span className="mono">{profile.monogram}</span>
            )}
            <span className="avtag">// {profile.school}</span>
          </div>

          <div className="status">
            <i /> {profile.availability}
          </div>
        </div>
      </div>

      <div className="container">
        <div className="stats">
          {stats.map((s) => (
            <div key={s.label}>
              <b>{s.value}</b>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
