import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { approveOrganization, listOrganizations, rejectOrganization } from '../../api/admin.js'
import Alert from '../../components/Alert.jsx'
import AsyncView from '../../components/AsyncView.jsx'
import ReasonDialog from '../../components/ReasonDialog.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import StatusTabs from '../../components/StatusTabs.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { usePending } from '../../hooks/usePending.js'
import { formatDateTime } from '../../utils/format.js'

const TABS = [['PENDING', 'Bekleyen'], ['APPROVED', 'Onaylı'], ['REJECTED', 'Reddedilen'], ['', 'Tümü']]

function OrganizationItem({ organization: o, onChanged, onReject }) {
  const [approve, approving, error] = usePending(() => approveOrganization(o.id))
  const approveNow = async () => {
    const result = await approve()
    if (result.ok) onChanged()
  }

  return (
    <div className="item">
      <div>
        <h3>{o.name}</h3>
        <div className="sub">
          <span>{o.contactName}</span>
          <span>{o.contactEmail}</span>
          <span>{o.city}</span>
          <span className="num">{formatDateTime(o.createdAt)}</span>
        </div>
        {o.description && <p className="note">{o.description}</p>}
        {o.rejectionReason && <p className="note">Red nedeni: {o.rejectionReason}</p>}
        <Alert>{error?.message}</Alert>
      </div>
      <div className="acts">
        {o.status === 'PENDING' ? (
          <>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onReject(o)}>Reddet</button>
            <button type="button" className="btn btn-primary btn-sm" onClick={approveNow} disabled={approving}>
              {approving && <span className="spin" aria-hidden="true" />}
              Onayla
            </button>
          </>
        ) : (
          <StatusBadge status={o.status} />
        )}
      </div>
    </div>
  )
}

export default function Organizations() {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? 'PENDING'
  const state = useAsync(() => listOrganizations(status), [status])
  const [rejecting, setRejecting] = useState(null)

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Kuruluşlar</h1>
          <p>Onaylanan kuruluş proje yayınlayabilir. Karar kesindir; kuruluşa e-postayla bildirilir.</p>
        </div>
      </div>
      <StatusTabs label="Kuruluş durumu" options={TABS} value={status} onChange={(v) => setParams({ status: v }, { replace: true })} />
      <AsyncView state={state} empty="Bu durumda kuruluş yok">
        {(organizations) => (
          <div className="panel">
            <div className="list">
              {organizations.map((o) => (
                <OrganizationItem key={o.id} organization={o} onChanged={state.reload} onReject={setRejecting} />
              ))}
            </div>
          </div>
        )}
      </AsyncView>
      <ReasonDialog
        open={Boolean(rejecting)}
        title={rejecting ? `${rejecting.name} reddedilsin mi?` : ''}
        onConfirm={(reason) => rejectOrganization(rejecting.id, reason)}
        onClose={() => setRejecting(null)}
        onDone={state.reload}
      />
    </>
  )
}
