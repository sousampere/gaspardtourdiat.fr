import { useState } from 'react'
import { api, saveList } from '../../lib/api.js'
import { AdminSection, Button, TextInput, TextArea, ListEditor, useAsync, Loading, useToast } from '../ui.jsx'

export default function ServicesSection() {
  const { data, reload, setData } = useAsync(() => api('/admin/services', { auth: true }), [])
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  if (!data) return <AdminSection title="Services"><Loading onRetry={reload} /></AdminSection>

  const save = async () => {
    setSaving(true)
    try {
      await saveList('/admin/services', data)
      toast.show('Services enregistrés')
      reload()
    } catch (e) {
      toast.show(e.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminSection
      title="Services"
      description="Les trois cartes « Ce que je construis »."
      actions={<Button onClick={save} disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</Button>}
    >
      <ListEditor
        rows={data}
        onChange={setData}
        blank={{ icon: 'box', title: '', description: '' }}
        addLabel="Ajouter un service"
        renderRow={(row, _i, update) => (
          <div className="af-stack">
            <div className="af-inline2">
              <TextInput value={row.icon} onChange={(v) => update({ icon: v })} placeholder="icône (server, globe, box…)" />
              <TextInput value={row.title} onChange={(v) => update({ title: v })} placeholder="Titre" />
            </div>
            <TextArea value={row.description} onChange={(v) => update({ description: v })} rows={2} placeholder="Description" />
          </div>
        )}
      />
      {toast.node}
    </AdminSection>
  )
}
