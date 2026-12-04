import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { listCategories, listProjects } from '../../api/projects.js'
import AsyncView from '../../components/AsyncView.jsx'
import ProjectCard from '../../components/ProjectCard.jsx'
import { CITIES } from '../../data/cities.js'
import { useAsync } from '../../hooks/useAsync.js'
import { categoryStyle } from '../../utils/category.js'

const SEARCH_DELAY_MS = 300

// Filters live in the address bar so a filtered list can be refreshed, shared or reached
// with the back button.
export default function Projects({ base = '/projects' }) {
  const [params, setParams] = useSearchParams()
  const category = params.get('category') || ''
  const city = params.get('city') || ''
  const q = params.get('q') || ''
  const onlyOpen = params.get('open') === '1'
  const [text, setText] = useState(q)

  const categories = useAsync(listCategories, [])
  // The list remembers which filters it answers: the cards replay their entrance when the
  // category or city changes, not on every keystroke of the search.
  const projects = useAsync(
    () => listProjects({ category, city, q }).then((list) => ({ list, key: `${category}|${city}` })),
    [category, city, q],
  )

  const setParam = (key, value) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      if (value) next.set(key, value)
      else next.delete(key)
      return next
    }, { replace: true })
  }

  // Waits for a pause in typing so each keystroke does not fire a request.
  useEffect(() => {
    if (text.trim() === q) return
    const timer = setTimeout(() => setParam('q', text.trim()), SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text])

  const filtered = Boolean(category || city || q || onlyOpen)
  const clear = () => {
    setText('')
    setParams({}, { replace: true })
  }
  const chips = [{ id: '', name: 'Hepsi' }, ...(categories.data || [])]

  return (
    <>
      <header className="page-head enter">
        <div>
          <h1>Projeler</h1>
          <p>Şehrini ve ilgi alanını seç, yer olan projeye başvur.</p>
        </div>
      </header>

      <div className="filters enter" style={{ '--i': 1 }} role="search">
        <label className="search">
          <span className="ms" aria-hidden="true">search</span>
          <input type="search" placeholder="Proje ara" aria-label="Proje ara" value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <select className="select" aria-label="Şehir" value={city} onChange={(e) => setParam('city', e.target.value)}>
          <option value="">Tüm şehirler</option>
          {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <div className="chips" role="group" aria-label="Kategori">
          {chips.map((c) => (
            <button key={c.id || 'all'} type="button" className="fchip" aria-pressed={category === String(c.id)} onClick={() => setParam('category', String(c.id))}>
              {c.id && <span className="cat" style={categoryStyle(c.name)} />}
              {c.name}
            </button>
          ))}
        </div>
        <label className="toggle">
          <input type="checkbox" role="switch" checked={onlyOpen} onChange={(e) => setParam('open', e.target.checked ? '1' : '')} />
          Sadece yer olanlar
        </label>
      </div>

      <AsyncView state={projects}>
        {({ list, key }) => {
          const shown = onlyOpen ? list.filter((p) => !p.completed && p.remainingQuota > 0) : list
          if (shown.length === 0) {
            return (
              <div className="empty">
                <h3>{filtered ? 'Bu filtrelere uyan proje yok' : 'Henüz yayında proje yok'}</h3>
                <p>{filtered ? 'Şehri ya da kategoriyi değiştirerek tekrar dene.' : 'Kuruluşlar proje yayınladığında burada görünecek.'}</p>
                {filtered && <button type="button" className="btn btn-ghost btn-sm" onClick={clear}>Filtreleri temizle</button>}
              </div>
            )
          }
          return (
            <>
              <p className="count-line num" aria-live="polite">{shown.length} proje</p>
              <div className="grid" key={`${key}|${onlyOpen}`}>
                {shown.map((p, i) => <ProjectCard key={p.id} project={p} to={`${base}/${p.id}`} index={i} />)}
              </div>
            </>
          )
        }}
      </AsyncView>
    </>
  )
}
