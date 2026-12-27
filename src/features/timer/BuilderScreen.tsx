import { useEffect, useMemo, useState } from 'react'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Icon } from '../../components/Icon'
import { Stepper } from '../../components/Stepper'
import { EndingChoice } from './components/EndingChoice'
import { ExerciseList } from './components/ExerciseList'
import { WorkoutStrip } from './components/WorkoutStrip'
import { DEFAULT_EXERCISE, finalizeTimer, isAllUntilDone, LIMITS } from './config'
import type { ScreenNav } from './nav'
import { buildSteps, formatClock, hasUntilDone, totalMs } from './plan'
import type { TimerConfig } from './types'

interface BuilderScreenProps {
  initial: TimerConfig
  isNew: boolean
  /** Shown at the top. Marks a converted video, which is worth a warning before discarding. */
  note?: string
  nav: ScreenNav
  onSave: (config: TimerConfig) => void
  onSaveAndStart: (config: TimerConfig) => void
}

const MODES = [
  { id: 'single', label: 'One exercise' },
  { id: 'circuit', label: 'Circuit' },
] as const

const textInput =
  'h-16 w-full rounded-2xl bg-surface px-5 text-xl font-semibold placeholder:font-normal placeholder:text-muted'

export function BuilderScreen(props: BuilderScreenProps) {
  const { initial, isNew, note, nav, onSave, onSaveAndStart } = props
  const [draft, setDraft] = useState(initial)
  const [askDiscard, setAskDiscard] = useState(false)
  const update = (changes: Partial<TimerConfig>) => setDraft((d) => ({ ...d, ...changes }))

  const steps = useMemo(() => buildSteps(draft), [draft])
  const dirty = note !== undefined || JSON.stringify(draft) !== JSON.stringify(initial)

  const { guard } = nav
  useEffect(() => {
    guard.current = () => {
      if (dirty) setAskDiscard(true)
      return dirty
    }
    return () => {
      guard.current = null
    }
  }, [guard, dirty])

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-canvas">
      <header className="safe-top mx-auto flex w-full max-w-xl items-center gap-3 px-4 pb-3">
        <button
          type="button"
          aria-label="Close"
          onClick={nav.back}
          className="grid size-14 place-items-center rounded-2xl bg-surface"
        >
          <Icon name="close" className="size-7" />
        </button>
        <h1 className="type-wide text-2xl">{isNew ? 'New timer' : 'Edit timer'}</h1>
      </header>

      <main className="flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto grid max-w-xl grid-cols-1 gap-6 px-4 pt-2 pb-8">
          {note && <p className="rounded-2xl bg-surface p-4 text-lg">{note}</p>}
          <label className="grid grid-cols-1 gap-2 text-lg font-semibold">
            Workout title
            <input
              type="text"
              value={draft.title}
              onChange={(e) => update({ title: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              placeholder="Morning HIIT"
              autoCapitalize="words"
              autoComplete="off"
              enterKeyHint="done"
              maxLength={40}
              className={textInput}
            />
          </label>

          <div role="radiogroup" aria-label="Type" className="grid grid-cols-2 gap-1.5 rounded-2xl bg-surface p-1.5">
            {MODES.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={draft.mode === id}
                onClick={() => update({ mode: id })}
                className="h-14 rounded-xl text-lg font-bold text-muted aria-checked:bg-ink aria-checked:text-canvas"
              >
                {label}
              </button>
            ))}
          </div>

          {draft.mode === 'single' ? (
            <label className="grid grid-cols-1 gap-2 text-lg font-semibold">
              Exercise name (optional)
              <input
                type="text"
                value={draft.exerciseName}
                onChange={(e) => update({ exerciseName: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                placeholder={DEFAULT_EXERCISE}
                autoCapitalize="words"
                autoComplete="off"
                enterKeyHint="done"
                maxLength={40}
                className={textInput}
              />
            </label>
          ) : (
            <section className="grid grid-cols-1 gap-2">
              <h2 className="text-lg font-semibold">Exercises</h2>
              <ExerciseList
                exercises={draft.exercises}
                sharedWorkSec={draft.workSec}
                sharedUntilDone={draft.workUntilDone ?? false}
                sharedRestSec={draft.restSec}
                onChange={(exercises) => update({ exercises })}
              />
            </section>
          )}

          <section aria-label="Times and rounds" className="grid gap-4 rounded-3xl bg-surface p-4">
            <Stepper
              label="Prepare"
              unit="seconds"
              step={5}
              {...LIMITS.prepareSec}
              value={draft.prepareSec}
              onChange={(prepareSec) => update({ prepareSec })}
            />
            {(draft.workUntilDone || !isAllUntilDone(draft)) && (
              <div className="grid gap-3">
                <p className="text-lg font-semibold">Work</p>
                <EndingChoice
                  label="How work ends"
                  untilDone={draft.workUntilDone ?? false}
                  onChange={(untilDone) => update({ workUntilDone: untilDone || undefined })}
                />
                {draft.workUntilDone ? (
                  <p className="text-base text-muted">Counts up until you tap Done.</p>
                ) : (
                  <Stepper
                    label="Work time"
                    unit="seconds"
                    step={5}
                    {...LIMITS.workSec}
                    value={draft.workSec}
                    onChange={(workSec) => update({ workSec })}
                  />
                )}
              </div>
            )}
            <Stepper
              label="Rest"
              unit="seconds"
              step={5}
              {...LIMITS.restSec}
              value={draft.restSec}
              onChange={(restSec) => update({ restSec })}
            />
            <Stepper
              label="Rounds"
              {...LIMITS.rounds}
              value={draft.rounds}
              onChange={(rounds) => update({ rounds })}
            />
          </section>
        </div>
      </main>

      <footer className="bg-surface">
        <WorkoutStrip steps={steps} className="h-3" />
        <div className="safe-bottom mx-auto flex max-w-xl items-center gap-3 px-4 pt-3">
          <p className="min-w-18 leading-none">
            <span className="mb-1.5 block text-base text-muted">Total</span>
            {hasUntilDone(steps) ? (
              <span className="block text-lg font-bold">Your pace</span>
            ) : (
              <span className="type-digits block text-3xl">
                {formatClock(Math.round(totalMs(steps) / 1000))}
              </span>
            )}
          </p>
          <button
            type="button"
            onClick={() => onSave(finalizeTimer(draft))}
            className="h-16 flex-1 rounded-2xl bg-raised text-lg font-bold"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => onSaveAndStart(finalizeTimer(draft))}
            className="h-16 flex-[1.7] rounded-2xl bg-work text-lg font-bold"
          >
            Save and start
          </button>
        </div>
      </footer>

      {askDiscard && (
        <ConfirmDialog
          title={isNew ? 'Discard this timer?' : 'Discard your changes?'}
          body={isNew ? 'It hasn’t been saved.' : 'The timer will stay as it was.'}
          confirmLabel="Discard"
          cancelLabel="Keep editing"
          onConfirm={nav.leave}
          onCancel={() => {
            setAskDiscard(false)
            nav.stay()
          }}
        />
      )}
    </div>
  )
}
