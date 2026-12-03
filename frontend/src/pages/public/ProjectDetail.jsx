import { Link, useParams } from 'react-router-dom'
import { getProject } from '../../api/projects.js'
import ApplyBox from '../../components/ApplyBox.jsx'
import AsyncView from '../../components/AsyncView.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { categoryStyle } from '../../utils/category.js'
import { formatDate } from '../../utils/format.js'
import NotFound from '../NotFound.jsx'

export default function ProjectDetail({ base = '/projects' }) {
  const { id } = useParams()
  const valid = /^\d+$/.test(id)
  const state = useAsync(() => (valid ? getProject(id) : Promise.resolve(null)), [id])

  if (!valid) return <NotFound title="Proje bulunamadı" text="" />

  return (
    <>
      <Link className="back" to={base}><span className="ms" aria-hidden="true">arrow_back</span>Projelere dön</Link>
      <AsyncView state={state} notFound="Proje bulunamadı">
        {(project) => (
          <div className="detail">
            <article>
              <div className="enter">
                <span className="cat" style={categoryStyle(project.categoryName)}>{project.categoryName}</span>
                <h1>{project.title}</h1>
                <p className="meta detail-org">{project.organizationName}</p>
              </div>
              <dl className="dl enter" style={{ '--i': 1 }}>
                <div><span className="ms" aria-hidden="true">calendar_month</span><div><dt>Tarih</dt><dd className="num">{formatDate(project.startDate)} – {formatDate(project.endDate)}</dd></div></div>
                <div><span className="ms" aria-hidden="true">apartment</span><div><dt>Kuruluş</dt><dd>{project.organizationName}</dd></div></div>
                <div><span className="ms" aria-hidden="true">location_on</span><div><dt>Buluşma yeri</dt><dd>{project.address}, {project.city}</dd></div></div>
                <div><span className="ms" aria-hidden="true">group</span><div><dt>Kontenjan</dt><dd className="num">{project.quota} gönüllü</dd></div></div>
              </dl>
              <div className="enter" style={{ '--i': 2 }}>
                <div className="prose">{project.description}</div>
                <h2 className="know-title">Bilmen gerekenler</h2>
                <ul className="know">
                  <li><span className="ms" aria-hidden="true">check</span>Başvurun onaylanınca e-posta alırsın, proje günü yaklaşınca hatırlatırız.</li>
                  <li><span className="ms" aria-hidden="true">check</span>Çalıştığın saati panelinden girersin, kuruluş onaylar.</li>
                  <li><span className="ms" aria-hidden="true">check</span>Proje bitince kuruluş onaylı saatlerine göre katılım belgeni hazırlar.</li>
                </ul>
              </div>
            </article>
            <ApplyBox project={project} />
          </div>
        )}
      </AsyncView>
    </>
  )
}
