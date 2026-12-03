import { useEffect, useState } from 'react'
import { api } from '../../lib/api.js'
import { AdminSection, Button, Field, TextInput, Toggle, Loading, useToast } from '../ui.jsx'

export default function GithubSection() {
  const [settings, setSettings] = useState(null)
  const [repos, setRepos] = useState(null)
  const [username, setUsername] = useState('')
  const [busy, setBusy] = useState(false)
  const [readmeBusy, setReadmeBusy] = useState(null)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('all')
  const toast = useToast()

  const load = async () => {
    try {
      setError(null)
      const [s, r] = await Promise.all([
        api('/admin/github/settings', { auth: true }),
        api('/admin/github/repos', { auth: true }),
      ])
      setSettings(s)
      setUsername(s.username)
      setRepos(r)
    } catch (e) {
      setError(e.message)
    }
  }

  useEffect(() => {
    load()
  }, [])

  if (error) return <AdminSection title="GitHub"><Loading error={error} onRetry={load} /></AdminSection>
  if (!settings || !repos) return <AdminSection title="GitHub"><Loading onRetry={load} /></AdminSection>

  const saveUsername = async () => {
    setBusy(true)
    try {
      await api('/admin/github/settings', { method: 'PUT', auth: true, body: { username } })
      toast.show('Nom d’utilisateur enregistré')
      await load()
    } catch (e) {
      toast.show(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const sync = async () => {
    setBusy(true)
    try {
      const res = await api('/admin/github/sync', { method: 'POST', auth: true, body: { username } })
      toast.show(
        `${res.total} dépôts · ${res.created} ajoutés, ${res.refreshed} mis à jour` +
          (res.readmesUpdated ? `, ${res.readmesUpdated} README actualisé(s)` : ''),
      )
      await load()
    } catch (e) {
      toast.show(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const refreshReadme = async (repo) => {
    setReadmeBusy(repo.id)
    try {
      await api(`/admin/projects/${repo.id}/reset-readme`, { method: 'POST', auth: true })
      toast.show(`README de « ${repo.title} » rafraîchi depuis GitHub`)
      await load()
    } catch (e) {
      toast.show(e.message, 'error')
    } finally {
      setReadmeBusy(null)
    }
  }

  const toggle = async (repo, field) => {
    const next = repo[field] ? 0 : 1
    setRepos(repos.map((r) => (r.id === repo.id ? { ...r, [field]: next } : r)))
    try {
      await api(`/admin/github/repos/${repo.id}`, {
        method: 'PATCH',
        auth: true,
        body: { [field]: next },
      })
    } catch (e) {
      setRepos(repos.map((r) => (r.id === repo.id ? { ...r, [field]: repo[field] } : r)))
      toast.show(e.message, 'error')
    }
  }

  const filtered = repos.filter((r) => {
    if (filter === 'visible') return !r.hidden
    if (filter === 'hidden') return !!r.hidden
    if (filter === 'forks') return !!r.is_fork
    return true
  })

  return (
    <AdminSection
      title="GitHub"
      description="Les dépôts (et forks) sont importés dans tes projets à chaque synchronisation, avec leur README. Tu peux ensuite modifier chaque projet dans l'onglet Projets."
      actions={
        <Button onClick={sync} disabled={busy || !username}>
          {busy ? '…' : '↻ Synchroniser'}
        </Button>
      }
    >
      <div className="af-panel">
        <div className="af-grid2">
          <Field
            label="Nom d'utilisateur GitHub"
            hint="Un dépôt par projet ; les forks sont marqués « fork »."
          >
            <TextInput value={username} onChange={setUsername} placeholder="sousampere" />
          </Field>
          <div className="af-token-state">
            <span className="af-label">Token GitHub</span>
            <p className={`af-token-badge${settings.tokenConfigured ? ' is-on' : ''}`}>
              {settings.tokenConfigured ? 'Configuré via .env' : 'Non configuré via .env'}
            </p>
            <p className="af-hint">
              Le token est lu depuis la variable <code>GITHUB_TOKEN</code> du fichier{' '}
              <code>.env</code> du backend — il n'est jamais stocké en base ni renvoyé par l'API.
            </p>
          </div>
        </div>
        <div className="af-panel-actions">
          <Button onClick={saveUsername} disabled={busy}>Enregistrer</Button>
        </div>
      </div>

      <div className="af-toolbar">
        <div className="af-filters">
          {['all', 'visible', 'hidden', 'forks'].map((f) => (
            <button
              key={f}
              type="button"
              className={`af-chip${filter === f ? ' is-active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {{ all: 'Tous', visible: 'Visibles', hidden: 'Masqués', forks: 'Forks' }[f]}
            </button>
          ))}
        </div>
        <span className="af-count">
          {repos.length === 0 ? 'Aucun dépôt — lance une synchronisation' : `${filtered.length} dépôt(s)`}
        </span>
      </div>

      <div className="af-repos">
        {filtered.map((r) => (
          <div className={`af-repo${r.hidden ? ' is-hidden' : ''}`} key={r.id}>
            <div className="af-repo-main">
              <div className="af-repo-title">
                <span>{r.title}</span>
                {r.is_fork ? <span className="af-badge">fork</span> : null}
                {r.pinned ? <span className="af-badge af-badge-pin">épinglé</span> : null}
                {r.edited ? <span className="af-badge af-badge-edited">modifié</span> : null}
                {r.language ? <span className="af-badge af-badge-lang">{r.language}</span> : null}
              </div>
              <p>{r.description || <em>Sans description</em>}</p>
              <div className="af-repo-meta">
                <span>★ {r.stars}</span>
                <span>⑂ {r.forks}</span>
                {r.pushed_at && <span>maj {String(r.pushed_at).slice(0, 10)}</span>}
              </div>
            </div>
            <div className="af-repo-controls">
              <Button
                variant="ghost"
                onClick={() => refreshReadme(r)}
                disabled={busy || readmeBusy === r.id}
                title="Récupérer le README de ce dépôt depuis GitHub"
              >
                {readmeBusy === r.id ? '…' : '↻ README'}
              </Button>
              <label className="af-control">
                <span>Visible</span>
                <Toggle
                  checked={!r.hidden}
                  onChange={() => toggle(r, 'hidden')}
                  label={`Afficher ${r.title} sur le site`}
                />
              </label>
            </div>
          </div>
        ))}
      </div>
      {toast.node}
    </AdminSection>
  )
}
