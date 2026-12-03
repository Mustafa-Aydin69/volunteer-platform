import { Link } from 'react-router-dom'
import { getOrgDashboard, listOrgApplications, listOrgHours, listOrgProjects } from '../../api/org.js'
import { useAuth } from '../../auth/AuthContext.jsx'
import AsyncView from '../../components/AsyncView.jsx'
import PendingRequests from '../../components/PendingRequests.jsx'
import { Seats } from '../../components/ProjectRow.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { formatDate, formatHours, todayInIstanbul } from '../../utils/format.js'

// The soonest published project that has not ended: the one whose quota matters now.
function nextProject(projects) {
  const today = todayInIstanbul()
  return projects
    .filter((p) => p.status === 'PUBLISHED' && p.endDate >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))[0]
}

function QuotaPanel({ project }) {
  return (
    <div className="panel enter" style={{ '--i': 3 }}>
      <div className="panel-head"><h2>{project.title}</h2></div>
      <p className="help num">{formatDate(project.startDate)}</p>
      <Seats quota={project.quota} approved={project.approvedCount} size="lg" />
      <div className="apply-count"><b className="num">{project.approvedCount}</b><span>/ {project.quota} yer dolu</span></div>
    </div>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const summary = useAsync(getOrgDashboard, [])
  const applications = useAsync(() => listOrgApplications({ status: 'PENDING' }), [])
  const hours = useAsync(() => listOrgHours({ status: 'PENDING' }), [])
  const projects = useAsync(listOrgProjects, [])
  const approved = user.organizationStatus === 'APPROVED'

  const changed = () => {
    summary.reload()
    projects.reload()
  }

  return (
    <AsyncView state={summary}>
      {(d) => {
        const project = nextProject(projects.data || [])
        return (
          <>
            <div className="app-head">
              <div className="enter">
                <h1>{user.fullName}</h1>
                <p>Bekleyen işlerin burada. Onayladığın her başvuru bir yeri doldurur.</p>
              </div>
              {approved && (
                <Link className="btn btn-ink enter" style={{ '--i': 1 }} to="/org/projects/new">
                  <span className="ms" aria-hidden="true">add</span>Yeni proje
                </Link>
              )}
            </div>
            <div className="app-grid dash">
              <div className="enter" style={{ '--i': 2 }}>
                <PendingRequests queues={{ applications, hours }} onChanged={changed} />
              </div>
              <div className="side">
                {project && <QuotaPanel project={project} />}
                <div className="panel enter" style={{ '--i': 4 }}>
                  <h2>Genel</h2>
                  <div className="stats">
                    <div className="stat"><b className="num">{d.publishedProjects}</b><span>Yayında proje</span></div>
                    <div className="stat"><b className="num">{d.draftProjects}</b><span>Taslak</span></div>
                    <div className="stat"><b className="num">{d.approvedApplications}</b><span>Onaylı gönüllü</span></div>
                    <div className="stat"><b className="num">{formatHours(d.approvedHours)}</b><span>Onaylı saat</span></div>
                    <div className="stat"><b className="num">{d.certificatesIssued}</b><span>Belge</span></div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )
      }}
    </AsyncView>
  )
}
