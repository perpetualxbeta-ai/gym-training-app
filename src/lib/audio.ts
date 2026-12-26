/** Synthesized tones. Every time is on the AudioContext clock, so cues land exactly. */
let ctx: AudioContext | null = null
let output: AudioNode | null = null

/** Must first be called from a tap: Chrome keeps audio suspended until then. */
export function unlockAudio() {
  if (!ctx) {
    if (typeof AudioContext === 'undefined') return
    ctx = new AudioContext({ latencyHint: 'interactive' })
    // The compressor lets tones be loud enough for a gym without clipping.
    const compressor = ctx.createDynamicsCompressor()
    compressor.connect(ctx.destination)
    output = compressor
  }
  if (ctx.state !== 'running') void ctx.resume().catch(() => {})
}

interface Tone {
  freq: number
  at?: number
  duration: number
  type?: OscillatorType
  gain?: number
}

function play(tones: Tone[], delayMs: number) {
  if (!ctx || !output) return
  const start = ctx.currentTime + Math.max(0, delayMs) / 1000
  for (const { freq, at = 0, duration, type = 'square', gain = 0.35 } of tones) {
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    const t0 = start + at
    osc.type = type
    osc.frequency.value = freq
    env.gain.setValueAtTime(0, t0)
    env.gain.linearRampToValueAtTime(gain, t0 + 0.005)
    env.gain.setValueAtTime(gain, t0 + duration * 0.7)
    env.gain.linearRampToValueAtTime(0, t0 + duration)
    osc.connect(env).connect(output)
    osc.start(t0)
    osc.stop(t0 + duration + 0.02)
  }
}

export const beeps = {
  countdown: (delayMs = 0) => play([{ freq: 880, duration: 0.11 }], delayMs),
  work: (delayMs = 0) =>
    play(
      [
        { freq: 1568, duration: 0.1 },
        { freq: 1568, duration: 0.16, at: 0.15 },
      ],
      delayMs,
    ),
  rest: (delayMs = 0) =>
    play([{ freq: 294, duration: 0.5, type: 'triangle', gain: 0.8 }], delayMs),
  complete: (delayMs = 0) =>
    play(
      [523, 659, 784, 1047].map((freq, i) => ({
        freq,
        at: i * 0.16,
        duration: i === 3 ? 0.7 : 0.2,
        type: 'triangle' as const,
        gain: 0.7,
      })),
      delayMs,
    ),
}
