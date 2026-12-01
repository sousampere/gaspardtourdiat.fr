import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { api } from '../lib/api.js'
import { Icon } from '../components/Icon.jsx'
import Markdown from './Markdown.jsx'

/**
 * Slide-over panel showing a project's README (Markdown).
 * Escape closes it, the backdrop closes it, body scroll is locked.
 */
export default function ProjectPanel({ project, onClose }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)

  // Keep the latest onClose in a ref so the key/scroll effect runs only once.
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    let alive = true
    setLoading(true)
    setError(null)
    setData(null)

    api(`/projects/${project.id}`)
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false))

    return () => {
      alive = false
    }
  }, [project.id])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKey = (e) => {
      if (e.key === 'Escape') onCloseRef.current()
    }
    window.addEventListener('keydown', onKey)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  const title = data?.title || project.title
  const external = data?.href && data.href !== '#'

  // Rendered in <body>: `main` creates a stacking context, so an in-flow
  // panel would sit *under* the fixed header (z-index 100).
  return createPortal(
    <div className="readme-layer">
      <button className="readme-backdrop" onClick={onClose} aria-label="Fermer" tabIndex={-1} />

      <aside className="readme" role="dialog" aria-modal="true" aria-labelledby="readme-panel-title">
        <header className="readme-head">
          <div className="readme-head-main">
            <div className="readme-eyebrow">
              {data?.source === 'github' ? 'Dépôt GitHub' : 'Projet'}
              {data?.language ? <span className="readme-lang">{data.language}</span> : null}
            </div>
            <h2 id="readme-panel-title">{title}</h2>
            {data?.tags?.length > 0 && (
              <div className="readme-tags">
                {data.tags.map((t, i) => (
                  <span key={t + '-' + i}>{t}</span>
                ))}
              </div>
            )}
          </div>
          <button className="readme-close" onClick={onClose} autoFocus aria-label="Fermer">
            <Icon name="close" width="20" height="20" />
          </button>
        </header>

        <div className="readme-body">
          {loading && <p className="readme-state">Chargement du README…</p>}
          {error && <p className="readme-state is-error">Impossible de charger ce projet : {error}</p>}

          {!loading && !error && data && (
            <>
              {data.readme?.trim() ? (
                <Markdown>{data.readme}</Markdown>
              ) : (
                <p className="readme-state">
                  Pas encore de README pour ce projet.
                </p>
              )}
            </>
          )}
        </div>

        <footer className="readme-foot">
          {external ? (
            <a className="btn fill" href={data.href} target="_blank" rel="noreferrer">
              Voir la source <Icon name="arrow" width="15" height="15" />
            </a>
          ) : (
            <span className="readme-foot-note">Projet sans lien externe.</span>
          )}
        </footer>
      </aside>
    </div>,
    document.body,
  )
}
