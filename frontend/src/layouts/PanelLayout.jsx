import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { useShellScroll } from '../hooks/useShellScroll.js'
import UserMenu from './UserMenu.jsx'

const LINKS = {
  VOLUNTEER: [
    ['/volunteer', 'Özet'],
    ['/volunteer/projects', 'Projeler'],
    ['/volunteer/applications', 'Başvurularım'],
    ['/volunteer/hours', 'Saatlerim'],
    ['/volunteer/certificates', 'Belgelerim'],
  ],
  ORGANIZATION: [
    ['/org', 'Özet'],
    ['/org/projects', 'Projelerim'],
    ['/org/applications', 'Başvurular'],
    ['/org/hours', 'Saatler'],
    ['/org/certificates', 'Belgeler'],
  ],
  ADMIN: [
    ['/admin', 'Özet'],
    ['/admin/organizations', 'Kuruluşlar'],
    ['/admin/categories', 'Kategoriler'],
    ['/admin/users', 'Kullanıcılar'],
  ],
}

// Root links ("/org") would otherwise stay active on every child page.
const ROOTS = new Set(['/volunteer', '/org', '/admin'])

function OrgStatusBanner({ user }) {
  if (user.role !== 'ORGANIZATION' || user.organizationStatus === 'APPROVED') return null
  const rejected = user.organizationStatus === 'REJECTED'
  return (
    <div className={`banner ${rejected ? 'banner-danger' : ''}`} role="status">
      <div className="wrap banner-in">
        <span className="ms" aria-hidden="true">{rejected ? 'block' : 'hourglass_top'}</span>
        <p>
          {rejected
            ? `Kuruluş başvurun reddedildi. Neden: ${user.rejectionReason || 'belirtilmedi'}.`
            : 'Kuruluşun yönetici onayı bekliyor. Onaylanana kadar proje yayınlayamazsın.'}
        </p>
      </div>
    </div>
  )
}

export default function PanelLayout() {
  const { user } = useAuth()
  const scrolled = useShellScroll()
  return (
    <>
      <header className={`topbar ${scrolled ? 'scrolled' : ''}`}>
        <div className="wrap topbar-in">
          <Link className="logo" to="/" aria-label="imece ana sayfa">imece<i>.</i></Link>
          <UserMenu />
        </div>
        <nav className="wrap subnav" aria-label="Panel menüsü">
          {LINKS[user.role].map(([to, label]) => (
            <NavLink key={to} className="navlink" to={to} end={ROOTS.has(to)}>{label}</NavLink>
          ))}
        </nav>
      </header>
      <OrgStatusBanner user={user} />
      <main id="main" className="view wrap">
        <Outlet />
      </main>
    </>
  )
}
