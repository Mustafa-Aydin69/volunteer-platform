import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { createProject, getOrgProject, updateProject } from '../../api/org.js'
import { listCategories } from '../../api/projects.js'
import Alert from '../../components/Alert.jsx'
import AsyncView from '../../components/AsyncView.jsx'
import Field from '../../components/Field.jsx'
import { CITIES } from '../../data/cities.js'
import { useAsync } from '../../hooks/useAsync.js'
import { usePending } from '../../hooks/usePending.js'
import { todayInIstanbul } from '../../utils/format.js'
import NotFound from '../NotFound.jsx'

const EMPTY = { title: '', description: '', categoryId: '', city: '', address: '', startDate: '', endDate: '', quota: '' }

function validate(form, project, today) {
  // A running project keeps its past start date, so only a new or changed date is checked.
  const startChanged = !project || form.startDate !== project.startDate
  if (startChanged && form.startDate < today) return 'Başlangıç tarihi geçmişte olamaz.'
  if (form.endDate < form.startDate) return 'Bitiş tarihi başlangıçtan önce olamaz.'
  const quota = Number(form.quota)
  if (!Number.isInteger(quota) || quota < 1 || quota > 1000) return 'Kontenjan 1 ile 1000 arasında bir tam sayı olmalı.'
  if (project && quota < project.approvedCount) {
    return `Kontenjan onaylı gönüllü sayısının (${project.approvedCount}) altına düşürülemez.`
  }
  return null
}

// Split from the page so useState can start from the loaded project instead of syncing later.
function FormBody({ categories, project }) {
  const navigate = useNavigate()
  const today = todayInIstanbul()
  const [form, setForm] = useState(() => (project
    ? { ...EMPTY, ...project, categoryId: String(project.categoryId), quota: String(project.quota) }
    : EMPTY))
  const [problem, setProblem] = useState(null)
  const [run, pending, error] = usePending((data) => (project ? updateProject(project.id, data) : createProject(data)))

  const set = (key) => (event) => setForm((f) => ({ ...f, [key]: event.target.value }))

  const submit = async (event) => {
    event.preventDefault()
    const message = validate(form, project, today)
    setProblem(message)
    if (message) return
    const result = await run({
      title: form.title.trim(),
      description: form.description.trim(),
      categoryId: Number(form.categoryId),
      city: form.city,
      address: form.address.trim(),
      startDate: form.startDate,
      endDate: form.endDate,
      quota: Number(form.quota),
    })
    if (result.ok) navigate('/org/projects')
  }

  return (
    <form className="panel form project-form" onSubmit={submit}>
      <Field id="title" label="Başlık">
        <input id="title" className="inp" required maxLength={150} value={form.title} onChange={set('title')} />
      </Field>
      <Field id="description" label="Açıklama" help={`Gönüllü ne yapacak, ne getirmeli? ${form.description.length}/5000`}>
        <textarea id="description" className="inp" required maxLength={5000} rows={6} value={form.description} onChange={set('description')} />
      </Field>
      <div className="two">
        <Field id="category" label="Kategori">
          <select id="category" className="inp" required value={form.categoryId} onChange={set('categoryId')}>
            <option value="" disabled>Kategori seç</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field id="city" label="Şehir">
          <select id="city" className="inp" required value={form.city} onChange={set('city')}>
            <option value="" disabled>Şehir seç</option>
            {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
      </div>
      <Field id="address" label="Adres" help="Buluşma noktası; gönüllüler bunu görür.">
        <input id="address" className="inp" required maxLength={255} value={form.address} onChange={set('address')} />
      </Field>
      <div className="three">
        <Field id="startDate" label="Başlangıç">
          <input id="startDate" className="inp" type="date" required value={form.startDate} onChange={set('startDate')} />
        </Field>
        <Field id="endDate" label="Bitiş">
          <input id="endDate" className="inp" type="date" required min={form.startDate} value={form.endDate} onChange={set('endDate')} />
        </Field>
        <Field id="quota" label="Kontenjan">
          <input id="quota" className="inp num" type="number" required min={1} max={1000} value={form.quota} onChange={set('quota')} />
        </Field>
      </div>
      <Alert>{problem || error?.message}</Alert>
      <div className="acts">
        <Link className="btn btn-ghost btn-sm" to="/org/projects">Vazgeç</Link>
        <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
          {pending && <span className="spin" aria-hidden="true" />}
          {project ? 'Değişikliği kaydet' : 'Taslak olarak kaydet'}
        </button>
      </div>
    </form>
  )
}

export default function ProjectForm() {
  const { id } = useParams()
  const editing = id !== undefined
  const valid = !editing || /^\d+$/.test(id)
  const state = useAsync(
    () => Promise.all([listCategories(), editing && valid ? getOrgProject(id) : null]),
    [id],
  )

  if (!valid) return <NotFound title="Proje bulunamadı" text="" />

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{editing ? 'Projeyi düzenle' : 'Yeni proje'}</h1>
          <p>{editing ? 'Onaylı gönüllüler varsa kontenjan onların sayısının altına inemez.' : 'Proje taslak olarak kaydedilir; listeden yayınlarsın.'}</p>
        </div>
      </div>
      <AsyncView state={state} notFound="Proje bulunamadı">
        {([categories, project]) => <FormBody categories={categories} project={project} />}
      </AsyncView>
    </>
  )
}
