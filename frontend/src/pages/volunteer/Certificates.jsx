import { listMyCertificates } from '../../api/volunteer.js'
import AsyncView from '../../components/AsyncView.jsx'
import CertCard from '../../components/CertCard.jsx'
import { useAsync } from '../../hooks/useAsync.js'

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
            {certificates.map((c) => <CertCard key={c.id} certificate={c} />)}
          </div>
        )}
      </AsyncView>
    </>
  )
}
