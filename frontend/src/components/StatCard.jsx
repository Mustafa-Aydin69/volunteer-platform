// One big number with its label, used in every panel's summary row.
export default function StatCard({ value, label }) {
  return (
    <div className="stat">
      <b className="num">{value}</b>
      <span>{label}</span>
    </div>
  )
}
