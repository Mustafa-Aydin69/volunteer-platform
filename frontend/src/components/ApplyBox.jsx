import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Link, useLocation } from 'react-router-dom'
import { applyToProject, listMyApplications } from '../api/volunteer.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { useAsync } from '../hooks/useAsync.js'
import { usePending } from '../hooks/usePending.js'
import { collapse } from '../motion/easing.js'
import Alert from './Alert.jsx'
import { Seats, seatNote } from './ProjectRow.jsx'
import StatusBadge from './StatusBadge.jsx'
import { useToast } from './Toast.jsx'

const MOTIVATION_MAX = 1000

const STATUS_TEXT = {
  PENDING: 'Kuruluş başvurunu değerlendiriyor.',
  APPROVED: 'Başvurun onaylandı. Çalıştığın saatleri "Saatlerim" sayfasından kaydedebilirsin.',
  REJECTED: 'Başvurun bu proje için kabul edilmedi.',
}

// The latest application decides what the volunteer sees; a withdrawn one lets them apply again.
function currentApplication(applications, projectId) {
  return applications
    .filter((a) => a.projectId === projectId)
    .sort((a, b) => b.appliedAt.localeCompare(a.appliedAt))[0]
}

function ApplyForm({ project, onApplied, onCancel }) {
  const [motivation, setMotivation] = useState('')
  const [run, pending, error] = usePending(() => applyToProject(project.id, motivation.trim()))

  const submit = async (event) => {
    event.preventDefault()
    const result = await run()
    if (result.ok) onApplied()
  }

  return (
    <form className="form" onSubmit={submit}>
      <div className="fld">
        <label htmlFor="motivation">Neden katılmak istiyorsun?</label>
        <textarea id="motivation" className="inp" required autoFocus placeholder="Kuruluşa kısa bir not yaz" maxLength={MOTIVATION_MAX} value={motivation} onChange={(e) => setMotivation(e.target.value)} />
        <span className="help num">{motivation.length}/{MOTIVATION_MAX}</span>
      </div>
      <Alert>{error?.message}</Alert>
      <button type="submit" className="btn btn-primary" disabled={pending || !motivation.trim()}>
        {pending && <span className="spin" aria-hidden="true" />}
        {pending ? 'Gönderiliyor' : 'Başvuruyu gönder'}
      </button>
      <button type="button" className="btn btn-ghost" onClick={onCancel}>Vazgeç</button>
    </form>
  )
}

function VolunteerAction({ project, applications, onApplied }) {
  const [open, setOpen] = useState(false)
  const [justApplied, setJustApplied] = useState(false)
  const toast = useToast()
  if (applications.loading && !applications.data) return <span className="spin" aria-hidden="true" />
  if (applications.error) return <Alert>{applications.error.message}</Alert>

  const current = currentApplication(applications.data, project.id)
  if (current && current.status !== 'WITHDRAWN') {
    return (
      <div className="done">
        <span className={`done-mark ms ${justApplied ? 'pop' : ''}`} aria-hidden="true">check</span>
        <div>
          <StatusBadge status={current.status} />
          <p>{STATUS_TEXT[current.status]}</p>
          {current.rejectionReason && <p>Neden: {current.rejectionReason}</p>}
        </div>
      </div>
    )
  }
  if (project.completed || project.status !== 'PUBLISHED') {
    return <button type="button" className="btn btn-ghost" disabled>Başvurular kapandı</button>
  }
  if (project.remainingQuota <= 0) {
    return <button type="button" className="btn btn-ghost" disabled>Kontenjan doldu</button>
  }

  const applied = () => {
    setJustApplied(true)
    toast('Başvurun gönderildi')
    onApplied()
  }
  return (
    <AnimatePresence initial={false} mode="wait">
      {open ? (
        <motion.div key="form" {...collapse}>
          <ApplyForm project={project} onApplied={applied} onCancel={() => setOpen(false)} />
        </motion.div>
      ) : (
        <motion.button key="open" type="button" className="btn btn-primary" onClick={() => setOpen(true)} exit={{ opacity: 0, transition: { duration: 0.1 } }}>
          Bu projeye başvur <span className="ms" aria-hidden="true">arrow_forward</span>
        </motion.button>
      )}
    </AnimatePresence>
  )
}

function ApplyPanel({ project, applications }) {
  const { user } = useAuth()
  const location = useLocation()
  const note = seatNote(project)
  const mine = applications && currentApplication(applications.data || [], project.id)
  const waiting = mine?.status === 'PENDING'

  return (
    <aside className="apply enter" style={{ '--i': 3 }} aria-label="Başvuru">
      <div className="apply-count">
        <b className="num">{project.approvedCount}</b>
        <span>/ {project.quota} yer dolu</span>
      </div>
      <Seats quota={project.quota} approved={project.approvedCount} size="lg" waiting={waiting} />
      <div className="legend">
        <span><i className="seat on" />Onaylı</span>
        {waiting && <span><i className="seat wait" />Senin başvurun</span>}
        <span><i className="seat" />Boş</span>
      </div>
      <p className={`seat-note ${note.full ? 'full' : ''}`}>{note.text}</p>

      {!user && (
        <Link className="btn btn-primary" to="/login" state={{ from: location.pathname }}>
          Başvurmak için giriş yap
        </Link>
      )}
      {applications && <VolunteerAction project={project} applications={applications} onApplied={applications.reload} />}
    </aside>
  )
}

// Only volunteers have applications; the request lives here so the seats and the button agree.
function VolunteerPanel({ project }) {
  const applications = useAsync(listMyApplications, [])
  return <ApplyPanel project={project} applications={applications} />
}

export default function ApplyBox({ project }) {
  const { user } = useAuth()
  return user?.role === 'VOLUNTEER' ? <VolunteerPanel project={project} /> : <ApplyPanel project={project} />
}
