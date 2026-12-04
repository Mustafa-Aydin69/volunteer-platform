import { useState } from 'react'
import { BASE_URL } from '../api/client.js'
import Alert from './Alert.jsx'

const PREFIX = 'IMC-'
// Mirrors the backend generator: six symbols, without the look-alikes 0/O and 1/I.
const BODY = /^[2-9A-HJ-NP-Z]{6}$/

// People retype codes from paper, so case, spaces and a missing prefix are all accepted.
// Returns null when the text cannot be a certificate code.
function normalizeCode(text) {
  const compact = text.replace(/\s/g, '').toUpperCase().replace(/^IMC-?(?=.{6}$)/, '')
  return BODY.test(compact) ? PREFIX + compact : null
}

export default function VerifyCertificate() {
  const [text, setText] = useState('')
  const [invalid, setInvalid] = useState(false)

  const submit = (event) => {
    event.preventDefault()
    const code = normalizeCode(text)
    setInvalid(!code)
    // The backend serves the certificate page itself, including its "not found" view.
    if (code) window.open(`${BASE_URL}/certificates/${code}`, '_blank', 'noopener')
  }

  const change = (event) => {
    setText(event.target.value)
    setInvalid(false)
  }

  return (
    <section className="sec verify" aria-labelledby="verifyTitle">
      <div>
        <h2 id="verifyTitle">Belge doğrula</h2>
        <p>Katılım belgesindeki kodu yaz; belge gerçekten İmece'den mi, hemen gör.</p>
      </div>
      <form className="verify-form" onSubmit={submit}>
        <label className="sr-only" htmlFor="verifyCode">Belge kodu</label>
        <input
          id="verifyCode" className="inp mono" placeholder="IMC-XXXXXX" maxLength={14}
          autoComplete="off" autoCapitalize="characters" spellCheck={false}
          aria-invalid={invalid} value={text} onChange={change}
        />
        <button type="submit" className="btn btn-primary" disabled={!text.trim()}>
          Doğrula <span className="ms" aria-hidden="true">arrow_outward</span>
        </button>
        <div className="verify-error">
          <Alert>{invalid && 'Kod IMC- ve ardından 6 karakterden oluşur, örneğin IMC-7F3K9Q.'}</Alert>
        </div>
      </form>
    </section>
  )
}
