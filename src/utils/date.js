const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December']

export function pad (n) {
  return String(n).padStart(2, '0')
}

/** Local date as yyyy-mm-dd. */
export function toISODate (d) {
  const date = d instanceof Date ? d : new Date(d)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function today () {
  return toISODate(new Date())
}

export function parseISODate (s) {
  const [y, m, d] = String(s).slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays (s, n) {
  const d = parseISODate(s)
  d.setDate(d.getDate() + n)
  return toISODate(d)
}

/** Monday of the week containing the given date. */
export function startOfWeek (s) {
  const d = parseISODate(s)
  const day = d.getDay() || 7
  d.setDate(d.getDate() - day + 1)
  return toISODate(d)
}

export function weekDays (weekStart) {
  return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
}

export function monthRange (year, month) {
  const last = new Date(year, month, 0).getDate()
  return { start: `${year}-${pad(month)}-01`, end: `${year}-${pad(month)}-${pad(last)}` }
}

export function monthName (month) {
  return MONTHS[month - 1]
}

export function formatDate (value) {
  if (!value) return '-'
  const d = parseISODate(value)
  return `${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}, ${d.getFullYear()}`
}

export function formatDateTime (value) {
  if (!value) return '-'
  const d = new Date(value)
  return `${formatDate(toISODate(d))} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Next pay date on or after `from` for a given day of month. */
export function nextPayDate (payDay, from = new Date()) {
  const y = from.getFullYear()
  const m = from.getMonth()
  const clamp = (yy, mm) => Math.min(payDay, new Date(yy, mm + 1, 0).getDate())
  let candidate = new Date(y, m, clamp(y, m))
  if (candidate < new Date(y, m, from.getDate())) {
    candidate = new Date(y, m + 1, clamp(y, m + 1))
  }
  return toISODate(candidate)
}
