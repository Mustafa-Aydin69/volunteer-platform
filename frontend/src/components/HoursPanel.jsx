import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { deleteHourLog } from '../api/volunteer.js'
import { collapse } from '../motion/easing.js'
import { dateParts, formatDate, formatHours, todayInIstanbul } from '../utils/format.js'
import AsyncView from './AsyncView.jsx'
import ConfirmDialog from './ConfirmDialog.jsx'
import HourForm from './HourForm.jsx'
import StatusBadge from './StatusBadge.jsx'
import { useToast } from './Toast.jsx'

// One dot per half hour, the same unit the home page uses to explain hours.
function HalfDots({ hours, status }) {
  const tone = { PENDING: 'wait', REJECTED: 'no' }[status] || ''
  return (
    <div className={`mini ${tone}`} aria-hidden="true">
      {Array.from({ length: Math.round(hours * 2) }, (_, i) => <i key={i} style={{ '--i': i }} />)}
    </div>
  )
}

function LogItem({ log, onEdit, onDelete }) {
  const { day, month } = dateParts(log.workDate)
  return (
    <div className="log">
      <div className="date"><b className="num">{day}</b><span>{month}</span></div>
      <div>
        <h3>{log.projectTitle}</h3>
        <div className="sub">
          <span className="num">{formatHours(log.hours)} saat</span>
          <span>{log.organizationName}</span>
        </div>
        {log.note && <p className="note">{log.note}</p>}
        {log.rejectionReason && <p className="note">Red nedeni: {log.rejectionReason}</p>}
        <HalfDots hours={log.hours} status={log.status} />
      </div>
      <div className="log-side">
        <StatusBadge status={log.status} />
        {log.status === 'PENDING' && (
          <div className="acts">
            <button type="button" className="icon-btn" onClick={() => onEdit(log)} aria-label={`${formatDate(log.workDate)} kaydını düzenle`}>
              <span className="ms" aria-hidden="true">edit</span>
            </button>
            <button type="button" className="icon-btn danger" onClick={() => onDelete(log)} aria-label={`${formatDate(log.workDate)} kaydını sil`}>
              <span className="ms" aria-hidden="true">delete</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// A new row opens from zero height and a deleted one closes; rows present at first load stay still.
function LogList({ logs, onEdit, onDelete }) {
  const [initial] = useState(() => new Set(logs.map((l) => l.id)))
  return (
    <div className="log-list">
      <AnimatePresence initial={false}>
        {logs.map((log) => (
          <motion.div key={log.id} className={`log-wrap ${initial.has(log.id) ? '' : 'fresh'}`} {...collapse}>
            <LogItem log={log} onEdit={onEdit} onDelete={onDelete} />
          </motion.div>
        ))}
      </AnimatePresence>
      {logs.length === 0 && <p className="muted">Henüz saat kaydın yok.</p>}
    </div>
  )
}

// Hour form and list together: used by the hours page and the volunteer dashboard.
// `hours` and `applications` are useAsync results; onChanged lets the host refresh its totals.
export default function HoursPanel({ title, hours, applications, onChanged }) {
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  // Bumped after each new log so the create form remounts empty.
  const [formKey, setFormKey] = useState(0)
  const toast = useToast()
  const today = todayInIstanbul()

  const approved = (applications.data || []).filter((a) => a.status === 'APPROVED')
  const loggable = approved.filter((a) => a.projectStartDate <= today)

  const changed = () => {
    hours.reload()
    onChanged?.()
  }
  const saved = () => {
    toast(editing ? 'Kayıt güncellendi' : 'Saat kaydedildi, kuruluş onayını bekliyor')
    setEditing(null)
    setFormKey((k) => k + 1)
    changed()
  }

  return (
    <div className="panel">
      <div className="panel-head">
        <h2>{editing ? 'Kaydı düzenle' : title}</h2>
      </div>
      <AsyncView state={applications}>
        {() => {
          if (editing) {
            return <HourForm key={`edit-${editing.id}`} applications={approved} log={editing} onSaved={saved} onCancel={() => setEditing(null)} />
          }
          if (loggable.length === 0) {
            return (
              <div className="empty">
                <p>Saat girebilmek için başlamış bir projede onaylı başvurun olmalı.</p>
                <Link className="btn btn-ghost btn-sm" to="/volunteer/applications">Başvurularıma git</Link>
              </div>
            )
          }
          return <HourForm key={`new-${formKey}`} applications={loggable} onSaved={saved} />
        }}
      </AsyncView>
      <AsyncView state={hours}>
        {(logs) => <LogList logs={logs} onEdit={setEditing} onDelete={setDeleting} />}
      </AsyncView>
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Kayıt silinsin mi?"
        text={deleting && `${formatDate(deleting.workDate)} tarihli ${formatHours(deleting.hours)} saatlik kayıt silinecek.`}
        confirmLabel="Sil"
        onConfirm={() => deleteHourLog(deleting.id)}
        onClose={() => setDeleting(null)}
        onDone={() => {
          if (editing?.id === deleting?.id) setEditing(null)
          toast('Kayıt silindi')
          changed()
        }}
      />
    </div>
  )
}
