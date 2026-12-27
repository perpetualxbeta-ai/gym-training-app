import type { Step } from './types'

export type Status = 'idle' | 'running' | 'paused' | 'complete'

export interface EngineEvents {
  /** Status, interval or displayed second changed. */
  onChange: () => void
  /** An interval began. */
  onStep: (step: Step) => void
  onHalfway: () => void
  /** `delayMs` is how far ahead of the exact moment this fires, for scheduling audio. */
  onCountdown: (secondsLeft: number, delayMs: number) => void
  /** The next interval (null = workout complete) begins in `delayMs`. */
  onTransition: (next: Step | null, delayMs: number) => void
  onComplete: () => void
}

/** Audio cues are handed over this early and then timed by the audio clock. */
const LOOKAHEAD_MS = 100
const HALFWAY_MIN_MS = 30_000
/** A second tap on Done this soon is a double tap, not another finished exercise. */
const DOUBLE_TAP_MS = 700

/**
 * Workout state machine. It compares wall-clock deadlines rather than counting ticks, so it
 * cannot drift, and if the browser freezes the page it resumes at the right place.
 */
export class WorkoutEngine {
  status: Status = 'idle'
  index = 0
  /** Time spent in the workout, not counting pauses or skipped time. */
  elapsedMs = 0

  /** For a step without a set length (`untilDone`), its duration is 0, so this is its start. */
  private endsAt = 0
  private pausedMs: number
  private nextCount = 3
  private halfwayDone = false
  private transitionDone = false
  private lastSeconds = -1

  constructor(
    readonly steps: Step[],
    private readonly events: EngineEvents,
    private readonly now: () => number = Date.now,
  ) {
    this.pausedMs = steps[0].durationMs
  }

  get step() {
    return this.steps[this.index]
  }

  /** Below zero once a step runs past its duration, as every `untilDone` step does. */
  private get untilEndMs() {
    return this.status === 'running' ? this.endsAt - this.now() : this.pausedMs
  }

  get remainingMs() {
    if (this.status === 'complete') return 0
    return Math.max(0, this.untilEndMs)
  }

  get secondsLeft() {
    return Math.ceil(this.remainingMs / 1000)
  }

  /** Time spent in the current step, not counting pauses. */
  get stepSpentMs() {
    if (this.status === 'complete') return 0
    const spent = this.step.durationMs - this.untilEndMs
    return this.step.untilDone ? spent : Math.min(spent, this.step.durationMs)
  }

  /** The seconds on screen: counting up for `untilDone` steps, down for the rest. */
  private get shownSeconds() {
    return this.step.untilDone ? Math.floor(this.stepSpentMs / 1000) : this.secondsLeft
  }

  play() {
    if (this.status === 'running' || this.status === 'complete') return
    const fresh = this.status === 'idle'
    this.status = 'running'
    this.endsAt = this.now() + this.pausedMs
    if (fresh) {
      this.events.onTransition(this.step, 0)
      this.enter(this.index, this.endsAt)
    }
    this.events.onChange()
  }

  pause() {
    if (this.status !== 'running') return
    this.tick() // Settle any deadline that has already passed.
    if (this.status !== 'running') return
    this.pausedMs = this.untilEndMs
    this.status = 'paused'
    this.events.onChange()
  }

  skip() {
    if (this.status === 'complete') return
    this.elapsedMs += this.stepSpentMs
    const next = this.steps[this.index + 1]

    if (this.status === 'running' || !next) {
      if (!this.transitionDone) this.events.onTransition(next ?? null, 0)
      if (next) this.enter(this.index + 1, this.now() + next.durationMs)
      else this.finish()
    } else {
      // Paused or not started: line up the next interval and stay put. Its cues play on Play.
      this.index += 1
      this.pausedMs = next.durationMs
      this.status = 'idle'
      this.resetCues()
    }
    this.events.onChange()
  }

  /** The person finished an `untilDone` step. Moves on, even from a pause. */
  done() {
    if (this.status === 'complete' || !this.step.untilDone) return
    if (this.status === 'running') {
      if (this.stepSpentMs < DOUBLE_TAP_MS) return
    } else {
      this.endsAt = this.now() + this.pausedMs
      this.status = 'running'
    }
    this.skip()
  }

  reset() {
    this.status = 'idle'
    this.index = 0
    this.elapsedMs = 0
    this.pausedMs = this.steps[0].durationMs
    this.resetCues()
    this.events.onChange()
  }

  /** Call often (about every 25 ms) while running. */
  tick() {
    if (this.status !== 'running') return

    // Deadlines passed since the last tick. Several, if the page was frozen for a while.
    let index = this.index
    let endsAt = this.endsAt
    while (index < this.steps.length && !this.steps[index].untilDone && this.now() >= endsAt) {
      this.elapsedMs += this.steps[index].durationMs
      index += 1
      if (index < this.steps.length) endsAt += this.steps[index].durationMs
    }
    if (index !== this.index) {
      const next = this.steps[index]
      if (!this.transitionDone) this.events.onTransition(next ?? null, 0)
      if (next) this.enter(index, endsAt)
      else this.finish()
      this.events.onChange()
      return
    }

    this.fireCues()
    if (this.shownSeconds !== this.lastSeconds) {
      this.lastSeconds = this.shownSeconds
      this.events.onChange()
    }
  }

  private fireCues() {
    if (this.step.untilDone) return
    const left = this.remainingMs

    while (this.nextCount > 0 && left <= this.nextCount * 1000 + LOOKAHEAD_MS) {
      const count = this.nextCount
      this.nextCount -= 1
      // Skip counts that are already stale after a freeze.
      if (left > count * 1000 - 500) this.events.onCountdown(count, left - count * 1000)
    }

    if (!this.halfwayDone && left <= this.step.durationMs / 2) {
      this.halfwayDone = true
      const eligible = this.step.phase === 'work' && this.step.durationMs >= HALFWAY_MIN_MS
      if (eligible && left > this.step.durationMs / 2 - 1000) this.events.onHalfway()
    }

    if (!this.transitionDone && left <= LOOKAHEAD_MS) {
      this.transitionDone = true
      this.events.onTransition(this.steps[this.index + 1] ?? null, left)
    }
  }

  private enter(index: number, endsAt: number) {
    this.index = index
    this.endsAt = endsAt
    this.resetCues()
    this.lastSeconds = this.shownSeconds
    this.events.onStep(this.step)
  }

  private finish() {
    this.status = 'complete'
    this.events.onComplete()
  }

  private resetCues() {
    this.nextCount = 3
    this.halfwayDone = false
    this.transitionDone = false
  }
}
