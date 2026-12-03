import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { homePath } from '../auth/homePath.js'
import UserMenu from './UserMenu.jsx'

export default function PublicLayout() {
  const { user } = useAuth()
  return (
    <>
      <header className="topbar">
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
      <footer className="foot">
        <div className="wrap">
          <p className="foot-word" aria-hidden="true">imece<i>.</i></p>
          <div className="foot-row">
            <span>Herkes biraz, hep birlikte.</span>
            <span>BLM22441 dönem projesi</span>
          </div>
        </div>
      </footer>
    </>
  )
}
