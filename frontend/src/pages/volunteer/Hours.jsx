import { listMyApplications, listMyHours } from '../../api/volunteer.js'
import HoursPanel from '../../components/HoursPanel.jsx'
import { useAsync } from '../../hooks/useAsync.js'

export default function Hours() {
  const hours = useAsync(listMyHours, [])
  const applications = useAsync(listMyApplications, [])

  return (
    <>
      <div className="page-head enter">
        <div>
          <h1>Saatlerim</h1>
          <p>Proje günü çalıştığın saati gir; kuruluş onaylayınca belgene eklenir.</p>
        </div>
      </div>
      <div className="narrow-panel enter" style={{ '--i': 1 }}>
        <HoursPanel title="Yeni kayıt" hours={hours} applications={applications} />
      </div>
    </>
  )
}
