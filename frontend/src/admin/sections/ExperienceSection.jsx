import { useState } from 'react'
import { api, saveList } from '../../lib/api.js'
import { AdminSection, Button, TextInput, ListEditor, useAsync, Loading, useToast } from '../ui.jsx'

export default function ExperienceSection() {
  const { data, reload, setData } = useAsync(() => api('/admin/experience', { auth: true }), [])
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  if (!data) return <AdminSection title="Parcours"><Loading onRetry={reload} /></AdminSection>

  const save = async () => {
    setSaving(true)
    try {
      await saveList('/admin/experience', data)
      toast.show('Parcours enregistré')
      reload()
    } catch (e) {
      toast.show(e.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminSection
      title="Parcours"
      description="La timeline affichée avant les projets."
      actions={<Button onClick={save} disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</Button>}
    >
      <ListEditor
        rows={data}
        onChange={setData}
        blank={{ year: '', title: '', description: '', url: '' }}
        addLabel="Ajouter une étape"
        renderRow={(row, _i, update) => (
          <div className="af-stack">
            <div className="af-inline3">
              <TextInput value={row.year} onChange={(v) => update({ year: v })} placeholder="2026" />
              <TextInput value={row.title} onChange={(v) => update({ title: v })} placeholder="Titre" />
              <TextInput value={row.description} onChange={(v) => update({ description: v })} placeholder="Description" />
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
