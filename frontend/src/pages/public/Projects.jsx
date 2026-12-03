import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { listCategories, listProjects } from '../../api/projects.js'
import AsyncView from '../../components/AsyncView.jsx'
import ProjectRow from '../../components/ProjectRow.jsx'
import { CITIES } from '../../data/cities.js'
import { useAsync } from '../../hooks/useAsync.js'

const SEARCH_DELAY_MS = 300

// Filters live in the address bar so a filtered list can be refreshed, shared or reached
// with the back button.
export default function Projects({ base = '/projects' }) {
  const [params, setParams] = useSearchParams()
  const category = params.get('category') || ''
  const city = params.get('city') || ''
  const q = params.get('q') || ''
  const [text, setText] = useState(q)

  const categories = useAsync(listCategories, [])
  const projects = useAsync(() => listProjects({ category, city, q }), [category, city, q])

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

  const filtered = Boolean(category || city || q)

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Projeler</h1>
          <p>Yayındaki gönüllülük projeleri. Başlığa, şehre ya da kategoriye göre daralt.</p>
        </div>
      </header>

      <div className="filters" role="search">
        <label className="search">
          <span className="ms" aria-hidden="true">search</span>
          <input type="search" placeholder="Proje ara" aria-label="Proje ara" value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <select className="select" aria-label="Kategori" value={category} onChange={(e) => setParam('category', e.target.value)}>
          <option value="">Tüm kategoriler</option>
          {(categories.data || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="select" aria-label="Şehir" value={city} onChange={(e) => setParam('city', e.target.value)}>
          <option value="">Tüm şehirler</option>
          {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <AsyncView
        state={projects}
        empty={filtered ? 'Bu filtrelere uyan proje yok' : 'Henüz yayında proje yok'}
        emptyText={filtered ? 'Aramayı kısalt ya da filtreleri kaldır.' : 'Kuruluşlar proje yayınladığında burada görünecek.'}
        emptyAction={filtered && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setText(''); setParams({}, { replace: true }) }}>
            Filtreleri temizle
          </button>
        )}
      >
        {(list) => (
          <>
            <p className="count-line num">{list.length} proje</p>
            <div className="rows">
              {list.map((p) => <ProjectRow key={p.id} project={p} to={`${base}/${p.id}`} />)}
            </div>
          </>
        )}
      </AsyncView>
    </>
  )
}
