import { listMyCertificates } from '../../api/volunteer.js'
import AsyncView from '../../components/AsyncView.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { formatDate, formatHours } from '../../utils/format.js'

export default function Certificates() {
  const state = useAsync(listMyCertificates, [])

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Belgelerim</h1>
          <p>Proje bitince kuruluşun hazırladığı katılım belgeleri. Kodla herkes doğrulayabilir.</p>
        </div>
      </div>
      <AsyncView
        state={state}
        empty="Henüz belgen yok"
        emptyText="Katıldığın proje bitip saatlerin onaylanınca kuruluş belgeni hazırlar."
      >
        {(certificates) => (
          <div className="cert-grid">
            {certificates.map((c) => (
              <article key={c.id} className="cert">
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
                    Belgeyi aç <span className="ms" aria-hidden="true">open_in_new</span>
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </AsyncView>
    </>
  )
}
