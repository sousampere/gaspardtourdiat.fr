import { Suspense, lazy, useState } from 'react'
import { Icon } from './Icon.jsx'
import SectionHead from './SectionHead.jsx'
import { useSection } from './SectionTitle.jsx'
import { useSite } from '../SiteContext.js'

// The Markdown renderer is heavy: load it only when a project is opened.
const ProjectPanel = lazy(() => import('./ProjectPanel.jsx'))

export default function Projects() {
  const { projects, sections } = useSite()
  const section = useSection(sections, 'projets')
  const [selected, setSelected] = useState(null)

  return (
    <section className="section" id="projets">
      <div className="container">
        <SectionHead section={section} fallbackTitle="Projets sélectionnés" />

        <div className="projects">
          {projects.map((p) => (
            <button
              type="button"
              className={`proj${p.previewUrl ? ' has-preview' : ''}`}
              key={p.id ?? p.code ?? p.title}
              onClick={() => setSelected(p)}
              aria-haspopup="dialog"
            >
              <div className="proj-body">
                <div className="top">
                  <span className="num">
                    {p.pinned ? '★ ' : ''}
                    {p.code}
                  </span>
                </div>
                <h3>
                  <span className="dot" />
                  {p.title}
                </h3>
                <p>{p.description}</p>
                {p.tags?.length > 0 && (
                  <div className="tags">
                    {p.tags.map((t, i) => (
                      <span key={t + '-' + i}>{t}</span>
                    ))}
                  </div>
                )}
                <span className="proj-readme-flag">
                  {p.hasReadme ? 'Lire le README' : 'Voir le projet'}
                </span>
              </div>

              {p.previewUrl && (
                <div className="proj-preview">
                  <img
                    src={p.previewUrl}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      // A broken image shouldn't leave an empty box: drop the layout.
                      e.currentTarget.closest('.proj')?.classList.remove('has-preview')
                    }}
                  />
                </div>
              )}

              <span className="go" aria-hidden="true">
                <Icon name="arrow" width="16" height="16" />
              </span>
            </button>
          ))}
        </div>
      </div>

      {selected && (
        <Suspense fallback={null}>
          <ProjectPanel project={selected} onClose={() => setSelected(null)} />
        </Suspense>
      )}
    </section>
  )
}
