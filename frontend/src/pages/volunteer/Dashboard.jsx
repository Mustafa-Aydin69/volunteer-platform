import { Link } from 'react-router-dom'
import { getVolunteerDashboard, listMyApplications, listMyCertificates, listMyHours } from '../../api/volunteer.js'
import { useAuth } from '../../auth/AuthContext.jsx'
import AsyncView from '../../components/AsyncView.jsx'
import CertCard from '../../components/CertCard.jsx'
import HoursPanel from '../../components/HoursPanel.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { formatDate, formatHours } from '../../utils/format.js'

// The dashboard is a summary; the full lists live on their own pages.
const SHOWN_APPLICATIONS = 4
const SHOWN_CERTIFICATES = 2

export default function Dashboard() {
  const { user } = useAuth()
  const summary = useAsync(getVolunteerDashboard, [])
  const hours = useAsync(listMyHours, [])
  const applications = useAsync(listMyApplications, [])
  const certificates = useAsync(listMyCertificates, [])
  const firstName = user.fullName.split(' ')[0]

  return (
    <AsyncView state={summary}>
      {(d) => (
        <>
          <div className="app-head">
            <div className="enter">
              <h1>Merhaba {firstName}</h1>
              <p>
                Şimdiye kadar {formatHours(d.approvedHours)} saat onaylandı.
                {d.pendingHours > 0 && ` ${formatHours(d.pendingHours)} saatin onay bekliyor.`}
              </p>
            </div>
            <div className="stats enter" style={{ '--i': 1 }}>
              <div className="stat"><b className="num">{d.pendingApplications + d.approvedApplications}</b><span>Açık başvuru</span></div>
              <div className="stat"><b className="num">{formatHours(d.approvedHours)}</b><span>Onaylı saat</span></div>
              <div className="stat"><b className="num">{d.certificateCount}</b><span>Belge</span></div>
            </div>
          </div>
          <div className="app-grid dash">
            <div className="enter" style={{ '--i': 2 }}>
              <HoursPanel title="Saatlerim" hours={hours} applications={applications} onChanged={summary.reload} />
            </div>
            <div className="side">
              <div className="panel enter" style={{ '--i': 3 }}>
                <div className="panel-head">
                  <h2>Başvurularım</h2>
                  <Link className="link" to="/volunteer/applications">Tümü <span className="ms" aria-hidden="true">arrow_outward</span></Link>
                </div>
                <AsyncView state={applications}>
                  {(list) => list.length === 0 ? (
                    <Link className="btn btn-primary btn-sm" to="/volunteer/projects">Projelere göz at</Link>
                  ) : (
                    <div>
                      {list.slice(0, SHOWN_APPLICATIONS).map((a) => (
                        <Link key={a.id} className="aitem" to={`/volunteer/projects/${a.projectId}`}>
                          <span><b>{a.projectTitle}</b><span className="help num">{formatDate(a.projectStartDate)}</span></span>
                          <StatusBadge status={a.status} />
                        </Link>
                      ))}
                    </div>
                  )}
                </AsyncView>
              </div>
              <div className="side enter" style={{ '--i': 4 }}>
                <AsyncView state={certificates}>
                  {(list) => (
                    <>
                      {list.slice(0, SHOWN_CERTIFICATES).map((c) => <CertCard key={c.id} certificate={c} />)}
                      <Link className="link" to="/volunteer/certificates">Tüm belgelerim <span className="ms" aria-hidden="true">arrow_outward</span></Link>
                    </>
                  )}
                </AsyncView>
              </div>
            </div>
          </div>
        </>
      )}
    </AsyncView>
  )
}
