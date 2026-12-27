import { newId } from '../../lib/id'
import { describeRating, hasRating, parseRating, type Rating } from '../activity/rating'
import { formatSets, parseLog, sameName } from './log'
import type { Log } from './types'

/**
 * Date, workout, muscle group, exercise, sets with effort and pain, remarks, and the app's data as
 * JSON for restoring. A new column would need the script in each person's sheet to be replaced.
 */
export type SheetRow = string[]

/** The rows for some days. A day with a title but no exercises gets a row of its own. */
export function toRows(log: Log, dates: string[]): SheetRow[] {
  const exercises = new Map(log.exercises.map((e) => [e.id, e]))
  return log.days
    .filter((day) => dates.includes(day.date))
    .flatMap((day) => {
      if (day.entries.length === 0) return [[day.date, day.title, '', '', '', '', '']]
      return day.entries.map((entry) => {
        const { sets, note, effort, pain } = entry
        const exercise = exercises.get(entry.exerciseId)
        const data = hasRating(entry)
          ? JSON.stringify({ sets, effort, pain })
          : sets.length > 0
            ? JSON.stringify(sets)
            : ''
        return [
          day.date,
          day.title,
          exercise?.group ?? '',
          exercise?.name ?? '',
          [formatSets(sets), describeRating(entry)].filter(Boolean).join('. '),
          note,
          data,
        ]
      })
    })
}

export function fromRows(raw: unknown): Log {
  const exercises: { id: string; name: string; group: string }[] = []
  const days = new Map<string, { date: string; title: string; entries: unknown[] }>()
  for (const row of Array.isArray(raw) ? raw : []) {
    if (!Array.isArray(row)) continue
    const [date, title, group, name, setsText, note, data] = row.map(String)
    const day = days.get(date) ?? { date, title, entries: [] }
    days.set(date, day)
    if (!name) continue
    let exercise = exercises.find((e) => sameName(e.name, name))
    if (!exercise) exercises.push((exercise = { id: newId(), name, group }))
    const saved = readData(data)
    // A row typed by hand has no app data, so its text is kept as a remark.
    const remark = saved ? note : [setsText, note].filter(Boolean).join('. ')
    day.entries.push({ exerciseId: exercise.id, sets: [], ...saved, note: remark })
  }
  return parseLog({ exercises, days: [...days.values()] })
}

/** A list of sets, or an object with sets and a rating. Null if there is nothing in it. */
function readData(data: string | undefined): (Rating & { sets: unknown[] }) | null {
  try {
    const raw: unknown = JSON.parse(data || 'null')
    if (Array.isArray(raw)) return raw.length > 0 ? { sets: raw } : null
    if (typeof raw !== 'object' || raw === null) return null
    const { sets } = raw as { sets?: unknown }
    const saved = { sets: Array.isArray(sets) ? sets : [], ...parseRating(raw) }
    return saved.sets.length > 0 || hasRating(saved) ? saved : null
  } catch {
    return null
  }
}

/** Dates whose rows would differ, including those of an exercise that was renamed. */
export function changedDates(before: Log, after: Log): string[] {
  const old = new Map(before.exercises.map((e) => [e.id, e]))
  const renamed = new Set(
    after.exercises
      .filter((e) => {
        const previous = old.get(e.id)
        return previous && (previous.name !== e.name || previous.group !== e.group)
      })
      .map((e) => e.id),
  )
  const oldDays = new Map(before.days.map((day) => [day.date, day]))
  const dates = after.days
    .filter(
      (day) =>
        oldDays.get(day.date) !== day || day.entries.some((e) => renamed.has(e.exerciseId)),
    )
    .map((day) => day.date)
  const remaining = new Set(after.days.map((day) => day.date))
  return [...dates, ...before.days.map((day) => day.date).filter((date) => !remaining.has(date))]
}
