import { newId } from '../../lib/id'
import type { Exercise, SoundSettings, TimerConfig } from './types'

export const LIMITS = {
  prepareSec: { min: 0, max: 300 },
  workSec: { min: 1, max: 3600 },
  restSec: { min: 0, max: 3600 },
  rounds: { min: 1, max: 99 },
} as const

export const DEFAULT_EXERCISE = 'Work'

export const newExercise = (name = ''): Exercise => ({ id: newId(), name })

export const newTimer = (): TimerConfig => ({
  id: newId(),
  title: '',
  mode: 'single',
  exerciseName: '',
  exercises: [newExercise(), newExercise()],
  prepareSec: 10,
  workSec: 40,
  restSec: 20,
  rounds: 8,
})

/** Corrective work goes at the person's own pace, so there is nothing to count down. */
export const newCorrective = (): TimerConfig => ({
  ...newTimer(),
  mode: 'circuit',
  exercises: [
    { ...newExercise(), untilDone: true },
    { ...newExercise(), untilDone: true },
  ],
  prepareSec: 0,
  restSec: 0,
  rounds: 1,
})

/** An exercise's own ending wins, then its own work time, then what the timer says. */
export const isUntilDone = (exercise: Exercise, workUntilDone = false) =>
  exercise.untilDone ?? (exercise.workSec === undefined && workUntilDone)

/** Every exercise is set to wait for Done by itself, so a shared work time has no use. */
export const isAllUntilDone = (config: TimerConfig) =>
  config.mode === 'circuit' && config.exercises.every((e) => e.untilDone)

const preset = (config: Partial<TimerConfig>): TimerConfig => ({
  ...newTimer(),
  exercises: [],
  ...config,
})

export const PRESETS: TimerConfig[] = [
  preset({ id: 'preset-tabata', title: 'Tabata', workSec: 20, restSec: 10, rounds: 8 }),
  preset({ id: 'preset-hiit', title: 'HIIT', workSec: 40, restSec: 20, rounds: 10 }),
]

function defaultTitle(config: TimerConfig) {
  if (config.mode === 'single') return 'Interval timer'
  return isAllUntilDone(config) ? 'Corrective routine' : 'Circuit'
}

/** Fills in anything left blank, so a saved timer always has names to show and say. */
export function finalizeTimer(config: TimerConfig): TimerConfig {
  return {
    ...config,
    title: config.title.trim() || defaultTitle(config),
    exerciseName: config.exerciseName.trim(),
    exercises: config.exercises.map((exercise, i) => ({
      ...exercise,
      name: exercise.name.trim() || `Exercise ${i + 1}`,
      ...(exercise.target !== undefined && { target: exercise.target.trim() || undefined }),
      ...(exercise.description !== undefined && {
        description: exercise.description.trim() || undefined,
      }),
    })),
  }
}

/* Parsing of stored data: never trust what is on disk to match the current shape. */

type Loose = Record<string, unknown>
const isObject = (v: unknown): v is Loose => typeof v === 'object' && v !== null
/** Timers can also arrive by link, so sizes are capped as well as types checked. */
const MAX_NAME = 40
export const MAX_TARGET = 80
export const MAX_DESCRIPTION = 300
const MAX_EXERCISES = 50
const text = (v: unknown, fallback = '', max = MAX_NAME) =>
  typeof v === 'string' ? v.slice(0, max) : fallback
const number = (v: unknown, { min, max }: { min: number; max: number }, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v)
    ? Math.min(max, Math.max(min, Math.round(v)))
    : fallback

function parseExercise(raw: unknown): Exercise[] {
  if (!isObject(raw)) return []
  const exercise: Exercise = { id: text(raw.id) || newId(), name: text(raw.name) }
  if (typeof raw.workSec === 'number') exercise.workSec = number(raw.workSec, LIMITS.workSec, 40)
  if (typeof raw.restSec === 'number') exercise.restSec = number(raw.restSec, LIMITS.restSec, 20)
  if (raw.untilDone === true) {
    exercise.untilDone = true
    const target = text(raw.target, '', MAX_TARGET)
    if (target) exercise.target = target
  } else if (raw.untilDone === false) {
    exercise.untilDone = false
  }
  const description = text(raw.description, '', MAX_DESCRIPTION)
  if (description) exercise.description = description
  return [exercise]
}

export function parseTimers(raw: unknown): TimerConfig[] {
  if (!Array.isArray(raw)) return []
  return raw.filter(isObject).map((item) => {
    const base = newTimer()
    const exercises = Array.isArray(item.exercises)
      ? item.exercises.slice(0, MAX_EXERCISES).flatMap(parseExercise)
      : []
    return finalizeTimer({
      id: text(item.id) || base.id,
      title: text(item.title),
      mode: item.mode === 'circuit' ? 'circuit' : 'single',
      exerciseName: text(item.exerciseName),
      exercises: exercises.length > 0 ? exercises : base.exercises,
      prepareSec: number(item.prepareSec, LIMITS.prepareSec, base.prepareSec),
      workSec: number(item.workSec, LIMITS.workSec, base.workSec),
      ...(item.workUntilDone === true && { workUntilDone: true }),
      restSec: number(item.restSec, LIMITS.restSec, base.restSec),
      rounds: number(item.rounds, LIMITS.rounds, base.rounds),
    })
  })
}

export function parseSound(raw: unknown): SoundSettings {
  const stored = isObject(raw) ? raw : {}
  return { voice: stored.voice !== false, beeps: stored.beeps !== false }
}
