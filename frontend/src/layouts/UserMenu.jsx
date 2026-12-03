import { useAuth } from '../auth/AuthContext.jsx'
import { initials } from '../utils/format.js'

export default function UserMenu() {
  const { user, logout } = useAuth()
  return (
    <span className="user">
      <span className="avatar" aria-hidden="true">{initials(user.fullName)}</span>
      <span className="uname">{user.fullName}</span>
      <button type="button" className="icon-btn" onClick={logout} aria-label="Çıkış yap" title="Çıkış yap">
        <span className="ms" aria-hidden="true">logout</span>
      </button>
    </span>
  )
}
