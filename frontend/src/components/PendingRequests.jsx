import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { approveApplication, approveHourLog, rejectApplication, rejectHourLog } from '../api/org.js'
import { usePending } from '../hooks/usePending.js'
import { EXPO_OUT, POWER_IN } from '../motion/easing.js'
import { formatDate, formatHours, initials } from '../utils/format.js'
import Alert from './Alert.jsx'
import AsyncView from './AsyncView.jsx'
import ReasonDialog from './ReasonDialog.jsx'
import { useToast } from './Toast.jsx'

// The decision chip stays on the row this long before the row leaves.
const SHOW_DECISION_MS = 1100

const KINDS = {
  applications: {
    label: 'Başvurular',
    approve: approveApplication,
    reject: rejectApplication,
    messages: { ok: 'Başvuru onaylandı', no: 'Başvuru reddedildi' },
    sub: (a) => `${a.projectTitle}, ${formatDate(a.appliedAt)}`,
    note: (a) => a.motivation,
  },
  hours: {
    label: 'Saat onayı',
    approve: approveHourLog,
    reject: rejectHourLog,
    messages: { ok: 'Saat kaydı onaylandı', no: 'Saat kaydı reddedildi' },
    sub: (l) => `${l.projectTitle}, ${formatDate(l.workDate)}`,
    note: (l) => l.note,
  },
}

function Request({ kind, item, index, decision, onApproved, onReject }) {
  const [approve, approving, error] = usePending(() => kind.approve(item.id))
  const approveNow = async () => {
    const result = await approve()
    if (result.ok) onApproved(item.id)
  }

  return (
    <motion.div className="req-wrap" exit={{ opacity: 0, x: 24, transition: { duration: 0.35, ease: POWER_IN } }}>
      <div className="req enter" style={{ '--i': index, '--enter-step': '50ms', '--enter-y': '14px' }}>
        <span className="avatar" aria-hidden="true">{initials(item.volunteerName)}</span>
        <div>
          <h3>{item.volunteerName}</h3>
          <span className="help">{kind.sub(item)}</span>
          {kind.note(item) && <p className="note">{kind.note(item)}</p>}
          {item.hours && (
            <>
              <div className="mini wait" aria-hidden="true">{Array.from({ length: Math.round(item.hours * 2) }, (_, i) => <i key={i} />)}</div>
              <span className="help num">{formatHours(item.hours)} saat</span>
            </>
          )}
          <Alert>{error?.message}</Alert>
        </div>
        <div className="acts">
          {decision ? (
            <span className={`chip pop ${decision}`}>{decision === 'ok' ? 'Onaylandı' : 'Reddedildi'}</span>
          ) : (
            <>
              <button type="button" className="btn btn-primary btn-sm" onClick={approveNow} disabled={approving}>
                {approving ? <span className="spin" aria-hidden="true" /> : <span className="ms" aria-hidden="true">check</span>}
                Onayla
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => onReject(item)}>Reddet</button>
            </>
          )}
        </div>
      </div>
    </motion.div>
  )
}

// The organization's two waiting queues as tabs. `queues` maps each kind to its useAsync result.
export default function PendingRequests({ queues, onChanged }) {
  const [tab, setTab] = useState('applications')
  const [decisions, setDecisions] = useState({})
  const [rejecting, setRejecting] = useState(null)
  const toast = useToast()
  const kind = KINDS[tab]
  const state = queues[tab]

  const decided = (id, decision) => {
    const key = `${tab}-${id}`
    setDecisions((prev) => ({ ...prev, [key]: decision }))
    toast(kind.messages[decision])
    setTimeout(() => {
      state.reload()
      onChanged()
    }, SHOW_DECISION_MS)
  }

  return (
    <div className="panel">
      <div className="otabs slide" role="group" aria-label="Onay bekleyenler">
        {Object.entries(KINDS).map(([key, k]) => (
          <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}>
            {k.label} <span className="badge num">{queues[key].data?.length ?? 0}</span>
            {tab === key && <motion.span layoutId="org-tab-bar" className="otab-bar" transition={{ duration: 0.4, ease: EXPO_OUT }} />}
          </button>
        ))}
      </div>
      {/* Keyed by tab: switching replays the row entrance instead of animating rows out. */}
      <AsyncView key={tab} state={state}>
        {(items) => (
          <div>
            <AnimatePresence>
              {items.map((item, i) => (
                <Request
                  key={item.id} kind={kind} item={item} index={i} decision={decisions[`${tab}-${item.id}`]}
                  onApproved={(id) => decided(id, 'ok')} onReject={setRejecting}
                />
              ))}
            </AnimatePresence>
            {items.length === 0 && (
              <div className="empty"><h3>Bekleyen iş yok</h3><p>Yeni başvuru ya da saat kaydı gelince burada görünür.</p></div>
            )}
          </div>
        )}
      </AsyncView>
      <ReasonDialog
        open={Boolean(rejecting)}
        title={rejecting ? `${rejecting.volunteerName} reddedilsin mi?` : ''}
        onConfirm={(reason) => kind.reject(rejecting.id, reason).then(() => rejecting.id)}
        onClose={() => setRejecting(null)}
        onDone={(id) => decided(id, 'no')}
      />
    </div>
  )
}
