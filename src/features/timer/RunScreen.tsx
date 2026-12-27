import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Icon, type IconName } from '../../components/Icon'
import { useThemeColor } from '../../lib/useThemeColor'
import { MIN_SESSION_MS, type Activity } from '../activity/activity'
import type { Rating } from '../activity/rating'
import type { Log } from '../log/types'
import { CompleteView } from './components/CompleteView'
import { SoundToggles } from './components/SoundToggles'
import { WorkoutStrip } from './components/WorkoutStrip'
import type { WorkoutEngine } from './engine'
import type { ScreenNav } from './nav'
import { buildSteps, describeTimer, formatClock, formatCountdown, hasUntilDone, stripMs, totalMs } from './plan'
import type { SoundSettings, Step, TimerConfig } from './types'
import { useWorkout } from './useWorkout'

interface RunScreenProps {
  config: TimerConfig
  sound: SoundSettings
  activity: Activity
  log: Log
  saveFailed: boolean
  onSoundChange: (sound: SoundSettings) => void
  /** Saves this workout as done today and returns its id, for rating it. */
  onRecord: (elapsedMs: number, finished: boolean) => string
  /** Takes a recorded workout out again, such as a test run. */
  onDiscard: (id: string) => void
  onRate: (id: string, rating: Rating) => void
  nav: ScreenNav
}

const descriptionText = 'mt-3 text-lg leading-snug text-pretty short:mt-1.5 short:text-base'

const PHASE_COLOR = { prepare: '#D97706', work: '#059669', rest: '#2563EB' }

export function RunScreen(props: RunScreenProps) {
  const { config, sound, activity, log, saveFailed, onSoundChange, onRecord, onDiscard, onRate, nav } = props
  const steps = useMemo(() => buildSteps(config), [config])
  const { engine, play, pause, skip, done, reset } = useWorkout(steps, sound)
  const { step, status } = engine
  const complete = status === 'complete'

  useThemeColor(complete ? '#35295C' : PHASE_COLOR[step.phase])

  const spentMs = engine.elapsedMs + engine.stepSpentMs
  const counts = spentMs >= MIN_SESSION_MS

  // Recorded once each time the workout completes, before any rating, so closing the app loses nothing.
  // The person can still take it out, or add one that was too short to be recorded by itself.
  const [sessionId, setSessionId] = useState<string | null>(null)
  const recorded = useRef(false)
  useLayoutEffect(() => {
    if (!complete) {
      recorded.current = false
      return
    }
    if (recorded.current) return
    recorded.current = true
    setSessionId(counts ? onRecord(spentMs, true) : null)
  }, [complete, counts, spentMs, onRecord])

  // Leaving or resetting mid-workout pauses and asks first: sweaty thumbs hit things.
  const [asking, setAsking] = useState<'leave' | 'reset' | null>(null)
  const resumeAfter = useRef(false)
  const inProgress = !complete && !(status === 'idle' && engine.index === 0)

  const ask = (what: 'leave' | 'reset') => {
    resumeAfter.current = engine.status === 'running'
    pause()
    setAsking(what)
  }
  const latestAsk = useRef(ask)
  latestAsk.current = ask

  const { guard } = nav
  useEffect(() => {
    guard.current = () => {
      if (inProgress) latestAsk.current('leave')
      return inProgress
    }
    return () => {
      guard.current = null
    }
  }, [guard, inProgress])

  if (complete) {
    return (
      <CompleteView
        title={config.title}
        elapsedMs={engine.elapsedMs}
        summary={describeTimer(config)}
        tooShort={!counts}
        sessionId={sessionId}
        activity={activity}
        log={log}
        saveFailed={saveFailed}
        onRate={onRate}
        onRecordChange={(record) => {
          if (record) setSessionId(onRecord(spentMs, true))
          else if (sessionId) {
            onDiscard(sessionId)
            setSessionId(null)
          }
        }}
        onDone={nav.leave}
        onAgain={() => {
          reset()
          play()
        }}
      />
    )
  }

  const running = status === 'running'
  const countdown = formatCountdown(engine.secondsLeft)
  const progress =
    config.mode === 'circuit'
      ? `Exercise ${step.exerciseNumber}/${config.exercises.length} • Round ${step.round}/${config.rounds}`
      : `Round ${step.round} of ${config.rounds}`
  const headline =
    step.phase === 'work' ? step.exercise : step.phase === 'rest' ? 'Rest' : 'Get ready'
  // Back-to-back exercises have no rest screen to announce the next one.
  const next = engine.steps[engine.index + 1]
  const upNext =
    step.phase !== 'work' ? step.exercise : next?.phase === 'work' ? next.exercise : null
  const showUpNext = upNext !== null && (config.mode === 'circuit' || step.phase !== 'work')
  // Leaves room to read the description before the exercise starts.
  const showsDescription = step.phase !== 'work' && step.description !== undefined
  const digitSize = showsDescription
    ? 'text-[min(42vw,26dvh)] short:text-[34dvh]'
    : countdown.length <= 2
      ? 'text-[min(86vw,46dvh)] short:text-[34dvh]'
      : countdown.length <= 4
        ? 'text-[min(56vw,46dvh)] short:text-[34dvh]'
        : 'text-[min(42vw,46dvh)] short:text-[34dvh]'

  return (
    <div className={`phase phase-${step.phase} fixed inset-0 z-50 overflow-hidden`}>
      <TimeUsedShade engine={engine} />
      <div className="safe-top safe-bottom relative mx-auto flex h-full max-w-3xl flex-col gap-3 px-4">
        <header className="flex items-center gap-2">
          <button
            type="button"
            aria-label="End workout"
            onClick={nav.back}
            className="grid size-14 shrink-0 place-items-center rounded-2xl bg-(--phase-control)"
          >
            <Icon name="close" className="size-7" />
          </button>
          <p className="min-w-0 flex-1 line-clamp-2 text-center text-lg leading-tight font-bold">{config.title}</p>
          <SoundToggles compact sound={sound} onChange={onSoundChange} />
        </header>

        <WorkoutProgress engine={engine} />
        <div className="flex items-baseline justify-between gap-3 text-xl font-bold tabular-nums">
          <p>{progress}</p>
          {/* With no set length there is nothing to count down to. */}
          <p>
            {hasUntilDone(steps)
              ? formatClock(Math.floor((engine.elapsedMs + engine.stepSpentMs) / 1000))
              : `${formatClock(workoutSecondsLeft(engine))} left`}
          </p>
        </div>

        <main className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[3dvh] text-center short:flex-row short:gap-10">
          <div
            aria-live="polite"
            className="min-h-0 max-w-full overflow-y-auto short:max-h-full short:max-w-1/2"
          >
            <h1
              className={`type-wide leading-[1.05] ${step.untilDone ? 'line-clamp-3' : 'line-clamp-2'} wrap-break-word ${
                headline.length > 24
                  ? 'text-[min(7vw,2.75rem,7dvh)]'
                  : headline.length > 14
                    ? 'text-[min(9vw,3.5rem,8dvh)]'
                    : 'text-[min(12vw,4.5rem,10dvh)]'
              }`}
            >
              {headline}
            </h1>
            {step.target && (
              <p className="mt-3 line-clamp-3 text-[min(6vw,1.75rem,3.4dvh)] leading-tight font-semibold short:mt-1.5 short:text-[5dvh]">{step.target}</p>
            )}
            {step.untilDone && step.description && (
              <p className={descriptionText}>{step.description}</p>
            )}
            {showUpNext && (
              <p
                className={`mt-2 leading-tight font-bold ${
                  step.untilDone
                    ? 'line-clamp-1 text-[min(5vw,1.5rem,3dvh)] short:hidden'
                    : 'line-clamp-2 text-[min(6.5vw,2rem,6dvh)]'
                }`}
              >
                Up Next: {upNext}
              </p>
            )}
            {showsDescription && (
              <p className={`${descriptionText} line-clamp-6 short:line-clamp-3`}>{step.description}</p>
            )}
          </div>
          {step.untilDone ? (
            <button
              type="button"
              onClick={done}
              className="flex min-h-28 w-full flex-1 shrink-0 flex-col items-center justify-center gap-[1.5dvh] rounded-[2.5rem] bg-(--phase-ink) text-(--phase) max-h-80 short:h-full short:min-h-0"
            >
              <span className="flex items-center gap-3">
                <Icon name="check" className="size-[min(3.5rem,8dvh)] short:size-10" />
                <span className="type-wide text-[min(3.75rem,8dvh)] leading-none short:text-4xl">Done</span>
              </span>
              <span aria-hidden="true" className="text-[min(1.875rem,4.5dvh)] leading-none font-bold tabular-nums short:text-2xl">
                {formatClock(Math.floor(engine.stepSpentMs / 1000))}
              </span>
            </button>
          ) : (
            <p role="timer" className={`type-digits ${digitSize}`}>
              {countdown}
            </p>
          )}
          <p className="h-7 text-xl leading-7 font-bold short:hidden">{status === 'paused' ? 'Paused' : ''}</p>
        </main>

        <div className="grid grid-cols-[1fr_1.6fr_1fr] gap-3">
          <ControlButton
            icon="reset"
            label="Reset"
            onClick={() => (inProgress ? ask('reset') : reset())}
          />
          <button
            type="button"
            onClick={running ? pause : play}
            // Done is the main button when there is one, so this one steps back.
            className={`flex h-24 flex-col items-center justify-center gap-1 rounded-3xl text-xl font-bold short:h-18 short:flex-row short:gap-3 ${
              step.untilDone ? 'bg-(--phase-control)' : 'bg-(--phase-ink) text-(--phase)'
            }`}
          >
            <Icon name={running ? 'pause' : 'play'} className="size-10" />
            {running ? 'Pause' : 'Play'}
          </button>
          <ControlButton icon="skip" label="Skip" onClick={skip} />
        </div>
      </div>

      {asking && (
        <ConfirmDialog
          title={asking === 'leave' ? 'End this workout?' : 'Start over?'}
          body={
            asking === 'leave'
              ? counts
                ? 'You’ll lose your place. Recording it adds what you’ve done so far to your activity.'
                : 'You’ll go back to your timers and lose your place.'
              : 'The timer goes back to the beginning.'
          }
          confirmLabel={asking === 'reset' ? 'Reset' : counts ? 'End, don’t record' : 'End workout'}
          alternative={
            asking === 'leave' && counts
              ? {
                  label: 'End and record',
                  onClick: () => {
                    onRecord(spentMs, false)
                    nav.leave()
                  },
                }
              : undefined
          }
          cancelLabel="Keep going"
          onCancel={() => {
            setAsking(null)
            nav.stay()
            if (resumeAfter.current) play()
          }}
          onConfirm={() => {
            setAsking(null)
            if (asking === 'reset') reset()
            else nav.leave()
          }}
        />
      )}
    </div>
  )
}

function workoutSecondsLeft(engine: WorkoutEngine) {
  const later = totalMs(engine.steps.slice(engine.index + 1))
  return engine.secondsLeft + Math.round(later / 1000)
}

interface ControlButtonProps {
  icon: IconName
  label: string
  onClick: () => void
}

function ControlButton({ icon, label, onClick }: ControlButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-24 flex-col items-center justify-center gap-1 rounded-3xl bg-(--phase-control) text-xl font-bold short:h-18 short:flex-row short:gap-3"
    >
      <Icon name={icon} className="size-8" />
      {label}
    </button>
  )
}

/** Runs `draw` every frame, outside React, for motion smoother than once a second. */
function useFrame(draw: () => void) {
  const latest = useRef(draw)
  latest.current = draw
  useEffect(() => {
    let id = 0
    const loop = () => {
      latest.current()
      id = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(id)
  }, [])
}

const fractionUsed = ({ step, remainingMs }: WorkoutEngine) =>
  step.untilDone ? 0 : 1 - remainingMs / step.durationMs

/** The phase color drains from the top as the interval runs out, readable across a room. */
function TimeUsedShade({ engine }: { engine: WorkoutEngine }) {
  const ref = useRef<HTMLDivElement>(null)
  useFrame(() => {
    if (ref.current) ref.current.style.transform = `scaleY(${fractionUsed(engine)})`
  })
  return (
    <div ref={ref} aria-hidden="true" className="absolute inset-0 origin-top bg-(--phase-shade)" />
  )
}

const stripTotal = (steps: Step[]) => steps.reduce((sum, step) => sum + stripMs(step), 0)

function WorkoutProgress({ engine }: { engine: WorkoutEngine }) {
  const ref = useRef<HTMLDivElement>(null)
  const total = useMemo(() => stripTotal(engine.steps), [engine])
  useFrame(() => {
    if (!ref.current) return
    const before = stripTotal(engine.steps.slice(0, engine.index))
    const position = (before + fractionUsed(engine) * stripMs(engine.step)) / total
    ref.current.style.left = `${position * 100}%`
  })
  return (
    <div className="rounded-xl bg-canvas p-1.5">
      <div className="relative">
        <WorkoutStrip steps={engine.steps} className="h-4" />
        <div ref={ref} aria-hidden="true" className="absolute -inset-y-1.5 right-0 bg-canvas/50">
          <div className="absolute inset-y-0 -left-0.5 w-1 bg-white" />
        </div>
      </div>
    </div>
  )
}
