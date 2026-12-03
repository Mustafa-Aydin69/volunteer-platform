import { Link } from 'react-router-dom'
import { getAdminDashboard } from '../../api/admin.js'
import AsyncView from '../../components/AsyncView.jsx'
import StatCard from '../../components/StatCard.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { formatHours } from '../../utils/format.js'

export default function Dashboard() {
  const state = useAsync(getAdminDashboard, [])

  return (
    <AsyncView state={state}>
      {(d) => (
        <>
          <div className="app-head">
            <div>
              <h1>Yönetim</h1>
              <p>
                {d.pendingOrganizations > 0
                  ? `${d.pendingOrganizations} kuruluş onayını bekliyor.`
                  : 'Onay bekleyen kuruluş yok.'}
              </p>
            </div>
          </div>
          <div className="stat-grid">
            <StatCard value={d.volunteerCount} label="Gönüllü" />
            <StatCard value={d.organizationCount} label="Kuruluş" />
            <StatCard value={d.publishedProjects} label="Yayında proje" />
            <StatCard value={formatHours(d.totalApprovedHours)} label="Onaylı saat" />
            <StatCard value={d.certificateCount} label="Belge" />
            <StatCard value={d.disabledUsers} label="Pasif hesap" />
          </div>
          <div className="shortcuts">
            <Link className="shortcut" to="/admin/organizations">
              <span className="ms" aria-hidden="true">apartment</span>
              <b>Kuruluşlar <span className="num">({d.pendingOrganizations})</span></b>
              <span>Yeni kuruluşları onayla ya da nedenini yazarak reddet.</span>
            </Link>
            <Link className="shortcut" to="/admin/categories">
              <span className="ms" aria-hidden="true">category</span>
              <b>Kategoriler</b>
              <span>Projelerin seçebileceği kategorileri düzenle.</span>
            </Link>
            <Link className="shortcut" to="/admin/users">
              <span className="ms" aria-hidden="true">group</span>
              <b>Kullanıcılar</b>
              <span>Hesapları listele, gerekirse pasife al.</span>
            </Link>
          </div>
        </>
      )}
    </AsyncView>
  )
}
