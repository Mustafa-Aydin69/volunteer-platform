import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext.jsx'
import { homePath } from '../../auth/homePath.js'
import Alert from '../../components/Alert.jsx'
import Field from '../../components/Field.jsx'
import PasswordDots from '../../components/PasswordDots.jsx'
import { CITIES } from '../../data/cities.js'
import { usePending } from '../../hooks/usePending.js'
import { collapse } from '../../motion/easing.js'
import AuthFrame, { PasswordInput } from './AuthFrame.jsx'

const ROLES = [
  { value: 'VOLUNTEER', icon: 'volunteer_activism', title: 'Gönüllüyüm', text: 'Başvururum, saatimi girerim, belgemi alırım.' },
  { value: 'ORGANIZATION', icon: 'apartment', title: 'Kuruluşum', text: 'Proje yayınlarım. Yönetici onayıyla açılır.' },
]

export default function Register() {
  const { user, register } = useAuth()
  const [params] = useSearchParams()
  // The home page's "register your organization" link preselects the organization card.
  const [role, setRole] = useState(params.get('role') === 'ORGANIZATION' ? 'ORGANIZATION' : 'VOLUNTEER')
  const [form, setForm] = useState({
    fullName: '', email: '', city: '', password: '', organizationName: '', organizationDescription: '',
  })
  const isOrg = role === 'ORGANIZATION'

  const [run, pending, error] = usePending(() => register({
    role,
    fullName: form.fullName.trim(),
    email: form.email.trim(),
    city: form.city,
    password: form.password,
    // Volunteers must not send organization fields; the backend would ignore them, but the
    // request should say exactly what the user filled in.
    ...(isOrg && {
      organizationName: form.organizationName.trim(),
      organizationDescription: form.organizationDescription.trim() || null,
    }),
  }))

  // Same pattern as the login page: once `user` is set, this sends the new account to its panel.
  if (user) return <Navigate to={homePath(user.role)} replace />

  const set = (key) => (event) => setForm((f) => ({ ...f, [key]: event.target.value }))
  const submit = (event) => {
    event.preventDefault()
    run()
  }

  return (
    <AuthFrame title="İmece'ye katıl" sub="Önce nasıl katılacağını seç.">
      <form className="form" onSubmit={submit}>
        <fieldset className="roles">
          <legend className="sr-only">Hesap türü</legend>
          {ROLES.map((r) => (
            <label key={r.value} className="role">
              <input type="radio" name="role" value={r.value} checked={role === r.value} onChange={() => setRole(r.value)} />
              <span className="ms" aria-hidden="true">{r.icon}</span>
              <b>{r.title}</b>
              <span className="small">{r.text}</span>
            </label>
          ))}
        </fieldset>

        <AnimatePresence initial={false}>
          {isOrg && (
            <motion.div key="org" {...collapse}>
              <div className="form">
                <Field id="orgName" label="Kuruluş adı">
                  <input id="orgName" className="inp" required maxLength={150} autoComplete="organization" value={form.organizationName} onChange={set('organizationName')} />
                </Field>
                <Field id="orgDesc" label="Kısa açıklama" help="İsteğe bağlı. Yönetici başvurunu değerlendirirken okur.">
                  <textarea id="orgDesc" className="inp" rows={2} value={form.organizationDescription} onChange={set('organizationDescription')} />
                </Field>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <Field id="fullName" label={isOrg ? 'Yetkili kişinin adı soyadı' : 'Ad soyad'}>
          <input id="fullName" className="inp" required maxLength={100} autoComplete="name" value={form.fullName} onChange={set('fullName')} />
        </Field>
        <div className="two">
          <Field id="regEmail" label="E-posta">
            <input id="regEmail" className="inp" type="email" required maxLength={150} autoComplete="email" value={form.email} onChange={set('email')} />
          </Field>
          <Field id="city" label="Şehir">
            <select id="city" className="inp" required value={form.city} onChange={set('city')}>
              <option value="" disabled>Şehir seç</option>
              {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
        </div>
        <Field id="regPassword" label="Şifre">
          <PasswordInput id="regPassword" describedBy="pwHelp" autoComplete="new-password" value={form.password} onChange={set('password')} />
          <PasswordDots length={form.password.length} />
        </Field>

        <Alert>{error?.message}</Alert>
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending && <span className="spin" aria-hidden="true" />}
          {isOrg ? 'Kuruluş başvurusunu gönder' : 'Hesabımı oluştur'}
        </button>
      </form>
    </AuthFrame>
  )
}
