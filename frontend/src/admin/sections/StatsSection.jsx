import { useState } from 'react'
import { api, saveList } from '../../lib/api.js'
import { AdminSection, Button, TextInput, useAsync, Loading, useToast } from '../ui.jsx'

export default function StatsSection() {
  const { data, reload, setData } = useAsync(() => api('/admin/stats', { auth: true }), [])
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  if (!data) return <AdminSection title="Statistiques"><Loading onRetry={reload} /></AdminSection>

  const patch = (id, p) => setData(data.map((r) => (r.id === id ? { ...r, ...p } : r)))

  const save = async () => {
    setSaving(true)
    try {
      await saveList('/admin/stats', data)
      toast.show('Statistiques enregistrées')
      reload()
    } catch (e) {
      toast.show(e.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminSection
      title="Statistiques"
      description="Les quatre chiffres sous le hero."
      actions={<Button onClick={save} disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</Button>}
    >
      <div className="af-cards af-cards-4">
        {data.map((s) => (
          <div className="af-card" key={s.id}>
            <TextInput value={s.value} onChange={(v) => patch(s.id, { value: v })} placeholder="8+" />
            <TextInput value={s.label} onChange={(v) => patch(s.id, { label: v })} placeholder="Projets" />
          </div>
        ))}
      </div>
      {toast.node}
    </AdminSection>
  )
}
