import { useId, useState } from 'react'
import { createCategory, deleteCategory, updateCategory } from '../../api/admin.js'
import { listCategories } from '../../api/projects.js'
import Alert from '../../components/Alert.jsx'
import AsyncView from '../../components/AsyncView.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { usePending } from '../../hooks/usePending.js'

const NAME_MAX = 80

// One text field + submit, used both for adding and for renaming a category.
function NameForm({ initial = '', label, submitLabel, onSubmit, onCancel }) {
  const [name, setName] = useState(initial)
  const [run, pending, error] = usePending(onSubmit)
  const id = useId()

  const submit = async (event) => {
    event.preventDefault()
    const result = await run(name.trim())
    if (result.ok && !initial) setName('')
  }

  return (
    <form className="name-form" onSubmit={submit}>
      <label className="sr-only" htmlFor={id}>{label}</label>
      <input id={id} className="inp" required maxLength={NAME_MAX} placeholder={label} value={name} onChange={(e) => setName(e.target.value)} />
      {onCancel && <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>Vazgeç</button>}
      <button type="submit" className="btn btn-primary btn-sm" disabled={pending || !name.trim()}>
        {pending && <span className="spin" aria-hidden="true" />}
        {submitLabel}
      </button>
      <div className="name-form-error"><Alert>{error?.message}</Alert></div>
    </form>
  )
}

export default function Categories() {
  const state = useAsync(listCategories, [])
  const [editingId, setEditingId] = useState(null)
  const [deleting, setDeleting] = useState(null)

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Kategoriler</h1>
          <p>Kuruluşlar projelerine buradaki kategorilerden birini seçer.</p>
        </div>
      </div>
      <div className="panel narrow">
        <NameForm label="Yeni kategori adı" submitLabel="Ekle" onSubmit={async (name) => { await createCategory(name); state.reload() }} />
        <AsyncView state={state} empty="Henüz kategori yok">
          {(categories) => (
            <div className="list">
              {categories.map((c) => (
                <div key={c.id} className="item">
                  {editingId === c.id ? (
                    <NameForm
                      initial={c.name}
                      label="Kategori adı"
                      submitLabel="Kaydet"
                      onSubmit={async (name) => { await updateCategory(c.id, name); setEditingId(null); state.reload() }}
                      onCancel={() => setEditingId(null)}
                    />
                  ) : (
                    <>
                      <h3>{c.name}</h3>
                      <div className="acts">
                        <button type="button" className="icon-btn" onClick={() => setEditingId(c.id)} aria-label={`${c.name} kategorisini düzenle`}>
                          <span className="ms" aria-hidden="true">edit</span>
                        </button>
                        <button type="button" className="icon-btn danger" onClick={() => setDeleting(c)} aria-label={`${c.name} kategorisini sil`}>
                          <span className="ms" aria-hidden="true">delete</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </AsyncView>
      </div>
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Kategori silinsin mi?"
        text={deleting && `"${deleting.name}" silinecek. Projelerde kullanılan kategori silinemez.`}
        confirmLabel="Sil"
        onConfirm={() => deleteCategory(deleting.id)}
        onClose={() => setDeleting(null)}
        onDone={state.reload}
      />
    </>
  )
}
