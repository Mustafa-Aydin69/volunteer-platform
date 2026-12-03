import { Link } from 'react-router-dom'

export default function NotFound({ title = 'Sayfa bulunamadı', text = 'Aradığın adres taşınmış ya da hiç var olmamış olabilir.' }) {
  return (
    <section className="empty notfound">
      <h1>{title}</h1>
      <p>{text}</p>
      <Link className="btn btn-primary" to="/projects">Projelere göz at</Link>
    </section>
  )
}
