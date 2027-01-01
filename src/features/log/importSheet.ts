import { toIsoDate } from '../../lib/date'
import { newId } from '../../lib/id'
import { parseActivity, type Activity } from '../activity/activity'
import { parsePain, type PainEntry } from '../activity/pain'
import { findWeight, makeSets, MAX_NAME, MAX_NOTE, parseLog, sameName } from './log'
import { parseProgram, type Program } from './program'
import type { Entry, Log, LoggedSet, SetKind } from './types'

export interface ImportResult {
  log: Log
  /** Timer sessions and goals, from a backup. */
  activity?: Activity
  /** Pain and soreness, from a backup or a file of its own. */
  pain?: PainEntry[]
  /** A weekly program, from its own file or a backup. */
  program?: Program
  /** Columns and rows with records that were left out, because their date couldn't be read. */
  undated: string[]
}

/**
 * Reads a backup, or a spreadsheet with one exercise per row and one date per column:
 *
 *   Exercise | Last done | Last measurement | 18 Oct 26 | 24 Oct 26 | ...
 *   Workout  |           |                  | Pull      | Chest     | ...
 *   CHEST
 *   Flat dumbbell | ...
 *
 * "Last done" and "Last measurement" are optional, as is the "Workout" row. A row in capitals
 * with nothing else in it starts a muscle group. Returns null if the text is neither.
 */
export function readImport(source: string): ImportResult | null {
  if (source.trimStart().startsWith('{')) {
    try {
      const raw = JSON.parse(source)
      const log = parseLog(raw)
      const activity = parseActivity(raw.activity)
      const program = parseProgram(raw.program) ?? undefined
      const pain = parsePain(raw.pain)
      const isEmpty =
        log.exercises.length === 0 && activity.sessions.length === 0 && pain.length === 0 && !program
      return isEmpty ? null : { log, activity, program, pain, undated: [] }
    } catch {
      return null
    }
  }
  return readSheet(source)
}

function readSheet(source: string): ImportResult | null {
  const rows = readRows(source)
  const headerIndex = rows.findIndex((row) => sameName(row[0] ?? '', 'Exercise'))
  if (headerIndex < 0) return null
  const header = rows[headerIndex]
  const lastDone = header.findIndex((cell) => /^last done/i.test(cell))
  const lastMeasurement = header.findIndex((cell) => /^last measurement/i.test(cell))
  const dates = header.map(readDate)

  const undated = header.filter(
    (_, i) =>
      i > 0 &&
      i !== lastDone &&
      i !== lastMeasurement &&
      !dates[i] &&
      rows.slice(headerIndex + 1).some((row) => row[i]),
  ).map((cell) => cell || 'a column with no date')

  const log: Log = { exercises: [], days: [] }
  const dayOf = (date: string) => {
    let day = log.days.find((d) => d.date === date)
    if (!day) log.days.push((day = { date, title: '', entries: [] }))
    return day
  }
  const add = (date: string, exerciseId: string, cell: string) => {
    const { entries } = dayOf(date)
    const next: Entry = { exerciseId, ...readMeasurement(cell) }
    const existing = entries.find((e) => e.exerciseId === exerciseId)
    if (!existing) entries.push(next)
    else {
      existing.sets.push(...next.sets)
      existing.note = [existing.note, next.note].filter(Boolean).join('. ')
    }
  }

  let group = 'Other'
  for (const row of rows.slice(headerIndex + 1)) {
    const name = row[0]
    if (!name) continue
    if (sameName(name, 'Workout')) {
      dates.forEach((date, i) => {
        if (date && row[i]) dayOf(date).title = row[i].slice(0, MAX_NAME)
      })
      continue
    }
    const isHeading = name === name.toUpperCase() && row.slice(1).every((cell) => !cell)
    if (isHeading) {
      group = name[0] + name.slice(1).toLowerCase()
      continue
    }
    let exercise = log.exercises.find((e) => sameName(e.name, name))
    if (!exercise) {
      exercise = { id: newId(), name: name.slice(0, MAX_NAME), group }
      log.exercises.push(exercise)
    }
    const measured = row[lastMeasurement]
    const measuredOn = readDate(row[lastDone] ?? '')
    if (measured && measuredOn) add(measuredOn, exercise.id, measured)
    else if (measured) undated.push(name)
    dates.forEach((date, i) => {
      if (date && row[i]) add(date, exercise.id, row[i])
    })
  }
  log.days.sort((a, b) => b.date.localeCompare(a.date))
  return log.exercises.length > 0 ? { log, undated } : null
}

/** Tab-separated (copied cells) or comma-separated (a CSV file), with quoted cells. */
function readRows(source: string): string[][] {
  const delimiter = source.includes('\t') ? '\t' : ','
  const rows: string[][] = [[]]
  let cell = ''
  let quoted = false
  const endCell = () => {
    rows.at(-1)!.push(cell.replace(/\s+/g, ' ').trim())
    cell = ''
  }
  const input = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  for (let i = 0; i < input.length; i++) {
    const char = input[i]
    if (quoted) {
      if (char !== '"') cell += char
      else if (input[i + 1] === '"') cell += input[++i]
      else quoted = false
    } else if (char === '"' && cell === '') quoted = true
    else if (char === delimiter) endCell()
    else if (char === '\n') {
      endCell()
      rows.push([])
    } else cell += char
  }
  endCell()
  return rows
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

/**
 * Reads 18 Oct 26, 18-Oct-2026, 19/12/2026 (day first) and 2026-12-19. Apple Numbers adds a
 * time when it exports, as in "18 Oct 2026 12:00 AM", which is ignored.
 */
export function readDate(cell: string): string | null {
  const source = cell.replace(/,?\s+\d{1,2}:\d{2}(:\d{2})?(\s*[ap]m)?$/i, '')
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(source)
  if (iso) return toIsoDate(Number(iso[1]), Number(iso[2]), Number(iso[3]))
  const match = /^(\d{1,2})[\s/-]([a-z]+|\d{1,2})[\s/-](\d{4}|\d{2})$/i.exec(source)
  if (!match) return null
  const month = /\d/.test(match[2])
    ? Number(match[2])
    : MONTHS.indexOf(match[2].slice(0, 3).toLowerCase()) + 1
  const year = Number(match[3])
  return toIsoDate(year < 100 ? 2000 + year : year, month, Number(match[1]))
}

/**
 * Turns "10Kg. 29 ignition. 20 ER" into sets, but only when every word is understood.
 * Anything else is kept word for word as a remark, so nothing is lost or guessed.
 */
export function readMeasurement(source: string): { sets: LoggedSet[]; note: string } {
  const asNote = { sets: [], note: source.slice(0, MAX_NOTE) }
  const start = /^(\d+(?:\.\d+)?)\s*(kg|lbs?|pounds?|plates?)(\s*per side)?[\s.,]+(?=\S)/i.exec(source)
  const weight = start && findWeight(start[0])
  if (!start || !weight) return asNote

  const sets: LoggedSet[] = []
  const add = (reps: string, kind: SetKind, count = '1') => {
    if (Number(reps) > 999 || Number(count) > 20) return false
    sets.push(...makeSets({ ...weight, reps: Number(reps), kind }, Number(count)))
    return true
  }
  // Tried in order at each position. "3x12-15" must not be read as 3x12.
  const end = '(?![\\w-])[\\s.,]*'
  const patterns: [RegExp, (m: RegExpExecArray) => boolean][] = [
    [RegExp(`^(\\d+)\\s*(?:x|sets (?:of|x))\\s*(\\d+)(?:\\s*reps)?${end}`, 'i'), (m) => add(m[2], 'normal', m[1])],
    [RegExp(`^ignition (?:at )?(\\d+)(?:\\s*reps)?${end}`, 'i'), (m) => add(m[1], 'ignition')],
    [RegExp(`^(\\d+)\\s*ignition${end}`, 'i'), (m) => add(m[1], 'ignition')],
    [RegExp(`^(\\d+)\\s*(?:ER|effective reps)${end}`, 'i'), (m) => add(m[1], 'effective')],
    [RegExp(`^(\\d+)(?:\\s*reps)?${end}`, 'i'), (m) => add(m[1], 'normal')],
  ]
  let rest = source.slice(start[0].length)
  while (rest) {
    const matched = patterns.some(([pattern, use]) => {
      const match = pattern.exec(rest)
      if (!match || !use(match)) return false
      rest = rest.slice(match[0].length)
      return true
    })
    if (!matched) return asNote
  }
  return { sets, note: '' }
}
