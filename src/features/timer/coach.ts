import { beeps } from '../../lib/audio'
import { speak, stopSpeech } from '../../lib/speech'
import type { EngineEvents } from './engine'
import type { SoundSettings, Step } from './types'

/** Below this, a full sentence would not fit before the 3-2-1 beeps. */
const SHORT_STEP_MS = 6000

function lineFor({ phase, exercise, durationMs, untilDone, target }: Step): string | null {
  if (untilDone) return `${exercise}. ${target ?? 'Tap done when you finish'}.`
  if (phase === 'work') return `Go! ${exercise}.`
  if (durationMs <= 3000) return null
  if (durationMs < SHORT_STEP_MS) {
    return phase === 'prepare' ? `Get ready. ${exercise}.` : `Rest. Next: ${exercise}.`
  }
  return phase === 'prepare'
    ? `Get ready. First up: ${exercise}.`
    : `Rest. Up next: ${exercise}.`
}

/** Turns workout events into sound. Settings are read at each cue, so toggles act at once. */
export function createCoach(settings: () => SoundSettings): Omit<EngineEvents, 'onChange'> {
  let stepMs = 0
  /** Descriptions already read out, so later sets and rounds don't repeat them. */
  const described = new Set<string>()

  // With beeps on, speech waits for the start tone to finish.
  const say = (text: string, toneMs: number) => {
    if (settings().voice) speak(text, settings().beeps ? toneMs : 0)
  }

  return {
    onStep(step) {
      stepMs = step.durationMs
      let line = lineFor(step)
      // Only where nothing is counting down, as reading one takes longer than most rests.
      if (line && step.untilDone && step.description && !described.has(step.description)) {
        described.add(step.description)
        line += ` ${step.description}`
      }
      if (line) say(line, step.phase === 'work' ? 320 : step.phase === 'rest' ? 420 : 0)
      else stopSpeech()
    },
    onHalfway: () => say('Halfway there.', 0),
    onCountdown(count, delayMs) {
      // The last three seconds belong to the beeps.
      if (count === 3 && stepMs > 3000) stopSpeech()
      if (settings().beeps) beeps.countdown(delayMs)
    },
    onTransition(next, delayMs) {
      if (!settings().beeps) return
      if (!next) beeps.complete(delayMs)
      else if (next.phase === 'work') beeps.work(delayMs)
      else if (next.phase === 'rest') beeps.rest(delayMs)
    },
    onComplete: () => say('Workout complete. Great job.', 1300),
  }
}
