import { useRef, useState } from 'react'
import { api, uploadFile } from '../lib/api.js'

/**
 * Profile photo control: preview, upload, remove.
 * Uploads immediately (the file no longer exists in the browser after a
 * refresh), then asks the parent to reload the profile.
 */
export default function PhotoControl({ photoUrl, monogram, onChange }) {
  const inputRef = useRef(null)
  const [preview, setPreview] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const current = preview || photoUrl

  const pick = () => inputRef.current?.click()

  const handleFile = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = '' // allow re-picking the same file
    if (!file) return

    setError(null)

    if (!file.type.startsWith('image/')) {
      setError('Choisis un fichier image.')
      return
    }
    if (file.size > 3 * 1024 * 1024) {
      setError('Image trop lourde (max 3 Mo).')
      return
    }

    const localUrl = URL.createObjectURL(file)
    setPreview(localUrl)
    setBusy(true)
    try {
      const res = await uploadFile('/admin/upload/profile-photo', file)
      onChange?.(res.photo_url)
    } catch (e) {
      setError(e.message)
      setPreview(null)
    } finally {
      URL.revokeObjectURL(localUrl)
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!window.confirm('Supprimer la photo de profil ?')) return
    setBusy(true)
    setError(null)
    try {
      await api('/admin/upload/profile-photo', { method: 'DELETE', auth: true })
      setPreview(null)
      onChange?.(null)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="af-photo">
      <div className={`af-photo-frame${current ? ' has-image' : ''}`}>
        {current ? (
          <img src={current} alt="Photo de profil" />
        ) : (
          <span className="af-photo-mono">{monogram || '?'}</span>
        )}
        {busy && <div className="af-photo-busy">Envoi…</div>}
      </div>

      <div className="af-photo-side">
        <p className="af-label">Photo de profil</p>
        <p className="af-hint">
          JPG, PNG, WebP ou AVIF · max 3 Mo. Sans photo, le monogramme est affiché dans le cercle.
        </p>
        <div className="af-photo-actions">
          <button type="button" className="af-btn af-btn-fill" onClick={pick} disabled={busy}>
            {current ? 'Remplacer la photo' : 'Choisir une photo'}
          </button>
          {current && (
            <button type="button" className="af-btn af-btn-ghost" onClick={remove} disabled={busy}>
              Supprimer
            </button>
          )}
        </div>
        {error && <p className="af-photo-error">{error}</p>}
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          onChange={handleFile}
          hidden
        />
      </div>
    </div>
  )
}
