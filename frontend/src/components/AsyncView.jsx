import NotFound from '../pages/NotFound.jsx'

// Renders the loading, error and empty states of a useAsync result so every page shows them
// the same way. children is a function that receives the loaded data.
export default function AsyncView({ state, empty, emptyText, emptyAction, notFound, children }) {
  const { data, error, loading, reload } = state

  if (error && error.status === 404 && notFound) return <NotFound title={notFound} text="" />
  if (error) {
    return (
      <div className="page-state" role="alert">
        <p>{error.message}</p>
        <button type="button" className="btn btn-ink btn-sm" onClick={reload}>Tekrar dene</button>
      </div>
    )
  }
  // data is also null for one render right after deps change, before the effect marks loading.
  if (data == null) {
    return (
      <div className="page-state" role="status">
        <span className="spin" aria-hidden="true" /> Yükleniyor
      </div>
    )
  }
  if (empty && Array.isArray(data) && data.length === 0) {
    return (
      <div className="empty">
        <h3>{empty}</h3>
        {emptyText && <p>{emptyText}</p>}
        {emptyAction}
      </div>
    )
  }
  return children(data)
}
