import { Link } from 'react-router-dom'
import { getOrgDashboard } from '../../api/org.js'
import { useAuth } from '../../auth/AuthContext.jsx'
import AsyncView from '../../components/AsyncView.jsx'
import StatCard from '../../components/StatCard.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { formatHours } from '../../utils/format.js'

export default function Dashboard() {
  const { user } = useAuth()
  const state = useAsync(getOrgDashboard, [])
  const approved = user.organizationStatus === 'APPROVED'

  return (
    <AsyncView state={state}>
      {(d) => (
        <>
          <div className="app-head">
            <div>
              <h1>Merhaba {user.fullName.split(' ')[0]}</h1>
              <p>
                {d.pendingApplications + d.pendingHourLogs > 0
                  ? `${d.pendingApplications} başvuru ve ${d.pendingHourLogs} saat kaydı onayını bekliyor.`
                  : 'Bekleyen işin yok.'}
              </p>
            </div>
            {approved && (
              <Link className="btn btn-ink" to="/org/projects/new">
                <span className="ms" aria-hidden="true">add</span>Yeni proje
              </Link>
            )}
          </div>
          <div className="stat-grid">
            <StatCard value={d.publishedProjects} label="Yayında proje" />
            <StatCard value={d.draftProjects} label="Taslak" />
            <StatCard value={d.approvedApplications} label="Onaylı gönüllü" />
            <StatCard value={formatHours(d.approvedHours)} label="Onaylı saat" />
            <StatCard value={d.certificatesIssued} label="Verilen belge" />
          </div>
          <div className="shortcuts">
            <Link className="shortcut" to="/org/applications">
              <span className="ms" aria-hidden="true">how_to_reg</span>
              <b>Başvurular <span className="num">({d.pendingApplications})</span></b>
              <span>Bekleyen başvuruları onayla ya da nedenini yazarak reddet.</span>
            </Link>
            <Link className="shortcut" to="/org/hours">
              <span className="ms" aria-hidden="true">schedule</span>
              <b>Saat onayı <span className="num">({d.pendingHourLogs})</span></b>
              <span>Gönüllülerin girdiği saatleri kontrol et.</span>
            </Link>
            <Link className="shortcut" to="/org/certificates">
              <span className="ms" aria-hidden="true">workspace_premium</span>
              <b>Belgeler</b>
              <span>Biten projelerde katılım belgesi oluştur.</span>
            </Link>
          </div>
        </>
      )}
    </AsyncView>
  )
}
