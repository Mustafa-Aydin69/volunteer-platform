import { useState } from 'react'
import { NavLink } from 'react-router-dom'

const ART_DOTS = 48

// Login and register share the same two-column frame and tab switch; each page only fills the form.
export default function AuthFrame({ title, sub, children }) {
  return (
    <div className="auth">
      <div className="auth-art" aria-hidden="true">
        <div className="auth-dots">
          {Array.from({ length: ART_DOTS }, (_, i) => <i key={i} className={i % 5 === 0 ? 'on' : ''} />)}
        </div>
        <p>Bir nokta da sen ol.<br /><span>Kaldığın yerden devam et.</span></p>
      </div>
      <div className="auth-box">
        <nav className="tabs" aria-label="Hesap">
          <NavLink to="/login" replace>Giriş yap</NavLink>
          <NavLink to="/register" replace>Kayıt ol</NavLink>
        </nav>
        <div>
          <h1>{title}</h1>
          <p className="sub">{sub}</p>
        </div>
        {children}
      </div>
    </div>
  )
}

export function PasswordInput({ id, value, onChange, autoComplete, describedBy }) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="pw">
      <input
        id={id} className="inp" type={visible ? 'text' : 'password'} required minLength={8} maxLength={72}
        autoComplete={autoComplete} aria-describedby={describedBy} value={value} onChange={onChange}
      />
      <button type="button" onClick={() => setVisible((v) => !v)} aria-label={visible ? 'Şifreyi gizle' : 'Şifreyi göster'}>
        <span className="ms" aria-hidden="true">{visible ? 'visibility_off' : 'visibility'}</span>
      </button>
    </div>
  )
}
