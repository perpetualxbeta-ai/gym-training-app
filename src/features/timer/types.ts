export interface Exercise {
  id: string
  name: string
  /** Overrides the shared work time when set. */
  workSec?: number
  /** Overrides the shared rest that follows this exercise when set. 0 means no rest. */
  restSec?: number
  /**
   * True has no countdown: it lasts until the person taps Done, and work times are ignored.
   * False is timed even when the timer's `workUntilDone` is set. See `isUntilDone`.
   */
  untilDone?: boolean
  /** What to do before tapping Done, such as "10 slow reps". Only used with `untilDone`. */
  target?: string
  /** How to do it, in a sentence or two. */
  description?: string
}

export interface TimerConfig {
  id: string
  title: string
  mode: 'single' | 'circuit'
  /** Used in single mode. */
  exerciseName: string
  /** Used in circuit mode, in order. */
  exercises: Exercise[]
  prepareSec: number
  workSec: number
  /** Work has no countdown, in every exercise that doesn't set its own ending or work time. */
  workUntilDone?: boolean
  restSec: number
  rounds: number
}

export type Phase = 'prepare' | 'work' | 'rest'

/** One interval of a workout, with all that the screen and the coach need to know. */
export interface Step {
  phase: Phase
  /** 0 when `untilDone` is set, because the length isn't known. */
  durationMs: number
  /** Work that ends with a tap on Done instead of a countdown. */
  untilDone?: boolean
  target?: string
  /** How to do `exercise`. */
  description?: string
  /** The exercise being done, or during prepare and rest, the one coming up. */
  exercise: string
  round: number
  /** 1-based position in the circuit. During rest, the exercise just finished. */
  exerciseNumber: number
}

export interface SoundSettings {
  voice: boolean
  beeps: boolean
}
