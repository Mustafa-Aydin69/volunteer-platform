import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getStats, listProjects } from '../../api/projects.js'
import AsyncView from '../../components/AsyncView.jsx'
import DotField from '../../components/DotField.jsx'
import ProjectRow from '../../components/ProjectRow.jsx'
import Statement from '../../components/Statement.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { formatHours } from '../../utils/format.js'

const UPCOMING_COUNT = 4
const FIELD_COLS = 16
const FIELD_ROWS = 7
const STEP_DOTS = 7

// The public list comes sorted by the backend's rules; the home page wants the soonest
// projects that can still take volunteers, so it filters and sorts on its own.
function upcoming(projects) {
  return projects
    .filter((p) => !p.completed)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .slice(0, UPCOMING_COUNT)
}

function openSeatsHint(projects) {
  const open = (projects || []).filter((p) => !p.completed && p.remainingQuota > 0)
  if (open.length === 0) return 'Yeni projeler yayınlandığında burada yer açılır.'
  const seats = open.reduce((sum, p) => sum + p.remainingQuota, 0)
  return `${open.length} projede ${seats} yer seni bekliyor.`
}

function StatsField({ stats, projects }) {
  // Joining is only a gesture on this card: it fills one dot and points to the project list.
  const [joinedAt, setJoinedAt] = useState(0)
  const join = () => setJoinedAt((at) => at || performance.now())

  return (
    <figure className="field enter" style={{ '--i': 4 }}>
      <div className="field-top">
        <span>İmece bugüne kadar</span>
        <span>Her nokta bir gönüllü</span>
      </div>
      <DotField
        cols={FIELD_COLS} rows={FIELD_ROWS} joinedAt={joinedAt} onClick={join}
        filled={Math.min(stats?.volunteerCount ?? 0, FIELD_COLS * FIELD_ROWS)}
      />
      <div className="field-stats">
        <div><b className="num">{stats ? stats.volunteerCount : '–'}</b><span>gönüllü</span></div>
        <div><b className="num">{stats ? stats.organizationCount : '–'}</b><span>kuruluş</span></div>
        <div><b className="num">{stats ? formatHours(stats.totalApprovedHours) : '–'}</b><span>onaylı saat</span></div>
      </div>
      <figcaption className="field-foot">
        <p aria-live="polite">{joinedAt ? 'Bu nokta senin. Şimdi sana uyan projeyi seç.' : openSeatsHint(projects)}</p>
        {joinedAt ? (
          <Link className="btn btn-lime btn-sm" to="/projects">Projeleri gör <span className="ms" aria-hidden="true">arrow_forward</span></Link>
        ) : (
          <button type="button" className="btn btn-lime btn-sm" onClick={join}><span className="ms" aria-hidden="true">add</span>Bir nokta da sen ol</button>
        )}
      </figcaption>
    </figure>
  )
}

export default function Home() {
  const projects = useAsync(listProjects, [])
  const stats = useAsync(getStats, [])
  return (
    <>
      <section className="hero">
        <div>
          <p className="def enter"><b>i·me·ce</b> köyde bir işi herkesin birlikte görmesi</p>
          <h1 className="enter" style={{ '--i': 1 }}>Herkes biraz,<br /><span className="mark"><span className="mark-bar" />hep birlikte.</span></h1>
          <p className="lead enter" style={{ '--i': 2 }}>Yakınındaki gönüllülük projesini bul, başvur, saatini kaydet. Proje bitince katılım belgen hazır.</p>
          <div className="ctas enter" style={{ '--i': 3 }}>
            <Link className="btn btn-primary" to="/projects">Projeleri keşfet <span className="ms" aria-hidden="true">arrow_forward</span></Link>
            <Link className="link" to="/register?role=ORGANIZATION">Kuruluşunu kaydet <span className="ms" aria-hidden="true">arrow_outward</span></Link>
          </div>
        </div>
        <StatsField stats={stats.data} projects={projects.data} />
      </section>

      <section className="sec">
        <div className="sec-head enter" style={{ '--i': 5 }}>
          <h2>Yaklaşan projeler</h2>
          <Link className="link" to="/projects">Tüm projeler <span className="ms" aria-hidden="true">arrow_outward</span></Link>
        </div>
        <AsyncView state={projects}>
          {(list) => {
            const items = upcoming(list)
            if (items.length === 0) {
              return <div className="empty"><h3>Şu an açık proje yok</h3><p>Kuruluşlar yeni projeler yayınladığında burada görünecek.</p></div>
            }
            return (
              <div className="rows enter" style={{ '--i': 6 }}>
                {items.map((p) => <ProjectRow key={p.id} project={p} to={`/projects/${p.id}`} />)}
              </div>
            )
          }}
        </AsyncView>
      </section>

      <section className="sec">
        <div className="sec-head"><h2>Katılım üç adımda</h2></div>
        <ol className="steps">
          <li className="step enter" style={{ '--i': 7 }}>
            <span className="step-n">1</span>
            <h3>Başvur</h3>
            <p>Kısa bir notla başvurursun. Kuruluş onaylayınca e-posta gelir.</p>
            <div className="step-vis"><span className="chip wait">Beklemede</span><span className="ms" aria-hidden="true">east</span><span className="chip ok">Onaylandı</span></div>
          </li>
          <li className="step enter" style={{ '--i': 8 }}>
            <span className="step-n">2</span>
            <h3>Saatini gir</h3>
            <p>Proje günü çalıştığın saati yazarsın. Her nokta yarım saat.</p>
            <div className="step-vis">
              <div className="mini step-dots" aria-hidden="true">{Array.from({ length: STEP_DOTS }, (_, i) => <i key={i} />)}</div>
              <span className="mono num">3,5 saat</span>
            </div>
          </li>
          <li className="step enter" style={{ '--i': 9 }}>
            <span className="step-n">3</span>
            <h3>Belgeni al</h3>
            <p>Proje bitince QR kodlu katılım belgen hazırlanır. Herkes doğrulayabilir.</p>
            <div className="step-vis"><span className="code">IMC-7Q2K</span></div>
          </li>
        </ol>
      </section>

      <section className="statement">
        {stats.data && <Statement stats={stats.data} />}
        <div className="org-cta">
          <p><b>Bir kuruluşu temsil ediyorsan</b> projeni yayınla, başvuruları ve saatleri tek yerden onayla.</p>
          <Link className="btn btn-ink" to="/register?role=ORGANIZATION">Kuruluşunu kaydet <span className="ms" aria-hidden="true">arrow_forward</span></Link>
        </div>
      </section>
    </>
  )
}
