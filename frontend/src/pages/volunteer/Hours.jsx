import { useState } from 'react'
import { Link } from 'react-router-dom'
import { deleteHourLog, listMyApplications, listMyHours } from '../../api/volunteer.js'
import AsyncView from '../../components/AsyncView.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import HourForm from '../../components/HourForm.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { dateParts, formatDate, formatHours, todayInIstanbul } from '../../utils/format.js'

// One dot per half hour, the same unit the home page uses to explain hours.
function HalfDots({ hours, status }) {
  const tone = { PENDING: 'wait', REJECTED: 'no' }[status] || ''
  return (
    <div className={`mini ${tone}`} aria-hidden="true">
      {Array.from({ length: Math.round(hours * 2) }, (_, i) => <i key={i} />)}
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

export default function Hours() {
  const hours = useAsync(listMyHours, [])
  const applications = useAsync(listMyApplications, [])
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  // Bumped after each new log so the create form remounts empty.
  const [formKey, setFormKey] = useState(0)
  const today = todayInIstanbul()

  const approved = (applications.data || []).filter((a) => a.status === 'APPROVED')
  const loggable = approved.filter((a) => a.projectStartDate <= today)

  const saved = () => {
    setEditing(null)
    setFormKey((k) => k + 1)
    hours.reload()
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Saatlerim</h1>
          <p>Proje günü çalıştığın saati gir; kuruluş onaylayınca belgene eklenir.</p>
        </div>
      </div>
      <div className="app-grid">
        <div className="panel">
          <div className="panel-head">
            <h2>{editing ? 'Kaydı düzenle' : 'Yeni kayıt'}</h2>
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
        </div>
        <div className="panel">
          <div className="panel-head">
            <h2>Kayıtlar</h2>
            <span className="help">Her nokta yarım saat</span>
          </div>
          <AsyncView state={hours} empty="Henüz saat kaydın yok" emptyText='İlk kaydını "Yeni kayıt" formundan ekleyebilirsin.'>
            {(logs) => (
              <div className="log-list">
                {logs.map((log) => <LogItem key={log.id} log={log} onEdit={setEditing} onDelete={setDeleting} />)}
              </div>
            )}
          </AsyncView>
        </div>
      </div>
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Kayıt silinsin mi?"
        text={deleting && `${formatDate(deleting.workDate)} tarihli ${formatHours(deleting.hours)} saatlik kayıt silinecek.`}
        confirmLabel="Sil"
        onConfirm={() => deleteHourLog(deleting.id)}
        onClose={() => setDeleting(null)}
        onDone={() => {
          if (editing?.id === deleting?.id) setEditing(null)
          hours.reload()
        }}
      />
    </>
  )
}
