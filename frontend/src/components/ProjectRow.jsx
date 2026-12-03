import { Link } from 'react-router-dom'
import { categoryStyle } from '../utils/category.js'
import { dateParts, formatDate } from '../utils/format.js'

// Dots stop being readable past a few dozen; bigger quotas fall back to the number alone.
const MAX_DOTS = 40

// `waiting` marks the viewer's own pending application on the first empty seat.
export function Seats({ quota, approved, size, waiting }) {
  if (quota > MAX_DOTS) return null
  return (
    <div className={`seats ${size === 'lg' ? 'seats-lg' : ''}`} aria-hidden="true">
      {Array.from({ length: quota }, (_, i) => (
        <i key={i} className={i < approved ? 'seat on' : waiting && i === approved ? 'seat wait pop' : 'seat'} />
      ))}
    </div>
  )
}

export function seatNote(project) {
  if (project.completed) return { text: 'Proje tamamlandı', full: true }
  if (project.remainingQuota <= 0) return { text: 'Kontenjan doldu', full: true }
  return { text: `${project.remainingQuota} yer boş`, full: false }
}

export default function ProjectRow({ project, to }) {
  const { day, month } = dateParts(project.startDate)
  const note = seatNote(project)
  return (
    <Link className="row" to={to}>
      <div className="date">
        <b className="num">{day}</b>
        <span>{month}</span>
      </div>
      <div>
        <h3>{project.title}</h3>
        <p className="meta">
          <span className="cat" style={categoryStyle(project.categoryName)}>{project.categoryName}</span>
          <span>{project.organizationName}</span>
          <span>{project.city}</span>
          <span className="num">{formatDate(project.startDate)} – {formatDate(project.endDate)}</span>
        </p>
      </div>
      <div className="seatcol">
        <Seats quota={project.quota} approved={project.approvedCount} />
        <p className={`seat-note ${note.full ? 'full' : ''}`}>{note.text}</p>
      </div>
      <span className="row-go" aria-hidden="true"><span className="ms">arrow_forward</span></span>
    </Link>
  )
}
