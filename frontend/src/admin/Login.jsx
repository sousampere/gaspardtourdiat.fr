import { useState } from 'react'
import { useAdminAuth } from './AdminAuth.jsx'
import { Icon, LogoMark } from '../components/Icon.jsx'

export default function Login() {
  const { login } = useAdminAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(username.trim(), password)
    } catch (err) {
      setError(err.message || 'Connexion impossible.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={submit}>
        <div className="login-brand">
          <LogoMark />
          <div>
            <b>Gaspard T.</b>
            <span>Espace d'administration</span>
          </div>
        </div>

        {error && <div className="login-error" role="alert">{error}</div>}

        <label className="af-field">
          <span className="af-label">Identifiant</span>
          <input
            className="af-input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            autoFocus
            required
          />
        </label>

        <label className="af-field">
          <span className="af-label">Mot de passe</span>
          <input
            className="af-input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>

        <button className="af-btn af-btn-fill login-submit" disabled={busy}>
          {busy ? 'Connexion…' : 'Se connecter'}
          {!busy && <Icon name="arrowRight" width="15" height="15" />}
        </button>

        <p className="login-note">
          Identifiants par défaut : <code>admin</code> / <code>admin</code> — à changer via les
          variables d'environnement.
        </p>
      </form>
    </div>
  )
}
