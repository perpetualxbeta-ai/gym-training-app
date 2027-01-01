/** Dates are local and written as YYYY-MM-DD, so they sort and compare as text. */

const pad = (n: number) => String(n).padStart(2, '0')

/** Year, month (1-12) and day as YYYY-MM-DD, or null if there is no such day. */
export function toIsoDate(year: number, month: number, day: number): string | null {
  const date = new Date(year, month - 1, day)
  const isReal =
    year > 1999 && year < 2100 && date.getMonth() === month - 1 && date.getDate() === day
  return isReal ? `${year}-${pad(month)}-${pad(day)}` : null
}

export function today(): string {
  const now = new Date()
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function formatDate(iso: string): string {
  if (iso === today()) return 'Today'
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: year === new Date().getFullYear() ? undefined : 'numeric',
  })
}

/** Such as "20 Dec". */
export function formatShortDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

// Counted in UTC, where every day has 24 hours, so clock changes can't skip or repeat a day.
const DAY_MS = 86_400_000
const toUtc = (iso: string) => Date.parse(`${iso}T00:00:00Z`)

export const addDays = (iso: string, days: number) =>
  new Date(toUtc(iso) + days * DAY_MS).toISOString().slice(0, 10)

/** 0 for Monday to 6 for Sunday. */
export const weekday = (iso: string) => (new Date(toUtc(iso)).getUTCDay() + 6) % 7

/** The Monday of that week. */
export const weekStart = (iso: string) => addDays(iso, -weekday(iso))
