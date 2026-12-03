import { Link } from 'react-router-dom'
import { getVolunteerDashboard } from '../../api/volunteer.js'
import { useAuth } from '../../auth/AuthContext.jsx'
import AsyncView from '../../components/AsyncView.jsx'
import StatCard from '../../components/StatCard.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { formatHours } from '../../utils/format.js'

export default function Dashboard() {
  const { user } = useAuth()
  const state = useAsync(getVolunteerDashboard, [])
  const firstName = user.fullName.split(' ')[0]

  return (
    <AsyncView state={state}>
      {(d) => (
        <>
          <div className="app-head">
            <div>
              <h1>Merhaba {firstName}</h1>
              <p>
                Şimdiye kadar {formatHours(d.approvedHours)} saat onaylandı.
                {d.pendingApplications > 0 && ` ${d.pendingApplications} başvurun yanıt bekliyor.`}
              </p>
            </div>
            <Link className="btn btn-ink" to="/volunteer/projects">
              <span className="ms" aria-hidden="true">search</span>Proje bul
            </Link>
          </div>
          <div className="stat-grid">
            <StatCard value={d.pendingApplications} label="Bekleyen başvuru" />
            <StatCard value={d.approvedApplications} label="Onaylı başvuru" />
            <StatCard value={formatHours(d.approvedHours)} label="Onaylı saat" />
            <StatCard value={formatHours(d.pendingHours)} label="Onay bekleyen saat" />
            <StatCard value={d.certificateCount} label="Belge" />
          </div>
          <div className="shortcuts">
            <Link className="shortcut" to="/volunteer/hours">
              <span className="ms" aria-hidden="true">schedule</span>
              <b>Saat gir</b>
              <span>Onaylı başvurunda çalıştığın günü kaydet.</span>
            </Link>
            <Link className="shortcut" to="/volunteer/applications">
              <span className="ms" aria-hidden="true">assignment</span>
              <b>Başvurularım</b>
              <span>Durumları gör, gerekirse geri çek.</span>
            </Link>
            <Link className="shortcut" to="/volunteer/certificates">
              <span className="ms" aria-hidden="true">workspace_premium</span>
              <b>Belgelerim</b>
              <span>Biten projelerin katılım belgeleri.</span>
            </Link>
          </div>
        </>
      )}
    </AsyncView>
  )
}
