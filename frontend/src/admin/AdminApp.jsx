import { Navigate, Route, Routes, NavLink, Link } from 'react-router-dom'
import { AdminAuthProvider, useAdminAuth } from './AdminAuth.jsx'
import Login from './Login.jsx'
import ProfileSection from './sections/ProfileSection.jsx'
import StatsSection from './sections/StatsSection.jsx'
import ServicesSection from './sections/ServicesSection.jsx'
import ExperienceSection from './sections/ExperienceSection.jsx'
import ExperiencesSection from './sections/ExperiencesSection.jsx'
import FooterSection from './sections/FooterSection.jsx'
import ProjectsSection from './sections/ProjectsSection.jsx'
import AboutSection from './sections/AboutSection.jsx'
import GithubSection from './sections/GithubSection.jsx'
import SectionsSection from './sections/SectionsSection.jsx'
import './admin.css'

const TABS = [
  { to: 'sections', label: 'Sections', el: <SectionsSection /> },
  { to: 'profil', label: 'Profil', el: <ProfileSection /> },
  { to: 'statistiques', label: 'Statistiques', el: <StatsSection /> },
  { to: 'services', label: 'Services', el: <ServicesSection /> },
  { to: 'parcours', label: 'Parcours', el: <ExperienceSection /> },
  { to: 'experiences', label: 'Expériences', el: <ExperiencesSection /> },
  { to: 'projets', label: 'Projets', el: <ProjectsSection /> },
  { to: 'a-propos', label: 'À propos', el: <AboutSection /> },
  { to: 'pied-de-page', label: 'Pied de page', el: <FooterSection /> },
  { to: 'github', label: 'GitHub', el: <GithubSection /> },
]

function AdminLayout() {
  const { user, ready, logout } = useAdminAuth()

  if (!ready) return <div className="admin-boot">Chargement…</div>
  if (!user) return <Navigate to="/admin/login" replace />

  return (
    <div className="admin-shell">
      <aside className="admin-side">
        <div className="admin-brand">
          <Link to="/" className="admin-brand-link">GT<span>Admin</span></Link>
        </div>
        <nav className="admin-tabs">
          {TABS.map((t) => (
            <NavLink key={t.to} to={`/admin/${t.to}`} className={({ isActive }) => (isActive ? 'is-active' : '')}>
              {t.label}
            </NavLink>
          ))}
        </nav>
        <div className="admin-side-foot">
          <Link to="/" target="_blank" className="admin-view-site">Voir le site ↗</Link>
          <button type="button" className="admin-logout" onClick={logout}>Déconnexion</button>
        </div>
      </aside>

      <main className="admin-main">
        <Routes>
          <Route index element={<Navigate to="sections" replace />} />
          {TABS.map((t) => (
            <Route key={t.to} path={t.to} element={t.el} />
          ))}
          <Route path="*" element={<Navigate to="sections" replace />} />
        </Routes>
      </main>
    </div>
  )
}

function LoginRoute() {
  const { user, ready } = useAdminAuth()
  if (!ready) return <div className="admin-boot">Chargement…</div>
  if (user) return <Navigate to="/admin/sections" replace />
  return <Login />
}

export default function AdminApp() {
  return (
    <AdminAuthProvider>
      <Routes>
        <Route path="login" element={<LoginRoute />} />
        <Route path="*" element={<AdminLayout />} />
      </Routes>
    </AdminAuthProvider>
  )
}
