import { Link } from 'react-router-dom'
import { getStats, listProjects } from '../../api/projects.js'
import AsyncView from '../../components/AsyncView.jsx'
import DotField from '../../components/DotField.jsx'
import ProjectRow from '../../components/ProjectRow.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { formatHours } from '../../utils/format.js'

const UPCOMING_COUNT = 6
const FIELD_COLS = 16
const FIELD_ROWS = 7

// The public list comes sorted by the backend's rules; the home page wants the soonest
// projects that can still take volunteers, so it filters and sorts on its own.
function upcoming(projects) {
  return projects
    .filter((p) => !p.completed)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .slice(0, UPCOMING_COUNT)
}

function StatsField() {
  const state = useAsync(getStats, [])
  const stats = state.data
  return (
    <figure className="field">
      <div className="field-top">
        <span>İmece bugüne kadar</span>
        <span>Her nokta bir gönüllü</span>
      </div>
      <DotField cols={FIELD_COLS} rows={FIELD_ROWS} filled={Math.min(stats?.volunteerCount ?? 0, FIELD_COLS * FIELD_ROWS)} />
      <figcaption className="field-stats">
        <div><b className="num">{stats ? stats.volunteerCount : '–'}</b><span>gönüllü</span></div>
        <div><b className="num">{stats ? stats.organizationCount : '–'}</b><span>kuruluş</span></div>
        <div><b className="num">{stats ? formatHours(stats.totalApprovedHours) : '–'}</b><span>onaylı saat</span></div>
      </figcaption>
    </figure>
  )
}

export default function Home() {
  const projects = useAsync(listProjects, [])
  return (
    <>
      <section className="hero">
        <div>
          <p className="def"><b>i·me·ce</b> köyde bir işi herkesin birlikte görmesi</p>
          <h1>Herkes biraz,<br /><span className="mark"><span className="mark-bar" />hep birlikte.</span></h1>
          <p className="lead">Yakınındaki gönüllülük projesini bul, başvur, saatini kaydet. Proje bitince katılım belgen hazır.</p>
          <div className="ctas">
            <Link className="btn btn-primary" to="/projects">Projeleri keşfet <span className="ms" aria-hidden="true">arrow_forward</span></Link>
            <Link className="link" to="/register?role=ORGANIZATION">Kuruluşunu kaydet <span className="ms" aria-hidden="true">arrow_outward</span></Link>
          </div>
        </div>
        <StatsField />
      </section>

      <section className="sec">
        <div className="sec-head">
          <h2>Yaklaşan projeler</h2>
          <Link className="link" to="/projects">Tümünü gör <span className="ms" aria-hidden="true">arrow_forward</span></Link>
        </div>
        <AsyncView state={projects}>
          {(list) => {
            const items = upcoming(list)
            if (items.length === 0) {
              return <div className="empty"><h3>Şu an açık proje yok</h3><p>Kuruluşlar yeni projeler yayınladığında burada görünecek.</p></div>
            }
            return (
              <div className="rows">
                {items.map((p) => <ProjectRow key={p.id} project={p} to={`/projects/${p.id}`} />)}
              </div>
            )
          }}
        </AsyncView>
      </section>

      <section className="sec">
        <div className="sec-head"><h2>Nasıl işler?</h2></div>
        <div className="steps">
          <div className="step">
            <span className="step-n">Önce</span>
            <h3>Başvur</h3>
            <p>Projeyi seç, neden katılmak istediğini birkaç cümleyle yaz.</p>
            <div className="step-vis"><span className="chip wait">Beklemede</span><span className="chip ok">Onaylandı</span></div>
          </div>
          <div className="step">
            <span className="step-n">Sonra</span>
            <h3>Saatini kaydet</h3>
            <p>Çalıştığın günü ve süreyi gir, kuruluş onaylasın.</p>
            <div className="step-vis"><span className="chip ok">2,5 saat</span></div>
          </div>
          <div className="step">
            <span className="step-n">Sonunda</span>
            <h3>Belgeni al</h3>
            <p>Proje bitince toplam saatini gösteren, doğrulanabilir bir belge oluşur.</p>
            <div className="step-vis"><span className="code">IMC-7Q2K</span></div>
          </div>
        </div>
      </section>
    </>
  )
}
