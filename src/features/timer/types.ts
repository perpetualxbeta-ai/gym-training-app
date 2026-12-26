export interface Exercise {
  id: string
  name: string
  /** Overrides the shared work time when set. */
  workSec?: number
  /** Overrides the shared rest that follows this exercise when set. 0 means no rest. */
  restSec?: number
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
  restSec: number
  rounds: number
}

export type Phase = 'prepare' | 'work' | 'rest'

/** One interval of a workout, with all that the screen and the coach need to know. */
export interface Step {
  phase: Phase
  durationMs: number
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
