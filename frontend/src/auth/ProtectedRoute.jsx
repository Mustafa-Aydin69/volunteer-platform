import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext.jsx'
import { homePath } from './homePath.js'

export default function ProtectedRoute({ role }) {
  const { user, loading, bootError, retry } = useAuth()
  const location = useLocation()

  // Deciding before /me answers would bounce a logged-in user to the login page on refresh.
  if (loading) {
    return (
      <div className="page-state" role="status">
        <span className="spin" aria-hidden="true" /> Yükleniyor
      </div>
    )
  }
  if (bootError) {
    return (
      <div className="page-state" role="alert">
        <p>{bootError.message}</p>
        <button type="button" className="btn btn-ink btn-sm" onClick={retry}>Tekrar dene</button>
      </div>
    )
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (user.role !== role) return <Navigate to={homePath(user.role)} replace />
  return <Outlet />
}
