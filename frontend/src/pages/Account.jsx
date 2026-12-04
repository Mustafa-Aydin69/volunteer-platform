import { useState } from 'react'
import { useAuth } from '../auth/AuthContext.jsx'
import Alert from '../components/Alert.jsx'
import Field from '../components/Field.jsx'
import PasswordDots from '../components/PasswordDots.jsx'
import { useToast } from '../components/Toast.jsx'
import { CITIES } from '../data/cities.js'
import { usePending } from '../hooks/usePending.js'
import { PasswordInput } from './public/AuthFrame.jsx'

function ProfileForm() {
  const { user, updateProfile } = useAuth()
  const toast = useToast()
  const [fullName, setFullName] = useState(user.fullName)
  const [city, setCity] = useState(user.city)
  const [run, pending, error] = usePending(() => updateProfile({ fullName: fullName.trim(), city }))
  // An account seeded outside the register form may hold a city that is not in the list.
  const cities = CITIES.includes(user.city) ? CITIES : [user.city, ...CITIES]

  const submit = async (event) => {
    event.preventDefault()
    const result = await run()
    if (result.ok) toast('Profilin güncellendi')
  }

  return (
    <section className="panel narrow">
      <h2>Profil</h2>
      <form className="form" onSubmit={submit}>
        <Field id="accEmail" label="E-posta" help="E-posta adresi değiştirilemez.">
          <input id="accEmail" className="inp" value={user.email} disabled />
        </Field>
        <Field id="accName" label="Ad soyad">
          <input id="accName" className="inp" required maxLength={100} autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </Field>
        <Field id="accCity" label="Şehir">
          <select id="accCity" className="inp" required value={city} onChange={(e) => setCity(e.target.value)}>
            {cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
        <Alert>{error?.message}</Alert>
        <button type="submit" className="btn btn-primary" disabled={pending || !fullName.trim()}>
          {pending && <span className="spin" aria-hidden="true" />}
          Kaydet
        </button>
      </form>
    </section>
  )
}

function PasswordForm() {
  const { changePassword } = useAuth()
  const toast = useToast()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [run, pending, error] = usePending(() => changePassword({ currentPassword, newPassword }))

  const submit = async (event) => {
    event.preventDefault()
    const result = await run()
    if (!result.ok) return
    setCurrentPassword('')
    setNewPassword('')
    toast('Şifren değiştirildi')
  }

  return (
    <section className="panel narrow">
      <h2>Şifre değiştir</h2>
      <form className="form" onSubmit={submit}>
        <Field id="curPassword" label="Mevcut şifre">
          <PasswordInput id="curPassword" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
        </Field>
        <Field id="newPassword" label="Yeni şifre" help="Değiştirince diğer cihazlardaki oturumların kapanır.">
          <PasswordInput id="newPassword" describedBy="pwHelp" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          <PasswordDots length={newPassword.length} />
        </Field>
        <Alert>{error?.message}</Alert>
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending && <span className="spin" aria-hidden="true" />}
          Şifreyi değiştir
        </button>
      </form>
    </section>
  )
}

export default function Account() {
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Hesabım</h1>
          <p>Bilgilerini güncelle, şifreni değiştir.</p>
        </div>
      </div>
      <div className="account">
        <ProfileForm />
        <PasswordForm />
      </div>
    </>
  )
}
