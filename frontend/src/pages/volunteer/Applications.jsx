import { useState } from 'react'
import { Link } from 'react-router-dom'
import { listMyApplications, withdrawApplication } from '../../api/volunteer.js'
import AsyncView from '../../components/AsyncView.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { formatDate, formatDateTime, todayInIstanbul } from '../../utils/format.js'

// Mirrors the backend rule: only an open application, and only before the project's first day.
function canWithdraw(application, today) {
  return ['PENDING', 'APPROVED'].includes(application.status) && application.projectStartDate > today
}

export default function Applications() {
  const state = useAsync(listMyApplications, [])
  const [target, setTarget] = useState(null)
  const today = todayInIstanbul()

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Başvurularım</h1>
          <p>Kuruluşun kararı burada görünür; e-postayla da haber verilir.</p>
        </div>
      </div>
      <AsyncView
        state={state}
        empty="Henüz başvurun yok"
        emptyText="Şehrindeki projelere göz at, yer olan birine başvur."
        emptyAction={<Link className="btn btn-primary btn-sm" to="/volunteer/projects">Projelere göz at</Link>}
      >
        {(applications) => (
          <div className="panel">
            <div className="list">
              {applications.map((a) => (
                <div key={a.id} className="item">
                  <div>
                    <h3><Link className="link" to={`/volunteer/projects/${a.projectId}`}>{a.projectTitle}</Link></h3>
                    <div className="sub">
                      <span>{a.organizationName}</span>
                      <span>{a.projectCity}</span>
                      <span className="num">{formatDate(a.projectStartDate)} – {formatDate(a.projectEndDate)}</span>
                    </div>
                    <p className="note">{a.motivation}</p>
                    {a.rejectionReason && <p className="note">Red nedeni: {a.rejectionReason}</p>}
                    <p className="sub num">Başvuru: {formatDateTime(a.appliedAt)}</p>
                  </div>
                  <div className="acts">
                    <StatusBadge status={a.status} />
                    {canWithdraw(a, today) && (
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTarget(a)}>Geri çek</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </AsyncView>
      <ConfirmDialog
        open={Boolean(target)}
        title="Başvuru geri çekilsin mi?"
        text={target && `"${target.projectTitle}" başvurun geri çekilecek. Proje başlamadan yeniden başvurabilirsin.`}
        confirmLabel="Geri çek"
        onConfirm={() => withdrawApplication(target.id)}
        onClose={() => setTarget(null)}
        onDone={state.reload}
      />
    </>
  )
}
