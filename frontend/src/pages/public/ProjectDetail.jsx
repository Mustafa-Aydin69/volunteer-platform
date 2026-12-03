import { Link, useParams } from 'react-router-dom'
import { getProject } from '../../api/projects.js'
import ApplyBox from '../../components/ApplyBox.jsx'
import AsyncView from '../../components/AsyncView.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { formatDate } from '../../utils/format.js'
import NotFound from '../NotFound.jsx'

export default function ProjectDetail({ base = '/projects' }) {
  const { id } = useParams()
  const valid = /^\d+$/.test(id)
  const state = useAsync(() => (valid ? getProject(id) : Promise.resolve(null)), [id])

  if (!valid) return <NotFound title="Proje bulunamadı" text="" />

  return (
    <>
      <Link className="back" to={base}><span className="ms" aria-hidden="true">arrow_back</span> Projeler</Link>
      <AsyncView state={state} notFound="Proje bulunamadı">
        {(project) => (
          <div className="detail">
            <article>
              <span className="cat">{project.categoryName}</span>
              <h1>{project.title}</h1>
              <dl className="dl">
                <div><span className="ms" aria-hidden="true">apartment</span><div><dt>Kuruluş</dt><dd>{project.organizationName}</dd></div></div>
                <div><span className="ms" aria-hidden="true">location_on</span><div><dt>Yer</dt><dd>{project.city}, {project.address}</dd></div></div>
                <div><span className="ms" aria-hidden="true">event</span><div><dt>Tarih</dt><dd className="num">{formatDate(project.startDate)} – {formatDate(project.endDate)}</dd></div></div>
                <div><span className="ms" aria-hidden="true">group</span><div><dt>Kontenjan</dt><dd className="num">{project.quota} gönüllü</dd></div></div>
              </dl>
              <div className="prose">{project.description}</div>
            </article>
            <ApplyBox project={project} />
          </div>
        )}
      </AsyncView>
    </>
  )
}
