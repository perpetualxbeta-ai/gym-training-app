import type { Rating } from '../activity/rating'

/** With 'bodyweight', the set's weight is what was added to it in kg, as in a weighted vest. */
export type Unit = 'bodyweight' | 'kg' | 'kg/side' | 'lb' | 'plates'

/**
 * "Ignition" is the long first set of a myo-rep block. "Effective" (ER) is the reps done in
 * the short sets that follow it. "Total" is reps or time added up over a whole workout, as in
 * "100 pull-ups", when the separate sets weren't counted.
 */
export type SetKind = 'normal' | 'warmup' | 'ignition' | 'effective' | 'drop' | 'failure' | 'total'

export interface LoggedSet {
  id: string
  /** 0 means no weight was used or noted. */
  weight: number
  unit: Unit
  /** 0 means reps weren't counted, as in a carry. */
  reps: number
  /** Only for a hold, such as a plank, which has 0 reps. */
  seconds?: number
  kind: SetKind
}

export interface Exercise {
  id: string
  name: string
  group: string
  /** The person's own notes on doing it safely. Unlike an entry's note, it stays from day to day. */
  guidance?: string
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
