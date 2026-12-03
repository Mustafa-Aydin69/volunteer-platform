export default function Alert({ kind = 'error', children }) {
  if (!children) return null
  const icon = { error: 'error', ok: 'check_circle', info: 'info' }[kind]
  return (
    <div className={`alert alert-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      <span className="ms" aria-hidden="true">{icon}</span>
      <div>{children}</div>
    </div>
  )
}
