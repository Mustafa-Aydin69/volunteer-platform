import { useState } from 'react'
import { motion } from 'motion/react'
import { NavLink, useLocation } from 'react-router-dom'
import DotField from '../../components/DotField.jsx'
import { EXPO_OUT } from '../../motion/easing.js'

// The art is decoration, not data: the prototype's 12 by 10 field with most seats taken.
const ART = { cols: 12, rows: 10, filled: 74, seed: 21 }
const TABS = [['/login', 'Giriş yap'], ['/register', 'Kayıt ol']]

// Login and register share the same two-column frame and tab switch; each page only fills the form.
export default function AuthFrame({ title, sub, children }) {
  const { pathname } = useLocation()
  return (
    <div className="auth">
      <div className="auth-art enter" aria-hidden="true">
        <div className="auth-field"><DotField {...ART} aspect={1 / 0.82} /></div>
        <p>Bir nokta da sen ol.<br /><span>Kaldığın yerden devam et.</span></p>
      </div>
      <div className="auth-main">
        <div className="auth-box">
          <nav className="tabs enter" style={{ '--i': 1 }} aria-label="Hesap">
            {TABS.map(([to, label]) => (
              <NavLink key={to} to={to} replace>
                {/* Shared layoutId: the pill slides from the old tab even across the two routes. */}
                {pathname === to && <motion.span layoutId="auth-pill" className="tab-pill" transition={{ duration: 0.4, ease: EXPO_OUT }} />}
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="enter" style={{ '--i': 2 }}>
            <h1>{title}</h1>
            <p className="sub">{sub}</p>
          </div>
          {children}
        </div>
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
