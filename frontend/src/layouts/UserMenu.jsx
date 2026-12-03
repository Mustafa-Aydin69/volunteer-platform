import { useAuth } from '../auth/AuthContext.jsx'

function initials(fullName) {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toLocaleUpperCase('tr'))
    .join('')
}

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
