import { useEffect, useMemo, useReducer, useRef } from 'react'
import { unlockAudio } from '../../lib/audio'
import { stopSpeech } from '../../lib/speech'
import { useWakeLock } from '../../lib/useWakeLock'
import { createCoach } from './coach'
import { WorkoutEngine } from './engine'
import type { SoundSettings, Step } from './types'

/** Runs a workout: engine, coaching, wake lock. Starts by itself. */
export function useWorkout(steps: Step[], sound: SoundSettings) {
  const [, rerender] = useReducer((n: number) => n + 1, 0)
  const soundRef = useRef(sound)
  soundRef.current = sound

  const engine = useMemo(
    () => new WorkoutEngine(steps, { ...createCoach(() => soundRef.current), onChange: rerender }),
    [steps],
  )
  const running = engine.status === 'running'
  useWakeLock(running)

  // Deferred so that StrictMode's mount/unmount/mount in development starts it only once.
  useEffect(() => {
    const id = window.setTimeout(() => engine.play())
    return () => {
      window.clearTimeout(id)
      stopSpeech()
    }
  }, [engine])

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => engine.tick(), 25)
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return
      unlockAudio()
      engine.tick()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [engine, running])

  useEffect(() => {
    if (!sound.voice) stopSpeech()
  }, [sound.voice])

  return {
    engine,
    play: () => {
      unlockAudio()
      engine.play()
    },
    pause: () => {
      engine.pause()
      stopSpeech()
    },
    skip: () => {
      unlockAudio()
      stopSpeech()
      engine.skip()
    },
    done: () => {
      unlockAudio()
      engine.done()
    },
    reset: () => {
      stopSpeech()
      engine.reset()
    },
  }
}
