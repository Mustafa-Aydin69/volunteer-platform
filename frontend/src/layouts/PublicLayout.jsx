import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { homePath } from '../auth/homePath.js'
import { useShellScroll } from '../hooks/useShellScroll.js'
import UserMenu from './UserMenu.jsx'

export default function PublicLayout() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const scrolled = useShellScroll()
  return (
    <>
      <header className={`topbar ${scrolled ? 'scrolled' : ''}`}>
        <div className="wrap topbar-in">
          <Link className="logo" to="/" aria-label="imece ana sayfa">imece<i>.</i></Link>
          <nav className="nav" aria-label="Ana menü">
            <NavLink className="navlink" to="/projects">Projeler</NavLink>
            {user ? (
              <>
                <NavLink className="navlink" to={homePath(user.role)}>Panelim</NavLink>
                <UserMenu />
              </>
            ) : (
              <>
                <NavLink className="navlink hide-sm" to="/login">Giriş yap</NavLink>
                <Link className="btn btn-ink btn-sm" to="/register">Aramıza katıl</Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main id="main" className="view wrap">
        <Outlet />
      </main>
      {pathname === '/' && (
        <footer className="foot">
          <div className="wrap">
            <p className="foot-word" aria-hidden="true">imece<i>.</i></p>
            <div className="foot-row">
              <span>Gönüllülük ve sosyal sorumluluk projeleri platformu</span>
              <span>BLM22441 dönem projesi</span>
            </div>
          </div>
        </footer>
      )}
    </>
  )
}
