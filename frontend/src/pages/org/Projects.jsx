import { useState } from 'react'
import { Link } from 'react-router-dom'
import { cancelProject, deleteProject, listOrgProjects, publishProject } from '../../api/org.js'
import { useAuth } from '../../auth/AuthContext.jsx'
import Alert from '../../components/Alert.jsx'
import AsyncView from '../../components/AsyncView.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { usePending } from '../../hooks/usePending.js'
import { formatDate } from '../../utils/format.js'

// Same rule as the backend: cancelled or finished projects accept no more changes.
const isOpen = (p) => p.status !== 'CANCELLED' && !p.completed

function ProjectItem({ project, onPublish, onCancel, onDelete, publishing }) {
  const open = isOpen(project)
  return (
    <div className="item">
      <div>
        <h3>{project.title}</h3>
        <div className="sub">
          <span>{project.categoryName}</span>
          <span>{project.city}</span>
          <span className="num">{formatDate(project.startDate)} – {formatDate(project.endDate)}</span>
          <span className="num">{project.approvedCount}/{project.quota} gönüllü</span>
        </div>
      </div>
      <div className="acts">
        <StatusBadge status={project.completed && project.status !== 'CANCELLED' ? 'COMPLETED' : project.status} />
        {project.status !== 'DRAFT' && (
          <Link className="btn btn-ghost btn-sm" to={`/org/applications?projectId=${project.id}`}>Başvurular</Link>
        )}
        {open && <Link className="btn btn-ghost btn-sm" to={`/org/projects/${project.id}/edit`}>Düzenle</Link>}
        {open && project.status === 'DRAFT' && (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onPublish(project)} disabled={publishing}>Yayınla</button>
        )}
        {open && (
          <button type="button" className="icon-btn" onClick={() => onCancel(project)} aria-label={`${project.title} projesini iptal et`}>
            <span className="ms" aria-hidden="true">block</span>
          </button>
        )}
        <button type="button" className="icon-btn danger" onClick={() => onDelete(project)} aria-label={`${project.title} projesini sil`}>
          <span className="ms" aria-hidden="true">delete</span>
        </button>
      </div>
    </div>
  )
}

export default function Projects() {
  const { user } = useAuth()
  const state = useAsync(listOrgProjects, [])
  const [cancelling, setCancelling] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [publish, publishing, publishError] = usePending(async (project) => {
    await publishProject(project.id)
    state.reload()
  })

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Projelerim</h1>
          <p>Taslak projeyi yalnızca sen görürsün; yayınlayınca gönüllüler başvurabilir.</p>
        </div>
        {user.organizationStatus === 'APPROVED' && (
          <Link className="btn btn-ink" to="/org/projects/new"><span className="ms" aria-hidden="true">add</span>Yeni proje</Link>
        )}
      </div>
      <Alert>{publishError?.message}</Alert>
      <AsyncView
        state={state}
        empty="Henüz projen yok"
        emptyText={user.organizationStatus === 'APPROVED'
          ? 'İlk projeni taslak olarak oluştur, hazır olunca yayınla.'
          : 'Kuruluşun onaylanınca proje oluşturabilirsin.'}
      >
        {(projects) => (
          <div className="panel">
            <div className="list">
              {projects.map((p) => (
                <ProjectItem key={p.id} project={p} onPublish={publish} onCancel={setCancelling} onDelete={setDeleting} publishing={publishing} />
              ))}
            </div>
          </div>
        )}
      </AsyncView>
      <ConfirmDialog
        open={Boolean(cancelling)}
        title="Proje iptal edilsin mi?"
        text={cancelling && `"${cancelling.title}" iptal edilecek. Bekleyen ve onaylı gönüllülere e-posta gider; bu işlem geri alınamaz.`}
        confirmLabel="İptal et"
        onConfirm={() => cancelProject(cancelling.id)}
        onClose={() => setCancelling(null)}
        onDone={state.reload}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Proje silinsin mi?"
        text={deleting && `"${deleting.title}" kalıcı olarak silinecek. Başvurusu olan proje silinemez; onu iptal edebilirsin.`}
        confirmLabel="Sil"
        onConfirm={() => deleteProject(deleting.id)}
        onClose={() => setDeleting(null)}
        onDone={state.reload}
      />
    </>
  )
}
