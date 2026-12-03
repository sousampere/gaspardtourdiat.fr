import { useState } from 'react'
import { api } from '../../lib/api.js'
import { AdminSection, Button, Field, TextInput, TextArea, useAsync, Loading, useToast } from '../ui.jsx'
import { TitleText } from '../../components/SectionTitle.jsx'

const LABELS = {
  accueil: 'Accueil (hero)',
  services: 'Services',
  parcours: 'Parcours',
  experiences: 'Expériences',
  projets: 'Projets',
  apropos: 'À propos',
  contact: 'Contact',
}

const HELP = {
  accueil: 'Titre principal du hero.',
  services: 'Titre « Ce que je construis ».',
  parcours: 'Titre de la timeline de formation.',
  experiences: 'Titre de la timeline des expériences pro.',
  projets: 'Titre de la grille de projets.',
  apropos: 'Titre de la section profil.',
  contact: 'Titre du bloc de contact.',
}

export default function SectionsSection() {
  const { data, reload, setData } = useAsync(() => api('/admin/sections', { auth: true }), [])
  const [savingKey, setSavingKey] = useState(null)
  const toast = useToast()

  if (!data) return <AdminSection title="Sections"><Loading onRetry={reload} /></AdminSection>

  const patch = (key, p) => setData(data.map((s) => (s.key === key ? { ...s, ...p } : s)))

  const save = async (row) => {
    setSavingKey(row.key)
    try {
      await api(`/admin/sections/${row.key}`, {
        method: 'PUT',
        auth: true,
        body: {
          title: row.title,
          subtitle: row.subtitle,
          kicker: row.kicker,
          intro: row.intro ?? '',
          cta_label: row.cta_label ?? '',
        },
      })
      toast.show(`Titre « ${LABELS[row.key] || row.key} » enregistré`)
    } catch (e) {
      toast.show(e.message, 'error')
    } finally {
      setSavingKey(null)
    }
  }

  return (
    <AdminSection
      title="Sections"
      description="Les titres affichés en tête de chaque section du site."
    >
      <div className="af-note">
        Mise en forme des titres : <code>|</code> passe à la ligne, <code>*texte*</code> met le
        texte en couleur d'accent. Ex.&nbsp;: <code>Je construis|des systèmes|fiables &amp; *rapides*</code>
      </div>

      <div className="af-cards">
        {data.map((row) => (
          <div className="af-card" key={row.key}>
            <div className="af-card-head">
              <span className="af-code">{LABELS[row.key] || row.key}</span>
              <Button variant="ghost" onClick={() => save(row)} disabled={savingKey === row.key}>
                {savingKey === row.key ? '…' : 'Enregistrer'}
              </Button>
            </div>

            <div className={`af-section-fields${row.key === 'contact' ? '' : ' no-kicker'}`}>
              <Field label="Titre">
                <TextInput
                  value={row.title}
                  onChange={(v) => patch(row.key, { title: v })}
                  placeholder="Titre de la section"
                />
              </Field>
              {row.key === 'accueil' && (
                <div className="af-span">
                  <Field label="Message d'accroche (sous la punchline)">
                    <TextArea
                      value={row.intro}
                      onChange={(v) => patch(row.key, { intro: v })}
                      rows={3}
                      placeholder="Étudiant à 42 Paris. Je développe des logiciels…"
                    />
                  </Field>
                </div>
              )}
              <Field label={row.key === 'contact' ? 'Sur-titre' : 'Libellé (ex. 01 — SERVICES)'}>
                <TextInput
                  value={row.subtitle}
                  onChange={(v) => patch(row.key, { subtitle: v })}
                  placeholder={row.key === 'contact' ? 'Travaillons ensemble' : '01 — SERVICES'}
                />
              </Field>
              {row.key === 'contact' && (
                <>
                  <Field label="Texte secondaire">
                    <TextInput
                      value={row.kicker}
                      onChange={(v) => patch(row.key, { kicker: v })}
                      placeholder="Ouvert aux stages…"
                    />
                  </Field>
                  <Field label="Texte du bouton (vide = email)">
                    <TextInput
                      value={row.cta_label}
                      onChange={(v) => patch(row.key, { cta_label: v })}
                      placeholder="Me contacter"
                    />
                  </Field>
                </>
              )}
            </div>

            <div className="af-preview">
              <span className="af-preview-label">Aperçu</span>
              <span className={row.key === 'accueil' ? 'af-preview-hero' : 'af-preview-title'}>
                <TitleText text={row.title} accentClass="accent" />
              </span>
              {row.subtitle && <span className="af-preview-sub">{row.subtitle}</span>}
            </div>
            <p className="af-hint">{HELP[row.key]}</p>
          </div>
        ))}
      </div>
      {toast.node}
    </AdminSection>
  )
}
