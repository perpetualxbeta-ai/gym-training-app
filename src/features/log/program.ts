import { today, weekday, weekStart } from '../../lib/date'
import {
  findEntry,
  formatSets,
  historyOf,
  LIMITS,
  makeSets,
  MAX_GUIDANCE,
  MAX_NAME,
  parseSet,
  sameName,
  saveExercise,
  updateEntry,
  withGuidance,
} from './log'
import { newId } from '../../lib/id'
import type { Exercise, Log, LoggedSet } from './types'

export const PROGRAM_KEY = 'gym.program.v1'

/** One line of the program: an exercise and what is planned for it. */
export interface PlannedExercise {
  id: string
  name: string
  group: string
  /** The amount in the program's own words, such as "3 × 8-12". */
  target: string
  sets: number
  /** What a tick logs for each set. With neither, a tick logs the target as a remark. */
  reps: number
  seconds: number
  isBodyweight: boolean
  guidance: string
}

export interface ProgramDay {
  id: string
  title: string
  /** 0 for Monday to 6 for Sunday. */
  weekday: number
  exercises: PlannedExercise[]
}

/** What a tick added to the log, so that taking it off removes just that. */
export interface Tick {
  date: string
  sets: LoggedSet[]
  note: string
}

export interface Program {
  title: string
  days: ProgramDay[]
  /** The latest tick of each planned exercise, by its id. One from an earlier week no longer counts. */
  ticks: Record<string, Tick>
}

const MAX_ID = 100

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/* Reading */

/** This week's tick, if any. Weeks start on Monday, as in the Activity tab. */
export function tickOf(program: Program, id: string): Tick | undefined {
  const tick = Object.hasOwn(program.ticks, id) ? program.ticks[id] : undefined
  return tick && weekStart(tick.date) === weekStart(today()) ? tick : undefined
}

export const countTicked = (program: Program, exercises: PlannedExercise[]) =>
  exercises.filter((e) => tickOf(program, e.id)).length

/** Today's day, or else the next one in the week, or else the first. */
export const startingDay = (program: Program): ProgramDay | undefined =>
  program.days.find((day) => day.weekday >= weekday(today())) ?? program.days[0]

export const findPlanned = (log: Log, planned: PlannedExercise) =>
  log.exercises.find((e) => sameName(e.name, planned.name))

/* Changing. Each returns new values. */

/** The log with the exercise in it, which it may not have yet. */
export function withPlanned(log: Log, planned: PlannedExercise): { log: Log; exercise: Exercise } {
  const existing = findPlanned(log, planned)
  if (existing) return { log, exercise: existing }
  const exercise = withGuidance(
    { id: newId(), name: planned.name, group: planned.group },
    planned.guidance,
  )
  return { log: saveExercise(log, exercise), exercise }
}

/** The planned sets, at the weight used last time. */
function plannedSets(log: Log, exerciseId: string, planned: PlannedExercise): LoggedSet[] {
  const { reps, seconds, sets, isBodyweight } = planned
  if (reps === 0 && seconds === 0) return []
  const last = historyOf(log, exerciseId).find(({ entry }) => entry.sets.length > 0)?.entry.sets[0]
  return makeSets(
    {
      weight: last?.weight ?? 0,
      unit: last?.unit ?? (isBodyweight ? 'bodyweight' : 'kg'),
      reps,
      ...(reps === 0 && { seconds }),
      kind: 'normal',
    },
    sets,
  )
}

/** Ticks an exercise and logs it today, unless it was already logged today by hand. */
export function tick(log: Log, program: Program, planned: PlannedExercise) {
  const date = today()
  const { log: known, exercise } = withPlanned(log, planned)
  const isLogged = findEntry(known, date, exercise.id) !== undefined
  const sets = isLogged ? [] : plannedSets(known, exercise.id, planned)
  const note = isLogged || sets.length > 0 ? '' : planned.target || 'Done'
  return {
    log: isLogged ? known : updateEntry(known, date, exercise.id, (e) => ({ ...e, sets, note })),
    program: { ...program, ticks: { ...program.ticks, [planned.id]: { date, sets, note } } },
  }
}

/** Takes a tick off, with what it logged. Sets and remarks changed since then stay. */
export function untick(log: Log, program: Program, planned: PlannedExercise) {
  const { [planned.id]: old, ...ticks } = program.ticks
  const exercise = findPlanned(log, planned)
  const isUnchanged = (set: LoggedSet) =>
    old.sets.some((s) => s.id === set.id && formatSets([s]) === formatSets([set]))
  const isInLog = old && exercise && findEntry(log, old.date, exercise.id)
  return {
    log: isInLog
      ? updateEntry(log, old.date, exercise.id, (e) => ({
          ...e,
          sets: e.sets.filter((set) => !isUnchanged(set)),
          note: old.note && e.note === old.note ? '' : e.note,
        }))
      : log,
    program: { ...program, ticks },
  }
}

/* Parsing of stored data, program files and backups: never trust it to match the current shape. */

type Loose = Record<string, unknown>
const isObject = (v: unknown): v is Loose => typeof v === 'object' && v !== null
const list = (v: unknown, max: number): Loose[] =>
  Array.isArray(v) ? v.filter(isObject).slice(0, max) : []
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const whole = (v: unknown, { min, max }: { min: number; max: number }) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(max, Math.max(min, v))) : min

/** Null if there is no program in it. */
export function parseProgram(raw: unknown): Program | null {
  if (!isObject(raw)) return null
  const ids = new Set<string>()
  const days = list(raw.days, 7 * 4).flatMap((day, d): ProgramDay[] => {
    if (!Number.isInteger(day.weekday) || Number(day.weekday) < 0 || Number(day.weekday) > 6) return []
    const exercises = list(day.exercises, 60).flatMap((item, i): PlannedExercise[] => {
      const name = text(item.name, MAX_NAME)
      // Made from the day and name, so ticks of one program never land on another's exercises.
      const base = `${day.weekday} ${name}`
      const id = text(item.id, MAX_ID) || (ids.has(base) ? `${base} ${d}-${i}` : base)
      if (!name || ids.has(id)) return []
      ids.add(id)
      return [
        {
          id,
          name,
          group: text(item.group, MAX_NAME) || 'Other',
          target: text(item.target, MAX_NAME),
          sets: whole(item.sets, LIMITS.sets),
          reps: whole(item.reps, LIMITS.reps),
          seconds: whole(item.seconds, LIMITS.seconds),
          isBodyweight: item.isBodyweight === true,
          guidance: text(item.guidance, MAX_GUIDANCE),
        },
      ]
    })
    if (exercises.length === 0) return []
    return [
      {
        id: `${d}`,
        title: text(day.title, MAX_NAME),
        weekday: Number(day.weekday),
        exercises,
      },
    ]
  })
  if (days.length === 0) return null
  const ticks = Object.entries(isObject(raw.ticks) ? raw.ticks : {}).flatMap(
    ([id, item]): [string, Tick][] => {
      if (!ids.has(id) || !isObject(item)) return []
      const date = text(item.date, 10)
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return []
      const sets = list(item.sets, LIMITS.sets.max).flatMap(parseSet)
      return [[id, { date, sets, note: text(item.note, MAX_NAME) }]]
    },
  )
  return {
    title: text(raw.title, MAX_NAME) || 'Weekly program',
    days: days.sort((a, b) => a.weekday - b.weekday),
    ticks: Object.fromEntries(ticks),
  }
}
