import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { approveApplication, listOrgApplications, rejectApplication } from '../../api/org.js'
import Alert from '../../components/Alert.jsx'
import AsyncView from '../../components/AsyncView.jsx'
import ProjectFilter from '../../components/ProjectFilter.jsx'
import ReasonDialog from '../../components/ReasonDialog.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import StatusTabs from '../../components/StatusTabs.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { usePending } from '../../hooks/usePending.js'
import { formatDate, formatDateTime } from '../../utils/format.js'

const TABS = [['PENDING', 'Bekleyen'], ['APPROVED', 'Onaylı'], ['REJECTED', 'Reddedilen'], ['WITHDRAWN', 'Geri çekilen'], ['', 'Tümü']]

function ApplicationItem({ application: a, onChanged, onReject }) {
  const [approve, approving, error] = usePending(() => approveApplication(a.id))
  const approveNow = async () => {
    const result = await approve()
    if (result.ok) onChanged()
  }

  return (
    <div className="item">
      <div>
        <h3>{a.volunteerName}</h3>
        <div className="sub">
          <span>{a.volunteerEmail}</span>
          <span>{a.volunteerCity}</span>
        </div>
        <div className="sub">
          <span>{a.projectTitle}</span>
          <span className="num">{formatDate(a.projectStartDate)}</span>
          <span className="num">Başvuru: {formatDateTime(a.appliedAt)}</span>
        </div>
        <p className="note">{a.motivation}</p>
        {a.rejectionReason && <p className="note">Red nedeni: {a.rejectionReason}</p>}
        <Alert>{error?.message}</Alert>
      </div>
      <div className="acts">
        {a.status === 'PENDING' ? (
          <>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onReject(a)}>Reddet</button>
            <button type="button" className="btn btn-primary btn-sm" onClick={approveNow} disabled={approving}>
              {approving && <span className="spin" aria-hidden="true" />}
              Onayla
            </button>
          </>
        ) : (
          <StatusBadge status={a.status} />
        )}
      </div>
    </div>
  )
}

export default function Applications() {
  // Filters live in the address bar, so "Başvurular" on a project row opens this page filtered.
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? 'PENDING'
  const projectId = params.get('projectId') ?? ''
  const state = useAsync(
    // Empty values are dropped by the client, so '' means "no filter".
    () => listOrgApplications({ projectId, status }),
    [projectId, status],
  )
  const [rejecting, setRejecting] = useState(null)

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params)
    next.set(key, value)
    setParams(next, { replace: true })
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Başvurular</h1>
          <p>Onayladığın her başvuru bir yeri doldurur; gönüllüye e-posta gider.</p>
        </div>
        <ProjectFilter value={projectId} onChange={(v) => setFilter('projectId', v)} />
      </div>
      <StatusTabs label="Başvuru durumu" options={TABS} value={status} onChange={(v) => setFilter('status', v)} />
      <AsyncView state={state} empty="Bu filtrede başvuru yok" emptyText="Başka bir durum ya da proje seçebilirsin.">
        {(applications) => (
          <div className="panel">
            <div className="list">
              {applications.map((a) => (
                <ApplicationItem key={a.id} application={a} onChanged={state.reload} onReject={setRejecting} />
              ))}
            </div>
          </div>
        )}
      </AsyncView>
      <ReasonDialog
        open={Boolean(rejecting)}
        title={rejecting ? `${rejecting.volunteerName} reddedilsin mi?` : ''}
        onConfirm={(reason) => rejectApplication(rejecting.id, reason)}
        onClose={() => setRejecting(null)}
        onDone={state.reload}
      />
    </>
  )
}
