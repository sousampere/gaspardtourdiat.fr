import { useEffect, useState } from 'react'
import { Icon } from '../components/Icon.jsx'

/* ────────────────────────── Form fields ────────────────────────── */

export function Field({ label, hint, children }) {
  return (
    <label className="af-field">
      <span className="af-label">{label}</span>
      {children}
      {hint && <span className="af-hint">{hint}</span>}
    </label>
  )
}

export function TextInput({ value, onChange, ...rest }) {
  return <input className="af-input" value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest} />
}

export function TextArea({ value, onChange, rows = 3, ...rest }) {
  return (
    <textarea
      className="af-input af-textarea"
      rows={rows}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      {...rest}
    />
  )
}

export function Select({ value, onChange, options, ...rest }) {
  return (
    <select className="af-input" value={value} onChange={(e) => onChange(e.target.value)} {...rest}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )
}

export function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      className={`af-toggle${checked ? ' is-on' : ''}`}
      onClick={() => onChange(!checked)}
      aria-pressed={checked}
      aria-label={label}
    >
      <span className="af-toggle-knob" />
    </button>
  )
}

/* ────────────────────────── Buttons ────────────────────────── */

export function Button({ children, variant = 'fill', icon, ...rest }) {
  return (
    <button className={`af-btn af-btn-${variant}`} {...rest}>
      {icon && <Icon name={icon} width="15" height="15" />}
      {children}
    </button>
  )
}

/* ────────────────────────── Toast ────────────────────────── */

export function useToast() {
  const [toast, setToast] = useState(null)

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3200)
    return () => clearTimeout(t)
  }, [toast])

  const show = (message, type = 'success') => setToast({ message, type, id: Date.now() })

  const node = toast ? (
    <div className={`af-toast af-toast-${toast.type}`} role="status">
      {toast.type === 'success' ? '✓' : '!'} {toast.message}
    </div>
  ) : null

  return { show, node }
}

/* ────────────────────────── Async section state ────────────────────────── */

export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ loading: true, error: null, data: null })

  const reload = () => {
    setState((s) => ({ ...s, loading: true, error: null }))
    return fn()
      .then((data) => setState({ loading: false, error: null, data }))
      .catch((error) => setState({ loading: false, error: error.message, data: null }))
  }

  useEffect(() => {
    reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  return { ...state, reload, setData: (data) => setState((s) => ({ ...s, data })) }
}

export function Loading({ error, onRetry }) {
  if (error) {
    return (
      <div className="af-error">
        <p>Impossible de charger cette section : {error}</p>
        {onRetry && <Button variant="ghost" onClick={onRetry}>Réessayer</Button>}
      </div>
    )
  }
  return <div className="af-loading">Chargement…</div>
}

/* ────────────────────────── Repeatable list editor ────────────────────────── */

/**
 * Generic editable list with add / remove / reorder, backed by a parent's
 * array of rows. `renderRow(row, index, update)` renders one row.
 */
export function ListEditor({ rows, onChange, renderRow, blank, addLabel = 'Ajouter', title }) {
  const update = (index, patch) => onChange(rows.map((r, i) => (i === index ? { ...r, ...patch } : r)))

  const remove = (index) => {
    if (!window.confirm('Supprimer cette entrée ?')) return
    onChange(rows.filter((_, i) => i !== index))
  }

  const move = (index, dir) => {
    const next = [...rows]
    const target = index + dir
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next)
  }

  const add = () => onChange([...rows, { ...blank }])

  return (
    <div className="af-list">
      {title && <h3 className="af-list-title">{title}</h3>}
      {rows.map((row, i) => (
        <div className="af-list-row" key={row.id ?? `new-${i}`}>
          <div className="af-list-order">
            <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Monter">↑</button>
            <button type="button" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label="Descendre">↓</button>
          </div>
          <div className="af-list-body">{renderRow(row, i, (patch) => update(i, patch))}</div>
          <button type="button" className="af-remove" onClick={() => remove(i)} aria-label="Supprimer">
            <Icon name="close" width="15" height="15" />
          </button>
        </div>
      ))}
      <button type="button" className="af-add" onClick={add}>
        + {addLabel}
      </button>
    </div>
  )
}

/* ────────────────────────── Section shell ────────────────────────── */

export function AdminSection({ title, description, children, actions }) {
  return (
    <section className="af-section">
      <header className="af-section-head">
        <div>
          <h2>{title}</h2>
          {description && <p>{description}</p>}
        </div>
        <div className="af-section-actions">{actions}</div>
      </header>
      {children}
    </section>
  )
}
