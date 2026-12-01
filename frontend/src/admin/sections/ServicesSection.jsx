import { useEffect, useState } from 'react'
import { api, saveList } from '../../lib/api.js'
import { AdminSection, Button, TextInput, TextArea, ListEditor, useAsync, Loading, useToast } from '../ui.jsx'
import { Icon, isKnownIcon, SERVICE_ICONS } from '../../components/Icon.jsx'

export default function ServicesSection() {
  const { data, reload, setData } = useAsync(() => api('/admin/services', { auth: true }), [])
  const [saving, setSaving] = useState(false)
  const [knownIcons, setKnownIcons] = useState(null)
  const toast = useToast()

  // L'admin peut se permettre de charger le registre complet pour valider les noms.
  useEffect(() => {
    let ignore = false
    import('../../components/DynamicLucide.jsx')
      .then((m) => !ignore && setKnownIcons(m.ICON_NAMES))
      .catch(() => {})
    return () => {
      ignore = true
    }
  }, [])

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
              <div className="af-inline2" style={{ alignItems: 'center' }}>
                <span aria-hidden="true" style={{ display: 'inline-flex', flex: '0 0 auto' }}>
                  <Icon name={row.icon} width="20" height="20" />
                </span>
                <TextInput
                  value={row.icon}
                  onChange={(v) => update({ icon: v })}
                  placeholder="icône Lucide (ex. server, shield, rocket)"
                />
              </div>
              <TextInput value={row.title} onChange={(v) => update({ title: v })} placeholder="Titre" />
            </div>
            {knownIcons && !isKnownIcon(row.icon, knownIcons) && (
              <p className="af-hint">
                Icône inconnue. Parcours la bibliothèque sur{' '}
                <a href="https://lucide.dev/icons/" target="_blank" rel="noreferrer">lucide.dev/icons</a>{' '}
                et copie son nom (ex. {SERVICE_ICONS.join(', ')}).
              </p>
            )}
            <TextArea value={row.description} onChange={(v) => update({ description: v })} rows={2} placeholder="Description" />
          </div>
        )}
      />
      {toast.node}
    </AdminSection>
  )
}
