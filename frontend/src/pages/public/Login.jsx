import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext.jsx'
import { homePath } from '../../auth/homePath.js'
import Alert from '../../components/Alert.jsx'
import Field from '../../components/Field.jsx'
import { usePending } from '../../hooks/usePending.js'
import AuthFrame, { PasswordInput } from './AuthFrame.jsx'

export default function Login() {
  const { user, login } = useAuth()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [run, pending, error] = usePending(() => login(email.trim(), password))

  // A successful login sets `user`, and this same check then sends the visitor on; it also covers
  // someone who opens /login while already signed in. The page they were sent away from wins over
  // the panel home, so "apply" links come back to the project.
  const from = location.state?.from
  if (user) return <Navigate to={from || homePath(user.role)} replace />

  const submit = (event) => {
    event.preventDefault()
    run()
  }

  return (
    <AuthFrame title="Tekrar hoş geldin" sub="Giriş yapınca kendi paneline geçersin.">
      {location.state?.expired && (
        <Alert kind="info">Oturumun sona erdi. Devam etmek için tekrar giriş yap.</Alert>
      )}
      {location.state?.passwordReset && (
        <Alert kind="ok">Şifren güncellendi. Yeni şifrenle giriş yapabilirsin.</Alert>
      )}
      <form className="form" onSubmit={submit}>
        <Field id="email" label="E-posta">
          <input id="email" className="inp" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field id="password" label="Şifre">
          <PasswordInput id="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Alert>{error?.message}</Alert>
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending && <span className="spin" aria-hidden="true" />}
          Giriş yap
        </button>
      </form>
      <p className="auth-link"><Link to="/forgot-password">Şifremi unuttum</Link></p>
    </AuthFrame>
  )
}
