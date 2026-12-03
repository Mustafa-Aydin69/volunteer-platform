import { useSearchParams } from 'react-router-dom'
import { BASE_URL } from '../../api/client.js'
import { createCertificate, getOrgProject, listParticipants } from '../../api/org.js'
import Alert from '../../components/Alert.jsx'
import AsyncView from '../../components/AsyncView.jsx'
import ProjectFilter from '../../components/ProjectFilter.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { usePending } from '../../hooks/usePending.js'
import { formatHours } from '../../utils/format.js'

// Why a participant cannot get a certificate yet; null when the button can be offered.
// Same order as the backend checks, so the hint matches the error it would return.
function blocker(project, participant) {
  if (project.status === 'CANCELLED') return 'Proje iptal edildi.'
  if (!project.completed) return 'Proje bitince oluşturulabilir.'
  if (Number(participant.pendingHours) > 0) return 'Bekleyen saat kaydı var.'
  if (Number(participant.approvedHours) <= 0) return 'Onaylı saati yok.'
  return null
}

function ParticipantItem({ project, participant: p, onCreated }) {
  const [create, creating, error] = usePending(() => createCertificate(p.applicationId))
  const reason = blocker(project, p)

  const createNow = async () => {
    const result = await create()
    if (result.ok) onCreated()
  }

  return (
    <div className="item">
      <div>
        <h3>{p.volunteerName}</h3>
        <div className="sub">
          <span>{p.volunteerEmail}</span>
          <span className="num">{formatHours(p.approvedHours)} saat onaylı</span>
          {Number(p.pendingHours) > 0 && <span className="num">{formatHours(p.pendingHours)} saat bekliyor</span>}
        </div>
        <Alert>{error?.message}</Alert>
      </div>
      <div className="acts">
        {p.certificateCode ? (
          <a className="btn btn-ghost btn-sm mono" href={`${BASE_URL}/certificates/${p.certificateCode}`} target="_blank" rel="noreferrer">
            {p.certificateCode} <span className="ms" aria-hidden="true">open_in_new</span>
          </a>
        ) : reason ? (
          <span className="help">{reason}</span>
        ) : (
          <button type="button" className="btn btn-primary btn-sm" onClick={createNow} disabled={creating}>
            {creating && <span className="spin" aria-hidden="true" />}
            Belge oluştur
          </button>
        )}
      </div>
    </div>
  )
}

function ProjectParticipants({ projectId }) {
  const state = useAsync(() => Promise.all([getOrgProject(projectId), listParticipants(projectId)]), [projectId])
  return (
    <AsyncView state={state}>
      {([project, participants]) => participants.length === 0 ? (
        <div className="empty">
          <h3>Bu projede onaylı gönüllü yok</h3>
          <p>Belge yalnızca onaylı başvurusu olan gönüllülere verilir.</p>
        </div>
      ) : (
        <div className="panel">
          <div className="list">
            {participants.map((p) => (
              <ParticipantItem key={p.applicationId} project={project} participant={p} onCreated={state.reload} />
            ))}
          </div>
        </div>
      )}
    </AsyncView>
  )
}

export default function Certificates() {
  const [params, setParams] = useSearchParams()
  const projectId = params.get('projectId') ?? ''

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Belgeler</h1>
          <p>Proje bittikten sonra, saatleri onaylanmış gönüllülere katılım belgesi oluştur.</p>
        </div>
        <ProjectFilter value={projectId} allLabel={null} onChange={(v) => setParams({ projectId: v }, { replace: true })} />
      </div>
      {projectId
        ? <ProjectParticipants projectId={projectId} />
        : (
          <div className="empty">
            <h3>Önce bir proje seç</h3>
            <p>Seçtiğin projenin onaylı gönüllüleri ve belge durumları burada listelenir.</p>
          </div>
        )}
    </>
  )
}
