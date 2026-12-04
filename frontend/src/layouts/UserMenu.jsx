import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { homePath } from '../auth/homePath.js'
import { initials } from '../utils/format.js'

export default function UserMenu() {
  const { user, logout } = useAuth()
  return (
    <span className="user">
      <Link className="user-link" to={`${homePath(user.role)}/account`} title="Hesabım" aria-label={`Hesabım: ${user.fullName}`}>
        <span className="avatar" aria-hidden="true">{initials(user.fullName)}</span>
        <span className="uname">{user.fullName}</span>
      </Link>
      <button type="button" className="icon-btn" onClick={logout} aria-label="Çıkış yap" title="Çıkış yap">
        <span className="ms" aria-hidden="true">logout</span>
      </button>
    </span>
  )
}
