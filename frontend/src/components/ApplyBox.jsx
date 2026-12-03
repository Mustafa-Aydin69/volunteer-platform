import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { applyToProject, listMyApplications } from '../api/volunteer.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { useAsync } from '../hooks/useAsync.js'
import { usePending } from '../hooks/usePending.js'
import Alert from './Alert.jsx'
import { Seats, seatNote } from './ProjectRow.jsx'
import StatusBadge from './StatusBadge.jsx'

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

function ApplyForm({ project, onApplied }) {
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
        <textarea id="motivation" className="inp" required maxLength={MOTIVATION_MAX} value={motivation} onChange={(e) => setMotivation(e.target.value)} />
        <span className="help num">{motivation.length}/{MOTIVATION_MAX}</span>
      </div>
      <Alert>{error?.message}</Alert>
      <button type="submit" className="btn btn-primary" disabled={pending || !motivation.trim()}>
        {pending && <span className="spin" aria-hidden="true" />}
        Başvur
      </button>
    </form>
  )
}

function VolunteerAction({ project }) {
  const applications = useAsync(listMyApplications, [])
  if (applications.loading && !applications.data) return <span className="spin" aria-hidden="true" />
  if (applications.error) return <Alert>{applications.error.message}</Alert>

  const current = currentApplication(applications.data, project.id)
  if (current && current.status !== 'WITHDRAWN') {
    return (
      <div className="done">
        <StatusBadge status={current.status} />
        <p>{STATUS_TEXT[current.status]}</p>
        {current.rejectionReason && <p>Neden: {current.rejectionReason}</p>}
      </div>
    )
  }
  if (project.completed || project.status !== 'PUBLISHED') {
    return <button type="button" className="btn btn-ghost" disabled>Başvurular kapandı</button>
  }
  if (project.remainingQuota <= 0) {
    return <button type="button" className="btn btn-ghost" disabled>Kontenjan dolu</button>
  }
  return <ApplyForm project={project} onApplied={applications.reload} />
}

export default function ApplyBox({ project }) {
  const { user } = useAuth()
  const location = useLocation()
  const note = seatNote(project)

  return (
    <aside className="apply">
      <div className="apply-count">
        <b className="num">{project.approvedCount}/{project.quota}</b>
        <span>gönüllü onaylandı</span>
      </div>
      <Seats quota={project.quota} approved={project.approvedCount} size="lg" />
      <p className={`seat-note ${note.full ? 'full' : ''}`}>{note.text}</p>

      {!user && (
        <Link className="btn btn-primary" to="/login" state={{ from: location.pathname }}>
          Başvurmak için giriş yap
        </Link>
      )}
      {user?.role === 'VOLUNTEER' && <VolunteerAction project={project} />}
    </aside>
  )
}
