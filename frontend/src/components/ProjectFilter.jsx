import { listOrgProjects } from '../api/org.js'
import { useAsync } from '../hooks/useAsync.js'

// The organization's own projects as a select. Drafts are left out: nobody can apply to them,
// so they never have applications, hours or certificates.
export default function ProjectFilter({ value, onChange, allLabel = 'Tüm projeler' }) {
  const projects = useAsync(listOrgProjects, [])
  const options = (projects.data || []).filter((p) => p.status !== 'DRAFT')

  return (
    <>
      <label className="sr-only" htmlFor="projectFilter">Proje</label>
      <select id="projectFilter" className="select" value={value} onChange={(e) => onChange(e.target.value)}>
        {allLabel && <option value="">{allLabel}</option>}
        {!allLabel && <option value="" disabled>Proje seç</option>}
        {options.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
      </select>
    </>
  )
}
