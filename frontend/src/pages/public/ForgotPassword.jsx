import { useState } from 'react'
import { Link } from 'react-router-dom'
import { forgotPassword } from '../../api/auth.js'
import Alert from '../../components/Alert.jsx'
import Field from '../../components/Field.jsx'
import { usePending } from '../../hooks/usePending.js'
import AuthFrame from './AuthFrame.jsx'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [run, pending, error] = usePending(() => forgotPassword(email.trim()))

  const submit = async (event) => {
    event.preventDefault()
    const result = await run()
    if (result.ok) setSent(true)
  }

  return (
    <AuthFrame title="Şifreni mi unuttun?" sub="E-postanı yaz, sıfırlama bağlantısı gönderelim.">
      {sent ? (
        // Deliberately conditional wording: the server never says whether the address exists.
        <Alert kind="ok">Bu adresle bir hesap varsa sıfırlama bağlantısı gönderildi. Bağlantı 30 dakika geçerli; spam klasörüne de bak.</Alert>
      ) : (
        <form className="form" onSubmit={submit}>
          <Field id="forgotEmail" label="E-posta">
            <input id="forgotEmail" className="inp" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Alert>{error?.message}</Alert>
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending && <span className="spin" aria-hidden="true" />}
            Bağlantı gönder
          </button>
        </form>
      )}
      <p className="auth-link"><Link to="/login">Girişe dön</Link></p>
    </AuthFrame>
  )
}
