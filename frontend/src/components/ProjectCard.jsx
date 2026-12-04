import { Link } from 'react-router-dom'
import { categoryStyle } from '../utils/category.js'
import { dateParts } from '../utils/format.js'
import { Seats, seatNote } from './ProjectRow.jsx'

export default function ProjectCard({ project, to, index }) {
  const { day, month } = dateParts(project.startDate)
  const note = seatNote(project)
  return (
    <Link className="card enter" to={to} style={{ '--i': index, '--enter-step': '50ms', '--enter-y': '18px' }}>
      <div className="card-top">
        <span className="cat" style={categoryStyle(project.categoryName)}>{project.categoryName}</span>
        <span className="mono num card-date">{day} {month}</span>
      </div>
      <h3>{project.title}</h3>
      <p className="meta"><span>{project.organizationName}</span><span>{project.city}</span></p>
      <Seats quota={project.quota} approved={project.approvedCount} />
      <div className="card-foot">
        <p className={`seat-note ${note.full ? 'full' : ''}`}>{note.text}</p>
        <span className="ms" aria-hidden="true">arrow_forward</span>
      </div>
    </Link>
  )
}
