import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { resetPassword } from '../../api/auth.js'
import { useAuth } from '../../auth/AuthContext.jsx'
import Alert from '../../components/Alert.jsx'
import Field from '../../components/Field.jsx'
import PasswordDots from '../../components/PasswordDots.jsx'
import { usePending } from '../../hooks/usePending.js'
import AuthFrame, { PasswordInput } from './AuthFrame.jsx'

export default function ResetPassword() {
  const { endSession } = useAuth()
  const navigate = useNavigate()
  // The secret sits after "#" so that it is never sent to the web server with the page request.
  const token = new URLSearchParams(useLocation().hash.slice(1)).get('token')
  const [password, setPassword] = useState('')
  const [run, pending, error] = usePending(() => resetPassword(token, password))

  const submit = async (event) => {
    event.preventDefault()
    const result = await run()
    if (!result.ok) return
    endSession()
    navigate('/login', { replace: true, state: { passwordReset: true } })
  }

  return (
    <AuthFrame title="Yeni şifre belirle" sub="Sonra yeni şifrenle giriş yap.">
      {token ? (
        <form className="form" onSubmit={submit}>
          <Field id="resetPassword" label="Yeni şifre">
            <PasswordInput id="resetPassword" describedBy="pwHelp" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <PasswordDots length={password.length} />
          </Field>
          <Alert>{error?.message}</Alert>
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending && <span className="spin" aria-hidden="true" />}
            Şifreyi kaydet
          </button>
        </form>
      ) : (
        <Alert>Sıfırlama bağlantısı eksik. E-postadaki bağlantıyı tam olarak aç.</Alert>
      )}
      <p className="auth-link"><Link to="/forgot-password">Yeni bağlantı iste</Link></p>
    </AuthFrame>
  )
}
