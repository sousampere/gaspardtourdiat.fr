import { useState } from 'react'
import { api, saveList } from '../../lib/api.js'
import PhotoControl from '../PhotoControl.jsx'
import {
  AdminSection, Button, Field, TextInput, ListEditor, useAsync, Loading, useToast,
} from '../ui.jsx'

export default function ProfileSection({ show }) {
  const { data, reload, setData } = useAsync(async () => {
    const [prof, socials] = await Promise.all([
      api('/admin/profile', { auth: true }),
      api('/admin/socials', { auth: true }),
    ])
    return { profile: prof.profile, socials }
  }, [])
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  if (data === null) return <AdminSection title="Profil"><Loading onRetry={reload} /></AdminSection>

  const setField = (key) => (v) => setData({ ...data, profile: { ...data.profile, [key]: v } })

  const save = async () => {
    setSaving(true)
    try {
      await api('/admin/profile', { method: 'PUT', auth: true, body: data.profile })
      await saveList('/admin/socials', data.socials)
      toast.show('Profil enregistré')
      reload()
    } catch (e) {
      toast.show(e.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminSection
      title="Profil"
      description="Identité affichée dans le header, le hero et le contact."
      actions={<Button onClick={save} disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</Button>}
    >
      <PhotoControl
        photoUrl={data.profile.photo_url}
        monogram={data.profile.monogram}
        onChange={(url) => {
          setData({ ...data, profile: { ...data.profile, photo_url: url } })
          toast.show(url ? 'Photo mise à jour' : 'Photo supprimée')
          reload()
        }}
      />

      <div className="af-grid2">
        <Field label="Prénom"><TextInput value={data.profile.first_name} onChange={setField('first_name')} /></Field>
        <Field label="Nom"><TextInput value={data.profile.last_name} onChange={setField('last_name')} /></Field>
        <Field label="Monogramme" hint="Affiché dans le cercle du hero"><TextInput value={data.profile.monogram} onChange={setField('monogram')} maxLength={8} /></Field>
        <Field label="Rôle"><TextInput value={data.profile.role} onChange={setField('role')} /></Field>
        <Field label="École"><TextInput value={data.profile.school} onChange={setField('school')} /></Field>
        <Field label="Localisation"><TextInput value={data.profile.location} onChange={setField('location')} /></Field>
        <Field label="Disponibilité"><TextInput value={data.profile.availability} onChange={setField('availability')} /></Field>
        <Field label="Email"><TextInput value={data.profile.email} onChange={setField('email')} type="email" /></Field>
      </div>

      <ListEditor
        title="Réseaux sociaux"
        rows={data.socials}
        onChange={(socials) => setData({ ...data, socials })}
        blank={{ label: '', url: '' }}
        addLabel="Ajouter un réseau"
        renderRow={(row, _i, update) => (
          <div className="af-inline2">
            <TextInput value={row.label} onChange={(v) => update({ label: v })} placeholder="GitHub" />
            <TextInput value={row.url} onChange={(v) => update({ url: v })} placeholder="https://…" />
          </div>
        )}
      />
      {toast.node}
    </AdminSection>
  )
}
