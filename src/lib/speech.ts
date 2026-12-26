let pending: number | undefined
// Chrome can garbage-collect an utterance that is still playing unless it is referenced.
let current: SpeechSynthesisUtterance | null = null

const synth = () => ('speechSynthesis' in window ? window.speechSynthesis : null)
const language = () => (navigator.language.startsWith('en') ? navigator.language : 'en-US')

/** Must be called from a tap: Chrome blocks speech until the page has been touched. */
export function unlockSpeech() {
  const engine = synth()
  if (!engine) return
  const silent = new SpeechSynthesisUtterance(' ')
  silent.volume = 0
  engine.cancel()
  engine.speak(silent)
}

export function stopSpeech() {
  window.clearTimeout(pending)
  synth()?.cancel()
}

/** Replaces anything queued or being said. `delayMs` leaves room for a start tone. */
export function speak(text: string, delayMs = 0) {
  const engine = synth()
  if (!engine) return
  stopSpeech()
  // Android can drop an utterance spoken in the same tick as cancel(), hence the minimum.
  pending = window.setTimeout(
    () => {
      current = new SpeechSynthesisUtterance(text)
      current.lang = language()
      current.rate = 1.05
      engine.speak(current)
    },
    Math.max(50, delayMs),
  )
}
