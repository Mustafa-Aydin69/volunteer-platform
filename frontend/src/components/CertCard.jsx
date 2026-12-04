import { formatDate, formatHours } from '../utils/format.js'

export default function CertCard({ certificate: c }) {
  return (
    <article className="cert">
      <div className="cert-dots" aria-hidden="true">
        {Array.from({ length: 18 }, (_, i) => <i key={i} />)}
      </div>
      <span className="code">{c.code}</span>
      <div>
        <h3>{c.projectTitle}</h3>
        <p>{c.organizationName} · {formatDate(c.projectStartDate)} – {formatDate(c.projectEndDate)}</p>
      </div>
      <div className="row2">
        <p className="num">{formatHours(c.totalHours)} saat · {formatDate(c.issuedAt)}</p>
        <a className="btn btn-sm" href={c.url} target="_blank" rel="noreferrer">
          Belgeyi aç <span className="ms" aria-hidden="true">arrow_outward</span>
        </a>
      </div>
    </article>
  )
}
