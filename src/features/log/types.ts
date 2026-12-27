import type { Rating } from '../activity/rating'

export type Unit = 'kg' | 'kg/side' | 'lb' | 'plates'

/**
 * "Ignition" is the long first set of a myo-rep block. "Effective" (ER) is the reps done in
 * the short sets that follow it.
 */
export type SetKind = 'normal' | 'warmup' | 'ignition' | 'effective' | 'drop' | 'failure'

export interface LoggedSet {
  id: string
  /** 0 means no weight was used or noted. */
  weight: number
  unit: Unit
  /** 0 means reps weren't counted, as in a carry. */
  reps: number
  kind: SetKind
}

export interface Exercise {
  id: string
  name: string
  group: string
}

/** One exercise on one day. */
export interface Entry extends Rating {
  exerciseId: string
  sets: LoggedSet[]
  note: string
}

export interface Day {
  /** Local date as YYYY-MM-DD. There is one Day per date. */
  date: string
  title: string
  entries: Entry[]
}

export interface Log {
  exercises: Exercise[]
  /** Newest first. */
  days: Day[]
}
