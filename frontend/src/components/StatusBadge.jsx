const LABELS = {
  PENDING: ['Beklemede', 'wait'],
  APPROVED: ['Onaylandı', 'ok'],
  REJECTED: ['Reddedildi', 'no'],
  WITHDRAWN: ['Geri çekildi', 'plain'],
  DRAFT: ['Taslak', 'plain'],
  PUBLISHED: ['Yayında', 'ok'],
  CANCELLED: ['İptal edildi', 'no'],
  COMPLETED: ['Tamamlandı', 'plain'],
}

export default function StatusBadge({ status }) {
  const [label, tone] = LABELS[status] || [status, 'plain']
  return <span className={`chip ${tone}`}>{label}</span>
}
