import { useState } from 'react'
import { api, saveList } from '../../lib/api.js'
import { AdminSection, Button, Field, TextInput, ListEditor, useAsync, Loading, useToast } from '../ui.jsx'

export default function FooterSection() {
  const { data, reload, setData } = useAsync(async () => {
    const [footer, links] = await Promise.all([
      api('/admin/footer', { auth: true }),
      api('/admin/footer_links', { auth: true }),
    ])
    return { copyright: footer.copyright, note: footer.note, links }
  }, [])
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  if (!data) return <AdminSection title="Pied de page"><Loading onRetry={reload} /></AdminSection>

  const save = async () => {
    setSaving(true)
    try {
      await api('/admin/footer', {
        method: 'PUT',
        auth: true,
        body: { copyright: data.copyright, note: data.note },
      })
      await saveList('/admin/footer_links', data.links)
      toast.show('Pied de page enregistré')
      reload()
    } catch (e) {
      toast.show(e.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminSection
      title="Pied de page"
      description="Les textes et les liens affichés tout en bas du site."
      actions={<Button onClick={save} disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</Button>}
    >
      <div className="af-note">
        Jetons disponibles : <code>{'{year}'}</code>, <code>{'{name}'}</code>, <code>{'{city}'}</code>,{' '}
        <code>{'{email}'}</code>. Ex.&nbsp;: <code>© {'{year}'} {'{name}'}</code>.
      </div>

      <div className="af-inline2">
        <Field label="Texte de gauche">
          <TextInput
            value={data.copyright}
            onChange={(v) => setData({ ...data, copyright: v })}
            placeholder="© {year} {name}"
          />
        </Field>
        <Field label="Texte de droite">
          <TextInput
            value={data.note}
            onChange={(v) => setData({ ...data, note: v })}
            placeholder="Fait à {city} — v2.0"
          />
        </Field>
      </div>

      <ListEditor
        title="Liens"
        rows={data.links}
        onChange={(links) => setData({ ...data, links })}
        blank={{ label: '', url: '' }}
        addLabel="Ajouter un lien"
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
