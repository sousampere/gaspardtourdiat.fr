import { useState } from 'react'
import { api, saveList } from '../../lib/api.js'
import { AdminSection, Button, Field, TextInput, ListEditor, useAsync, Loading, useToast } from '../ui.jsx'

export default function AboutSection() {
  const { data, reload, setData } = useAsync(async () => {
    const [about, skills, facts] = await Promise.all([
      api('/admin/about', { auth: true }),
      api('/admin/skills', { auth: true }),
      api('/admin/facts', { auth: true }),
    ])
    return { about: about.about, skills, facts }
  }, [])
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  if (!data) return <AdminSection title="À propos"><Loading onRetry={reload} /></AdminSection>

  const save = async () => {
    setSaving(true)
    try {
      await api('/admin/about', { method: 'PUT', auth: true, body: data.about })
      await saveAll()
      toast.show('Section enregistrée')
      reload()
    } catch (e) {
      toast.show(e.message, 'error')
    } finally {
      setSaving(false)
    }
  }
  const saveAll = async () => {
    await saveList('/admin/skills', data.skills)
    await saveList('/admin/facts', data.facts)
  }

  return (
    <AdminSection
      title="À propos"
      description="Le texte de présentation, les compétences et la fiche technique."
      actions={<Button onClick={save} disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</Button>}
    >
      <Field label="Titre"><TextInput value={data.about.heading} onChange={(v) => setData({ ...data, about: { ...data.about, heading: v } })} /></Field>
      <Field label="Paragraphe">
        <textarea
          className="af-input af-textarea"
          rows={5}
          value={data.about.paragraph}
          onChange={(e) => setData({ ...data, about: { ...data.about, paragraph: e.target.value } })}
        />
      </Field>

      <ListEditor
        title="Compétences"
        rows={data.skills}
        onChange={(skills) => setData({ ...data, skills })}
        blank={{ label: '' }}
        addLabel="Ajouter une compétence"
        renderRow={(row, _i, update) => (
          <TextInput value={row.label} onChange={(v) => update({ label: v })} placeholder="C++" />
        )}
      />

      <ListEditor
        title="Fiche technique"
        rows={data.facts}
        onChange={(facts) => setData({ ...data, facts })}
        blank={{ label: '', value: '' }}
        addLabel="Ajouter une ligne"
        renderRow={(row, _i, update) => (
          <div className="af-inline2">
            <TextInput value={row.label} onChange={(v) => update({ label: v })} placeholder="Formation" />
            <TextInput value={row.value} onChange={(v) => update({ value: v })} placeholder="42 Paris" />
          </div>
        )}
      />
      {toast.node}
    </AdminSection>
  )
}
