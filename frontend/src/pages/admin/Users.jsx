import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { listUsers, setUserEnabled } from '../../api/admin.js'
import Alert from '../../components/Alert.jsx'
import AsyncView from '../../components/AsyncView.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import StatusTabs from '../../components/StatusTabs.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { usePending } from '../../hooks/usePending.js'
import { formatDate } from '../../utils/format.js'

const TABS = [['', 'Tümü'], ['VOLUNTEER', 'Gönüllü'], ['ORGANIZATION', 'Kuruluş'], ['ADMIN', 'Yönetici']]
const ROLE_LABEL = { VOLUNTEER: 'Gönüllü', ORGANIZATION: 'Kuruluş', ADMIN: 'Yönetici' }

function UserItem({ user: u, onChanged, onDisable }) {
  // Turning an account back on needs no confirmation; turning it off does (see the dialog).
  const [enable, enabling, error] = usePending(() => setUserEnabled(u.id, true))
  const enableNow = async () => {
    const result = await enable()
    if (result.ok) onChanged()
  }

  return (
    <div className="item">
      <div>
        <h3>{u.fullName}</h3>
        <div className="sub">
          <span>{u.email}</span>
          <span>{ROLE_LABEL[u.role]}</span>
          {u.organizationName && <span>{u.organizationName}</span>}
          <span>{u.city}</span>
          <span className="num">Kayıt: {formatDate(u.createdAt)}</span>
        </div>
        <Alert>{error?.message}</Alert>
      </div>
      <div className="acts">
        <span className={`chip ${u.enabled ? 'ok' : 'no'}`}>{u.enabled ? 'Aktif' : 'Pasif'}</span>
        {/* The backend refuses to disable an admin, so the button is not offered at all. */}
        {u.role !== 'ADMIN' && (u.enabled ? (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onDisable(u)}>Pasife al</button>
        ) : (
          <button type="button" className="btn btn-primary btn-sm" onClick={enableNow} disabled={enabling}>
            {enabling && <span className="spin" aria-hidden="true" />}
            Aktif et
          </button>
        ))}
      </div>
    </div>
  )
}

export default function Users() {
  const [params, setParams] = useSearchParams()
  const role = params.get('role') ?? ''
  const state = useAsync(() => listUsers(role), [role])
  const [disabling, setDisabling] = useState(null)

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Kullanıcılar</h1>
          <p>Pasif hesap giriş yapamaz; açık oturumu da bir sonraki istekte kapanır.</p>
        </div>
      </div>
      <StatusTabs label="Rol" options={TABS} value={role} onChange={(v) => setParams({ role: v }, { replace: true })} />
      <AsyncView state={state} empty="Bu rolde kullanıcı yok">
        {(users) => (
          <div className="panel">
            <div className="list">
              {users.map((u) => <UserItem key={u.id} user={u} onChanged={state.reload} onDisable={setDisabling} />)}
            </div>
          </div>
        )}
      </AsyncView>
      <ConfirmDialog
        open={Boolean(disabling)}
        title="Hesap pasife alınsın mı?"
        text={disabling && `${disabling.fullName} (${disabling.email}) giriş yapamayacak. İstediğinde yeniden aktif edebilirsin.`}
        confirmLabel="Pasife al"
        onConfirm={() => setUserEnabled(disabling.id, false)}
        onClose={() => setDisabling(null)}
        onDone={state.reload}
      />
    </>
  )
}
