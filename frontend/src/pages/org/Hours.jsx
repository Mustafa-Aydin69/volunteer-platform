import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { approveHourLog, listOrgHours, rejectHourLog } from '../../api/org.js'
import Alert from '../../components/Alert.jsx'
import AsyncView from '../../components/AsyncView.jsx'
import ProjectFilter from '../../components/ProjectFilter.jsx'
import ReasonDialog from '../../components/ReasonDialog.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import StatusTabs from '../../components/StatusTabs.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { usePending } from '../../hooks/usePending.js'
import { dateParts, formatHours } from '../../utils/format.js'

const TABS = [['PENDING', 'Bekleyen'], ['APPROVED', 'Onaylı'], ['REJECTED', 'Reddedilen'], ['', 'Tümü']]

function HourItem({ log, onChanged, onReject }) {
  const [approve, approving, error] = usePending(() => approveHourLog(log.id))
  const { day, month } = dateParts(log.workDate)
  const approveNow = async () => {
    const result = await approve()
    if (result.ok) onChanged()
  }

  return (
    <div className="log">
      <div className="date"><b className="num">{day}</b><span>{month}</span></div>
      <div>
        <h3>{log.volunteerName}</h3>
        <div className="sub">
          <span className="num">{formatHours(log.hours)} saat</span>
          <span>{log.projectTitle}</span>
        </div>
        {log.note && <p className="note">{log.note}</p>}
        {log.rejectionReason && <p className="note">Red nedeni: {log.rejectionReason}</p>}
        <Alert>{error?.message}</Alert>
      </div>
      <div className="log-side">
        {log.status === 'PENDING' ? (
          <div className="acts">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onReject(log)}>Reddet</button>
            <button type="button" className="btn btn-primary btn-sm" onClick={approveNow} disabled={approving}>
              {approving && <span className="spin" aria-hidden="true" />}
              Onayla
            </button>
          </div>
        ) : (
          <StatusBadge status={log.status} />
        )}
      </div>
    </div>
  )
}

export default function Hours() {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? 'PENDING'
  const projectId = params.get('projectId') ?? ''
  const state = useAsync(
    () => listOrgHours({ projectId, status }),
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
          <h1>Saat onayı</h1>
          <p>Onaylanan saatler gönüllünün belgesine yazılır. Bekleyen kayıt varken belge oluşturulamaz.</p>
        </div>
        <ProjectFilter value={projectId} onChange={(v) => setFilter('projectId', v)} />
      </div>
      <StatusTabs label="Saat kaydı durumu" options={TABS} value={status} onChange={(v) => setFilter('status', v)} />
      <AsyncView state={state} empty="Bu filtrede saat kaydı yok" emptyText="Başka bir durum ya da proje seçebilirsin.">
        {(logs) => (
          <div className="panel">
            <div className="log-list">
              {logs.map((log) => <HourItem key={log.id} log={log} onChanged={state.reload} onReject={setRejecting} />)}
            </div>
          </div>
        )}
      </AsyncView>
      <ReasonDialog
        open={Boolean(rejecting)}
        title={rejecting ? `${rejecting.volunteerName} kaydı reddedilsin mi?` : ''}
        onConfirm={(reason) => rejectHourLog(rejecting.id, reason)}
        onClose={() => setRejecting(null)}
        onDone={state.reload}
      />
    </>
  )
}
