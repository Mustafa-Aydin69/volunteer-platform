const MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara']

// Dates arrive as "YYYY-MM-DD" (LocalDate). new Date() would read them as UTC midnight and
// can show the previous day in some time zones, so the text is split instead.
export function formatDate(value) {
  if (!value) return ''
  const [year, month, day] = value.slice(0, 10).split('-')
  return `${day}.${month}.${year}`
}

// LocalDateTime comes as "YYYY-MM-DDTHH:mm:ss"; Istanbul time already, no conversion.
export function formatDateTime(value) {
  if (!value) return ''
  return `${formatDate(value)} ${value.slice(11, 16)}`
}

export function dateParts(value) {
  const [, month, day] = value.slice(0, 10).split('-')
  return { day: Number(day), month: MONTHS[Number(month) - 1] }
}

// The backend decides "today" in Istanbul; the form must agree even on a laptop set to UTC.
export function todayInIstanbul() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date())
}

export function formatHours(value) {
  return Number(value ?? 0).toLocaleString('tr-TR', { maximumFractionDigits: 1 })
}

// Turkish users type "2,5"; the API expects 2.5.
export function parseHours(text) {
  const normalized = String(text).trim().replace(',', '.')
  return normalized === '' ? NaN : Number(normalized)
}

export function initials(fullName) {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toLocaleUpperCase('tr'))
    .join('')
}
