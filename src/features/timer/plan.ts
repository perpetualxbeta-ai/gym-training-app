import { DEFAULT_EXERCISE } from './config'
import type { Step, TimerConfig } from './types'

const circuitTimes = (config: TimerConfig) =>
  config.exercises.map((e, i) => ({
    name: e.name.trim() || `Exercise ${i + 1}`,
    workSec: e.workSec ?? config.workSec,
    restSec: e.restSec ?? config.restSec,
  }))

/** Expands a timer into its full list of intervals. There is no rest after the last one. */
export function buildSteps(config: TimerConfig): Step[] {
  const exercises =
    config.mode === 'circuit'
      ? circuitTimes(config)
      : [
          {
            name: config.exerciseName.trim() || DEFAULT_EXERCISE,
            workSec: config.workSec,
            restSec: config.restSec,
          },
        ]

  const steps: Step[] = []
  if (config.prepareSec > 0) {
    steps.push({
      phase: 'prepare',
      durationMs: config.prepareSec * 1000,
      exercise: exercises[0].name,
      round: 1,
      exerciseNumber: 1,
    })
  }
  for (let round = 1; round <= config.rounds; round++) {
    exercises.forEach((exercise, i) => {
      steps.push({
        phase: 'work',
        durationMs: exercise.workSec * 1000,
        exercise: exercise.name,
        round,
        exerciseNumber: i + 1,
      })
      const isLast = round === config.rounds && i === exercises.length - 1
      if (exercise.restSec > 0 && !isLast) {
        steps.push({
          phase: 'rest',
          durationMs: exercise.restSec * 1000,
          exercise: exercises[(i + 1) % exercises.length].name,
          round,
          exerciseNumber: i + 1,
        })
      }
    })
  }
  return steps
}

export const totalMs = (steps: Step[]) => steps.reduce((sum, s) => sum + s.durationMs, 0)

/** 45 -> "45", 90 -> "1:30" */
export function formatCountdown(seconds: number) {
  return seconds < 60 ? String(seconds) : formatClock(seconds)
}

/** 45 -> "0:45", 3700 -> "1:01:40" */
export function formatClock(seconds: number) {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = String(seconds % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export function describeTimer(config: TimerConfig) {
  const parts: string[] = []
  const times = config.mode === 'circuit' ? circuitTimes(config) : [config]
  const { workSec, restSec } = times[0]
  // Times are only worth stating when they hold for every exercise.
  if (times.every((t) => t.workSec === workSec)) parts.push(`${formatShort(workSec)} work`)
  if (restSec > 0 && times.every((t) => t.restSec === restSec)) {
    parts.push(`${formatShort(restSec)} rest`)
  }
  if (config.mode === 'circuit') parts.push(plural(config.exercises.length, 'exercise'))
  parts.push(plural(config.rounds, 'round'))
  return parts.join(', ')
}

const formatShort = (sec: number) => (sec < 60 ? `${sec}s` : formatClock(sec))
