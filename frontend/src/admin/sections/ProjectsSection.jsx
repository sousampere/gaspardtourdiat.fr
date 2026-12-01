import { Suspense, lazy, useEffect, useState } from 'react'
import { api } from '../../lib/api.js'
import { AdminSection, Button, Field, TextInput, TextArea, Toggle, Loading, useToast } from '../ui.jsx'

// Markdown editor + renderer are heavy; only load them on the Projets tab.
const MarkdownEditor = lazy(() => import('../MarkdownEditor.jsx'))

/** Local calendar day, matching the API's default for a new project. */
function today() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

const EMPTY = {
  id: null,
  code: 'PROJ',
  title: 'Nouveau projet',
  description: '',
  tags: [],
  href: '#',
  readme: '',
  hidden: 0,
  pinned: 0,
  created_on: today(),
  source: 'manual',
}

export default function ProjectsSection() {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [draft, setDraft] = useState(null)
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  const load = async () => {
    try {
      setError(null)
      const list = await api('/admin/projects', { auth: true })
      setRows(list)
      if (selectedId == null && list.length) {
        // Open on the project most likely to be edited: a GitHub one with a README.
        const firstWithReadme = list.find((p) => p.source === 'github' && p.readme?.trim())
        const chosen = firstWithReadme || list[0]
        setSelectedId(chosen.id)
        setDraft(chosen)
      } else if (selectedId != null) {
        const same = list.find((p) => p.id === selectedId)
        if (same) setDraft(same)
      }
    } catch (e) {
      setError(e.message)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (error) return <AdminSection title="Projets"><Loading error={error} onRetry={load} /></AdminSection>
  if (!rows) return <AdminSection title="Projets"><Loading onRetry={load} /></AdminSection>

  const select = (row) => {
    if (draft && draft.id !== row.id && isDirty(draft, rows)) {
      if (!window.confirm('Abandonner les modifications non enregistrées ?')) return
    }
    setSelectedId(row.id)
    setDraft(row)
  }

  const patch = (p) => setDraft({ ...draft, ...p })

  const save = async () => {
    setSaving(true)
    try {
      if (draft.id) {
        await api(`/admin/projects/${draft.id}`, {
          method: 'PUT',
          auth: true,
          body: {
            code: draft.code,
            title: draft.title,
            description: draft.description,
            tags: draft.tags,
            href: draft.href,
            readme: draft.readme,
            hidden: draft.hidden,
            pinned: draft.pinned,
            created_on: draft.created_on || '',
          },
        })
        toast.show(`« ${draft.title} » enregistré`)
      }
      await load()
    } catch (e) {
      toast.show(e.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const add = async () => {
    if (draft && isDirty(draft, rows) && !window.confirm('Abandonner les modifications non enregistrées ?')) return
    try {
      const { id } = await api('/admin/projects', { method: 'POST', auth: true, body: EMPTY })
      toast.show('Projet créé')
      await load()
      const created = (await api('/admin/projects', { auth: true })).find((p) => p.id === id)
      if (created) {
        setSelectedId(id)
        setDraft(created)
      }
    } catch (e) {
      toast.show(e.message, 'error')
    }
  }

  const remove = async (row) => {
    const msg =
      row.source === 'github'
        ? `Masquer « ${row.title} » ? Il reste lié à GitHub et reviendra à la prochaine synchronisation (masqué).`
        : `Supprimer définitivement « ${row.title} » ?`
    if (!window.confirm(msg)) return
    try {
      await api(`/admin/projects/${row.id}`, { method: 'DELETE', auth: true })
      toast.show(row.source === 'github' ? 'Projet masqué' : 'Projet supprimé')
      setSelectedId(null)
      setDraft(null)
      await load()
    } catch (e) {
      toast.show(e.message, 'error')
    }
  }

  const move = async (index, dir) => {
    const target = index + dir
    if (target < 0 || target >= rows.length) return
    const next = [...rows]
    ;[next[index], next[target]] = [next[target], next[index]]
    setRows(next)
    try {
      await api('/admin/projects/reorder', {
        method: 'POST',
        auth: true,
        body: { ids: next.map((r) => r.id) },
      })
      await load()
    } catch (e) {
      toast.show(e.message, 'error')
      await load()
    }
  }

  const resetReadme = async () => {
    if (!window.confirm('Récupérer le README depuis GitHub et écraser la version actuelle ?')) return
    setSaving(true)
    try {
      const { readme } = await api(`/admin/projects/${draft.id}/reset-readme`, {
        method: 'POST',
        auth: true,
      })
      setDraft({ ...draft, readme })
      toast.show('README récupéré depuis GitHub')
    } catch (e) {
      toast.show(e.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const dirty = draft?.id ? isDirty(draft, rows) : false

  return (
    <AdminSection
      title="Projets"
      description="Tous les projets affichés sur le site. Écris le README en Markdown : il s'ouvre dans un panneau quand on clique sur un projet."
      actions={<Button onClick={add}>+ Nouveau projet</Button>}
    >
      <div className="pj-layout">
        <div className="pj-list">
          {rows.map((row, i) => (
            <div className="pj-row" key={row.id}>
              <button
                type="button"
                className={`pj-item${row.id === selectedId ? ' is-active' : ''}${row.hidden ? ' is-hidden' : ''}`}
                onClick={() => select(row)}
              >
                <span className="pj-item-title">
                  {row.pinned ? '★ ' : ''}
                  {row.title}
                </span>
                <span className="pj-item-meta">
                  {row.source === 'github' ? 'GitHub' : 'Manuel'}
                  {row.readme?.trim() ? ' · README' : ''}
                  {row.hidden ? ' · masqué' : ''}
                </span>
              </button>
              <div className="pj-move">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Monter « ${row.title} »`}>↑</button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label={`Descendre « ${row.title} »`}>↓</button>
              </div>
            </div>
          ))}
        </div>

        <div className="pj-editor">
          {!draft ? (
            <p className="af-loading">Sélectionne un projet.</p>
          ) : (
            <>
              <div className="af-card-head">
                <span className="af-code">
                  {draft.source === 'github' ? `GitHub · ${draft.github_full_name || ''}` : 'Projet manuel'}
                </span>
                <div className="af-card-actions">
                  {draft.source === 'github' && draft.id && (
                    <Button variant="ghost" onClick={resetReadme} disabled={saving}>
                      ↻ README GitHub
                    </Button>
                  )}
                  <Button onClick={save} disabled={saving || !dirty}>
                    {saving ? '…' : dirty ? 'Enregistrer *' : 'Enregistré'}
                  </Button>
                  <button type="button" className="af-remove" onClick={() => remove(draft)} aria-label="Supprimer">
                    ✕
                  </button>
                </div>
              </div>

              <div className="pj-grid">
                <Field label="Libellé court"><TextInput value={draft.code} onChange={(v) => patch({ code: v })} placeholder="PROJ_01" /></Field>
                <Field label="Titre"><TextInput value={draft.title} onChange={(v) => patch({ title: v })} /></Field>
                <Field label="Lien (source, démo…)"><TextInput value={draft.href} onChange={(v) => patch({ href: v })} placeholder="https://…" /></Field>
                <Field
                  label="Date"
                  hint={
                    draft.source === 'github'
                      ? 'Date de création du dépôt GitHub (synchronisée).'
                      : 'Par défaut le jour de la création.'
                  }
                >
                  <input
                    type="date"
                    className="af-input"
                    value={(draft.created_on || '').slice(0, 10)}
                    onChange={(e) => patch({ created_on: e.target.value })}
                    disabled={draft.source === 'github'}
                  />
                </Field>
              </div>

              <Field label="Description (carte)">
                <TextArea value={draft.description} onChange={(v) => patch({ description: v })} rows={2} />
              </Field>

              <Field label="Tags" hint="Séparés par des virgules">
                <TextInput
                  value={(draft.tags || []).join(', ')}
                  onChange={(v) => patch({ tags: v.split(',').map((t) => t.trim()).filter(Boolean) })}
                  placeholder="C, Docker, Réseau"
                />
              </Field>

              <div className="pj-toggles">
                <label className="af-control">
                  <span>Visible sur le site</span>
                  <Toggle checked={!draft.hidden} onChange={(v) => patch({ hidden: v ? 0 : 1 })} label="Visibilité" />
                </label>
                <label className="af-control">
                  <span>Épinglé</span>
                  <Toggle checked={!!draft.pinned} onChange={(v) => patch({ pinned: v ? 1 : 0 })} label="Épinglé" />
                </label>
              </div>

              <div className="pj-readme-label">
                <span className="af-label">README (Markdown)</span>
                <span className="af-hint">
                  Affiché dans le panneau latéral du site au clic sur le projet.
                </span>
              </div>
              <Suspense fallback={<div className="af-loading">Chargement de l’éditeur…</div>}>
                <MarkdownEditor value={draft.readme} onChange={(v) => patch({ readme: v })} />
              </Suspense>
            </>
          )}
        </div>
      </div>
      {toast.node}
    </AdminSection>
  )
}

/** A project loaded from the API is "dirty" when draft differs on saved fields. */
function isDirty(draft, rows) {
  const saved = rows.find((r) => r.id === draft.id)
  if (!saved) return false
  return (
    saved.title !== draft.title ||
    saved.code !== draft.code ||
    saved.description !== draft.description ||
    saved.href !== draft.href ||
    saved.readme !== draft.readme ||
    (saved.tags || []).join(',') !== (draft.tags || []).join(',') ||
    !!saved.hidden !== !!draft.hidden ||
    !!saved.pinned !== !!draft.pinned ||
    (saved.created_on || '') !== (draft.created_on || '')
  )
}
