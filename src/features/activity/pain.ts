import { PAINS } from './rating'

export const PAIN_KEY = 'gym.pain.v1'

export const MAX_SCORE = 10
export const MAX_AREA = 40
export const MAX_PAIN_NOTE = 1000
const MAX_ID = 40

/** '' when the time of day wasn't noted. */
export type TimeOfDay = '' | 'am' | 'pm'

export const TIMES: { id: TimeOfDay; label: string }[] = [
  { id: '', label: 'Not noted' },
  { id: 'am', label: 'Morning' },
  { id: 'pm', label: 'PM' },
]

/** Pain or soreness in one part of the body at one moment. A day can have several. */
export interface PainEntry {
  id: string
  /** Local date as YYYY-MM-DD. */
  date: string
  time: TimeOfDay
  /** The part of the body, or the injury, in the person's own words. */
  area: string
  /** 0 (none) to 10 (worst). */
  score: number
  note: string
}

/* Reading */

/** The 0-10 score on the same scale as workout ratings: 1-3 mild, 4-6 moderate, 7-10 severe. */
export function levelOf(score: number): number {
  if (score <= 0) return 0
  if (score <= 3) return 1
  return score <= 6 ? 2 : 3
}

export const levelName = (score: number) =>
  PAINS.find((p) => p.value === levelOf(score))?.label ?? ''

/** A workout's rating has no score, so it counts as the middle of its level. */
const MIDDLES = [0, 2, 5, 8.5]

/** The worst pain of a day from 0 to 10, from its entries and its workout ratings. */
export function worstScore(entries: PainEntry[], ratedLevel?: number): number | undefined {
  const scores = entries.map((e) => e.score)
  if (ratedLevel !== undefined) scores.push(MIDDLES[ratedLevel])
  return scores.length > 0 ? Math.max(...scores) : undefined
}

/** Such as "Rotator cuff: 4 out of 10, moderate. Morning". */
export function describePain({ area, score, time }: PainEntry): string {
  const when = time && TIMES.find((t) => t.id === time)?.label
  return [`${area}: ${score} out of 10, ${levelName(score).toLowerCase()}`, when].filter(Boolean).join('. ')
}

const sameArea = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

/** Each area once, the most recently noted first. */
export function areasOf(entries: PainEntry[]): string[] {
  const areas: string[] = []
  for (const { area } of entries) if (!areas.some((a) => sameArea(a, area))) areas.push(area)
  return areas
}

/* Changing. Each returns a new list, newest first. */

const sorted = (entries: PainEntry[]) => {
  const order = (e: PainEntry) => e.date + { am: '1', '': '2', pm: '3' }[e.time]
  return [...entries].sort((a, b) => order(b).localeCompare(order(a)))
}

/** Adds the entry, or replaces the one with the same id. */
export const savePain = (entries: PainEntry[], entry: PainEntry) =>
  sorted([entry, ...entries.filter((e) => e.id !== entry.id)])

export const removePain = (entries: PainEntry[], id: string) => entries.filter((e) => e.id !== id)

/** Adds what a backup has and this phone lacks. */
export function mergePain(current: PainEntry[], incoming: PainEntry[]): PainEntry[] {
  const known = new Set(current.map((e) => e.id))
  return sorted([...current, ...incoming.filter((e) => !known.has(e.id))])
}

/* Parsing of stored data and backups: never trust it to match the current shape. */

const isDate = (v: unknown): v is string =>
  typeof v === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  !Number.isNaN(Date.parse(v)) &&
  new Date(v).toISOString().startsWith(v)

export function parsePain(raw: unknown): PainEntry[] {
  const ids = new Set<string>()
  const entries = (Array.isArray(raw) ? raw : []).flatMap((item: unknown): PainEntry[] => {
    if (typeof item !== 'object' || item === null) return []
    const { id, date, time, area, score, note } = item as Record<string, unknown>
    if (typeof id !== 'string' || !id || id.length > MAX_ID || ids.has(id) || !isDate(date)) return []
    if (typeof area !== 'string' || !area.trim()) return []
    if (!Number.isInteger(score) || Number(score) < 0 || Number(score) > MAX_SCORE) return []
    ids.add(id)
    return [
      {
        id,
        date,
        time: TIMES.find((t) => t.id === time)?.id ?? '',
        area: area.trim().slice(0, MAX_AREA),
        score: Number(score),
        note: typeof note === 'string' ? note.slice(0, MAX_PAIN_NOTE) : '',
      },
    ]
  })
  return sorted(entries)
}
