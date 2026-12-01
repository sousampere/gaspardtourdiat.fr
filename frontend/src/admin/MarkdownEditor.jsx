import { useState } from 'react'
import Markdown from '../components/Markdown.jsx'

const SAMPLE = `# Mon projet

Une courte phrase qui présente le projet.

## Fonctionnalités

- Analyse des arguments
- Gestion des erreurs
- Tests unitaires

> Une citation ou un point clé.

\`\`\`bash
make && ./mon_projet
\`\`\`
`

/**
 * Markdown editor with live preview.
 * Tabs on narrow screens; side-by-side when there is room.
 */
export default function MarkdownEditor({ value, onChange, height = 420 }) {
  const [tab, setTab] = useState('write')
  const empty = !value?.trim()
  const shown = empty ? SAMPLE : value

  return (
    <div className="md-editor">
      <div className="md-toolbar">
        <div className="md-tabs">
          <button type="button" className={tab === 'write' ? 'is-active' : ''} onClick={() => setTab('write')}>
            Markdown
          </button>
          <button type="button" className={tab === 'preview' ? 'is-active' : ''} onClick={() => setTab('preview')}>
            Aperçu
          </button>
        </div>
        <span className="md-hint">
          {empty ? 'Aperçu de démonstration — ce champ est vide' : `${value.length} caractères`}
        </span>
      </div>

      <div className={`md-split md-tab-${tab}`}>
        <div className="md-pane md-write">
          <textarea
            className="md-input"
            style={{ minHeight: height }}
            value={value ?? ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={SAMPLE}
            spellCheck="false"
          />
        </div>
        <div className="md-pane md-preview" style={{ maxHeight: height + 40 }}>
          <div className={empty ? 'md-sample' : undefined}>
            <Markdown>{shown}</Markdown>
          </div>
        </div>
      </div>
    </div>
  )
}
