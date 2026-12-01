import { Suspense, lazy, useEffect, useState } from 'react'
import { Icon } from './Icon.jsx'
import SectionHead from './SectionHead.jsx'
import { useSection } from './SectionTitle.jsx'
import { useSite } from '../SiteContext.js'

// The Markdown renderer is heavy: load it only when a project is opened.
const ProjectPanel = lazy(() => import('./ProjectPanel.jsx'))

// Three cards to start, then five more per click. The order already puts
// pinned projects first (see getVisibleProjects on the API side).
const FIRST_PAGE = 3
const PAGE_SIZE = 5

/** "2025-01-08" → "01/2025" (month + year is enough on a card). */
function monthYear(iso) {
  if (!iso) return ''
  const d = new Date(`${String(iso).slice(0, 10)}T00:00:00`)
  if (Number.isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('fr-FR', { month: '2-digit', year: 'numeric' }).format(d)
}

export default function Projects() {
  const { projects, sections } = useSite()
  const section = useSection(sections, 'projets')
  const [selected, setSelected] = useState(null)
  const [shown, setShown] = useState(FIRST_PAGE)

  const list = Array.isArray(projects) ? projects : []
  const visible = list.slice(0, shown)
  const remaining = list.length - visible.length

  // A sync (or an admin edit) can change the list: start over from the top.
  useEffect(() => {
    setShown(FIRST_PAGE)
  }, [list.length])

  return (
    <section className="section" id="projets">
      <div className="container">
        <SectionHead section={section} fallbackTitle="Projets sélectionnés" />

        <div className="projects">
          {visible.map((p) => (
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
                  {monthYear(p.createdOn) && (
                    <span className="date">{monthYear(p.createdOn)}</span>
                  )}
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

        {remaining > 0 && (
          <div className="projects-more">
            <button
              type="button"
              className="btn ghost"
              onClick={() => setShown((n) => n + PAGE_SIZE)}
            >
              Charger {Math.min(PAGE_SIZE, remaining)} projet
              {Math.min(PAGE_SIZE, remaining) > 1 ? 's' : ''} de plus
              <Icon name="arrowDown" width="15" height="15" />
            </button>
            <span className="projects-count" aria-live="polite">
              {visible.length} / {list.length}
            </span>
          </div>
        )}
      </div>

      {selected && (
        <Suspense fallback={null}>
          <ProjectPanel project={selected} onClose={() => setSelected(null)} />
        </Suspense>
      )}
    </section>
  )
}
