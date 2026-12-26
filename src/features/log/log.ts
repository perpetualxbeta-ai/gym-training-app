import { newId } from '../../lib/id'
import type { Day, Entry, Exercise, Log, LoggedSet, SetKind, Unit } from './types'

export const UNITS: { id: Unit; label: string; step: number }[] = [
  { id: 'kg', label: 'kg', step: 2.5 },
  { id: 'kg/side', label: 'kg/side', step: 1.25 },
  { id: 'lb', label: 'lb', step: 1 },
  { id: 'plates', label: 'plates', step: 1 },
]

export const KINDS: { id: SetKind; label: string; short: string }[] = [
  { id: 'normal', label: 'Normal', short: '' },
  { id: 'ignition', label: 'Ignition', short: 'ignition' },
  { id: 'effective', label: 'ER', short: 'ER' },
  { id: 'warmup', label: 'Warm-up', short: 'warm-up' },
  { id: 'drop', label: 'Drop set', short: 'drop' },
  { id: 'failure', label: 'To failure', short: 'to failure' },
]

export const GROUPS = [
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Legs, carries & grip',
  'Core',
  'Other',
]

export const LIMITS = {
  weight: { min: 0, max: 999 },
  reps: { min: 0, max: 999 },
  sets: { min: 1, max: 20 },
} as const

export const MAX_NAME = 80
export const MAX_NOTE = 1000

/* Dates */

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

/* Reading */

export const sameName = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase()

export const findDay = (log: Log, date: string) => log.days.find((day) => day.date === date)

export const findEntry = (log: Log, date: string, exerciseId: string) =>
  findDay(log, date)?.entries.find((entry) => entry.exerciseId === exerciseId)

export interface PastEntry {
  day: Day
  entry: Entry
}

/** Every time an exercise was done, newest first. `before` leaves out that date and later. */
export function historyOf(log: Log, exerciseId: string, before?: string): PastEntry[] {
  return log.days.flatMap((day) => {
    if (before !== undefined && day.date >= before) return []
    const entry = day.entries.find((e) => e.exerciseId === exerciseId)
    return entry ? [{ day, entry }] : []
  })
}

/** Such as "10 kg · 29 ignition, 20 ER" or "60 kg · 4 × 10". */
export function formatSets(sets: LoggedSet[]): string {
  const groups: { head: string; parts: { text: string; count: number }[] }[] = []
  for (const set of sets) {
    const unit = set.unit === 'plates' && set.weight === 1 ? 'plate' : set.unit
    const head = set.weight > 0 ? `${set.weight} ${unit}` : 'No weight'
    const kind = KINDS.find((k) => k.id === set.kind)?.short
    const text = [set.reps > 0 ? set.reps : '1 set', kind].filter(Boolean).join(' ')
    let group = groups.at(-1)
    if (group?.head !== head) {
      group = { head, parts: [] }
      groups.push(group)
    }
    const part = group.parts.at(-1)
    if (part?.text === text) part.count++
    else group.parts.push({ text, count: 1 })
  }
  return groups
    .map(({ head, parts }) => {
      const reps = parts.map((p) => (p.count > 1 ? `${p.count} × ${p.text}` : p.text))
      return `${head} · ${reps.join(', ')}`
    })
    .join('; ')
}

export const describeEntry = ({ sets, note }: Entry) =>
  [formatSets(sets), note.trim()].filter(Boolean).join('. ')

export type SetValues = Omit<LoggedSet, 'id'>

const UNIT_WORDS = /(\d+(?:\.\d+)?)\s*(kg|lbs?|pounds?|plates?)\b(\s*per side)?/i

/** The first weight mentioned in free text. */
export function findWeight(text: string): { weight: number; unit: Unit } | null {
  const match = UNIT_WORDS.exec(text)
  if (!match) return null
  const word = match[2].toLowerCase()
  const unit = word === 'kg' ? (match[3] ? 'kg/side' : 'kg') : word.startsWith('pl') ? 'plates' : 'lb'
  return { weight: Number(match[1]), unit }
}

/** What to fill in first: the set just done, or else how this exercise started last time. */
export function suggestSet(log: Log, date: string, exerciseId: string): SetValues {
  const current = findEntry(log, date, exerciseId)?.sets.at(-1)
  if (current) return { ...current, kind: nextKind(current.kind) }
  const last = historyOf(log, exerciseId, date)[0]?.entry
  if (last && last.sets.length > 0) return { ...last.sets[0] }
  const noted = last && findWeight(last.note)
  return { weight: 10, unit: 'kg', ...noted, reps: 10, kind: 'normal' }
}

/** The short sets come straight after an ignition set. */
export const nextKind = (kind: SetKind): SetKind => (kind === 'ignition' ? 'effective' : kind)

/* Changing. Each returns a new log. */

function updateDay(log: Log, date: string, change: (day: Day) => Day): Log {
  const next = change(findDay(log, date) ?? { date, title: '', entries: [] })
  const isEmpty = next.entries.length === 0 && next.title.trim() === ''
  const days = log.days.filter((day) => day.date !== date)
  if (!isEmpty) days.push(next)
  return { ...log, days: days.sort((a, b) => b.date.localeCompare(a.date)) }
}

export const setTitle = (log: Log, date: string, title: string) =>
  updateDay(log, date, (day) => ({ ...day, title }))

/** Creates the day and entry if needed, and drops them again once they are empty. */
export function updateEntry(
  log: Log,
  date: string,
  exerciseId: string,
  change: (entry: Entry) => Entry,
): Log {
  return updateDay(log, date, (day) => {
    const existing = day.entries.find((e) => e.exerciseId === exerciseId)
    const next = change(existing ?? { exerciseId, sets: [], note: '' })
    const entries = existing
      ? day.entries.map((e) => (e === existing ? next : e))
      : [...day.entries, next]
    return { ...day, entries: entries.filter((e) => e.sets.length > 0 || e.note !== '') }
  })
}

export const makeSets = (values: SetValues, count: number): LoggedSet[] =>
  Array.from({ length: count }, () => ({ ...values, id: newId() }))

export function saveExercise(log: Log, exercise: Exercise): Log {
  const exists = log.exercises.some((e) => e.id === exercise.id)
  return {
    ...log,
    exercises: exists
      ? log.exercises.map((e) => (e.id === exercise.id ? exercise : e))
      : [...log.exercises, exercise],
  }
}

export interface MergeResult {
  log: Log
  /** Entries that were added, and ones left out because that exercise was already logged that day. */
  added: number
  skipped: number
}

/** Adds imported records without changing what is already logged. */
export function mergeLog(current: Log, incoming: Log): MergeResult {
  let log = current
  let added = 0
  let skipped = 0
  const ids = new Map<string, string>()
  for (const exercise of incoming.exercises) {
    const existing = log.exercises.find((e) => sameName(e.name, exercise.name))
    ids.set(exercise.id, existing?.id ?? exercise.id)
    if (!existing) log = saveExercise(log, exercise)
  }
  for (const day of incoming.days) {
    if (day.title && !findDay(log, day.date)?.title) log = setTitle(log, day.date, day.title)
    for (const entry of day.entries) {
      const exerciseId = ids.get(entry.exerciseId)
      if (!exerciseId) continue
      if (findEntry(log, day.date, exerciseId)) {
        skipped++
        continue
      }
      log = updateEntry(log, day.date, exerciseId, () => ({ ...entry, exerciseId }))
      added++
    }
  }
  return { log, added, skipped }
}

/* Parsing of stored data and backups: never trust it to match the current shape. */

type Loose = Record<string, unknown>
const isObject = (v: unknown): v is Loose => typeof v === 'object' && v !== null
const list = (v: unknown): Loose[] => (Array.isArray(v) ? v.filter(isObject) : [])
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')
const number = (v: unknown, { min, max }: { min: number; max: number }) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : 0

function parseSet(raw: Loose): LoggedSet[] {
  const weight = number(raw.weight, LIMITS.weight)
  const reps = Math.round(number(raw.reps, LIMITS.reps))
  if (weight === 0 && reps === 0) return []
  return [
    {
      id: text(raw.id, 40) || newId(),
      weight,
      reps,
      unit: UNITS.find((u) => u.id === raw.unit)?.id ?? 'kg',
      kind: KINDS.find((k) => k.id === raw.kind)?.id ?? 'normal',
    },
  ]
}

export function parseLog(raw: unknown): Log {
  const stored = isObject(raw) ? raw : {}
  const log: Log = { exercises: [], days: [] }
  for (const item of list(stored.exercises)) {
    const exercise = {
      id: text(item.id, 40),
      name: text(item.name, MAX_NAME).trim(),
      group: text(item.group, MAX_NAME) || 'Other',
    }
    if (exercise.id && exercise.name) log.exercises.push(exercise)
  }
  const known = new Set(log.exercises.map((e) => e.id))
  const dates = new Set<string>()
  for (const item of list(stored.days)) {
    const date = text(item.date, 10)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || dates.has(date)) continue
    dates.add(date)
    const entries = list(item.entries).flatMap((entry): Entry[] => {
      const exerciseId = text(entry.exerciseId, 40)
      const sets = list(entry.sets).flatMap(parseSet)
      const note = text(entry.note, MAX_NOTE)
      return known.has(exerciseId) && (sets.length > 0 || note) ? [{ exerciseId, sets, note }] : []
    })
    log.days.push({ date, title: text(item.title, MAX_NAME), entries })
  }
  log.days.sort((a, b) => b.date.localeCompare(a.date))
  return log
}
