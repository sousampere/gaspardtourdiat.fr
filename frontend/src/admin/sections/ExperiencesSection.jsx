import { useState } from 'react'
import { api, saveList } from '../../lib/api.js'
import { AdminSection, Button, TextInput, ListEditor, useAsync, Loading, useToast } from '../ui.jsx'

export default function ExperiencesSection() {
  const { data, reload, setData } = useAsync(() => api('/admin/experiences', { auth: true }), [])
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  if (!data) return <AdminSection title="Expériences"><Loading onRetry={reload} /></AdminSection>

  const save = async () => {
    setSaving(true)
    try {
      await saveList('/admin/experiences', data)
      toast.show('Expériences enregistrées')
      reload()
    } catch (e) {
      toast.show(e.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminSection
      title="Expériences"
      description="Les expériences professionnelles (stages, emplois), affichées sous le Parcours."
      actions={<Button onClick={save} disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</Button>}
    >
      <div className="af-note">
        Le <strong>Parcours</strong> reste réservé à la formation ; mettez ici les expériences pro.
      </div>
      <ListEditor
        rows={data}
        onChange={setData}
        blank={{ year: '', title: '', description: '', url: '' }}
        addLabel="Ajouter une expérience"
        renderRow={(row, _i, update) => (
          <div className="af-stack">
            <div className="af-inline3">
              <TextInput value={row.year} onChange={(v) => update({ year: v })} placeholder="2025" />
              <TextInput value={row.title} onChange={(v) => update({ title: v })} placeholder="Stage — développeur" />
              <TextInput value={row.description} onChange={(v) => update({ description: v })} placeholder="Entreprise, missions…" />
            </div>
            <TextInput
              value={row.url}
              onChange={(v) => update({ url: v })}
              placeholder="Lien (https://…) — vide : pas de flèche, ligne non cliquable"
            />
          </div>
        )}
      />
      {toast.node}
    </AdminSection>
  )
}
