import { useRef, useState } from 'react'
import { Icon, type IconName } from '../../../components/Icon'
import { Stepper } from '../../../components/Stepper'
import { LIMITS, MAX_DESCRIPTION, MAX_TARGET, newExercise } from '../config'
import type { Exercise } from '../types'

interface ExerciseListProps {
  exercises: Exercise[]
  sharedWorkSec: number
  sharedRestSec: number
  onChange: (exercises: Exercise[]) => void
}

export function ExerciseList({
  exercises,
  sharedWorkSec,
  sharedRestSec,
  onChange,
}: ExerciseListProps) {
  // The row to focus when it mounts, so a new exercise can be typed straight away.
  const focusId = useRef<string | null>(null)

  const move = (from: number, to: number) => {
    const next = [...exercises]
    next.splice(to, 0, ...next.splice(from, 1))
    onChange(next)
  }
  const add = () => {
    // The next exercise is most likely of the same kind as the last.
    const exercise: Exercise = { ...newExercise() }
    if (exercises.at(-1)?.untilDone) exercise.untilDone = true
    focusId.current = exercise.id
    onChange([...exercises, exercise])
  }

  return (
    <div className="grid grid-cols-1 gap-3">
      <ol className="grid grid-cols-1 gap-3">
        {exercises.map((exercise, i) => (
          <ExerciseRow
            key={exercise.id}
            exercise={exercise}
            number={i + 1}
            count={exercises.length}
            sharedWorkSec={sharedWorkSec}
            sharedRestSec={sharedRestSec}
            shouldFocus={focusId.current === exercise.id}
            onChange={(next) => onChange(exercises.map((e) => (e.id === next.id ? next : e)))}
            onMove={(offset) => move(i, i + offset)}
            onRemove={() => onChange(exercises.filter((e) => e.id !== exercise.id))}
            onEnter={add}
          />
        ))}
      </ol>
      <button
        type="button"
        onClick={add}
        className="flex h-16 items-center justify-center gap-3 rounded-2xl bg-raised text-lg font-bold"
      >
        <Icon name="plus" /> Add exercise
      </button>
    </div>
  )
}

const ENDINGS = [
  { untilDone: false, label: 'Timed' },
  { untilDone: true, label: 'Until I’m done' },
]

interface ExerciseRowProps {
  exercise: Exercise
  number: number
  count: number
  sharedWorkSec: number
  sharedRestSec: number
  shouldFocus: boolean
  onChange: (exercise: Exercise) => void
  onMove: (offset: 1 | -1) => void
  onRemove: () => void
  onEnter: () => void
}

function ExerciseRow(props: ExerciseRowProps) {
  const { exercise, number, count, sharedWorkSec, sharedRestSec, shouldFocus } = props
  const { onChange, onMove, onRemove, onEnter } = props
  const [editingTime, setEditingTime] = useState(false)
  const name = exercise.name || `exercise ${number}`
  const workSec = exercise.workSec ?? sharedWorkSec
  const restSec = exercise.restSec ?? sharedRestSec
  const showDescription = exercise.untilDone || editingTime || exercise.description !== undefined
  const isCustom = exercise.workSec !== undefined || exercise.restSec !== undefined

  return (
    <li className="rounded-2xl bg-surface p-3">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="type-digits w-7 text-center text-3xl text-muted">
          {number}
        </span>
        <input
          type="text"
          aria-label={`Name of exercise ${number}`}
          placeholder={`Exercise ${number}`}
          value={exercise.name}
          autoFocus={shouldFocus}
          autoCapitalize="words"
          autoComplete="off"
          enterKeyHint={number === count ? 'next' : 'done'}
          maxLength={40}
          onChange={(e) => onChange({ ...exercise, name: e.target.value })}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return
            if (number === count && exercise.name.trim()) onEnter()
            else e.currentTarget.blur()
          }}
          className="h-14 min-w-0 flex-1 rounded-xl bg-canvas px-4 text-lg font-semibold placeholder:font-normal placeholder:text-muted"
        />
      </div>
      {exercise.untilDone && (
        <input
          type="text"
          aria-label={`What to do for ${name}`}
          placeholder="How much, such as 10 slow reps"
          value={exercise.target ?? ''}
          autoCapitalize="sentences"
          autoComplete="off"
          enterKeyHint="done"
          maxLength={MAX_TARGET}
          onChange={(e) => onChange({ ...exercise, target: e.target.value })}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          className="mt-2 h-14 w-full rounded-xl bg-canvas px-4 text-base placeholder:text-muted"
        />
      )}
      {showDescription && (
        <textarea
          aria-label={`How to do ${name}`}
          placeholder="How to do it (optional)"
          value={exercise.description ?? ''}
          rows={2}
          autoCapitalize="sentences"
          autoComplete="off"
          maxLength={MAX_DESCRIPTION}
          onChange={(e) => onChange({ ...exercise, description: e.target.value })}
          className="mt-2 block field-sizing-content max-h-60 min-h-20 w-full resize-none rounded-xl bg-canvas px-4 py-3 text-base leading-snug placeholder:text-muted"
        />
      )}
      <div className="mt-2 flex items-center gap-2">
        <button
          type="button"
          aria-expanded={editingTime}
          aria-label={`Times for ${name}: ${exercise.untilDone ? 'until you tap done' : `${workSec} seconds work`}, ${restSec} seconds rest`}
          onClick={() => setEditingTime(!editingTime)}
          className="h-14 flex-1 rounded-xl bg-raised px-3 text-left text-base leading-tight font-semibold"
        >
          {exercise.untilDone ? 'Until done' : `${workSec}s work`}
          <span className="block font-normal text-muted">
            {restSec > 0 ? `${restSec}s rest` : 'No rest'}
          </span>
        </button>
        <RowButton icon="up" label={`Move ${name} up`} disabled={number === 1} onClick={() => onMove(-1)} />
        <RowButton
          icon="down"
          label={`Move ${name} down`}
          disabled={number === count}
          onClick={() => onMove(1)}
        />
        <RowButton icon="trash" label={`Remove ${name}`} disabled={count === 1} onClick={onRemove} />
      </div>
      {editingTime && (
        <div className="mt-3 grid gap-3">
          <div
            role="radiogroup"
            aria-label={`How ${name} ends`}
            className="grid grid-cols-2 gap-1.5 rounded-2xl bg-canvas p-1.5"
          >
            {ENDINGS.map(({ untilDone, label }) => (
              <button
                key={label}
                type="button"
                role="radio"
                aria-checked={(exercise.untilDone ?? false) === untilDone}
                onClick={() => onChange({ ...exercise, untilDone: untilDone || undefined })}
                className="h-14 rounded-xl text-base font-bold text-muted aria-checked:bg-ink aria-checked:text-canvas"
              >
                {label}
              </button>
            ))}
          </div>
          {!exercise.untilDone && (
            <Stepper
              label="Work"
              unit="seconds"
              step={5}
              {...LIMITS.workSec}
              value={workSec}
              onChange={(next) => onChange({ ...exercise, workSec: next })}
            />
          )}
          <Stepper
            label="Rest after"
            unit="seconds"
            step={5}
            {...LIMITS.restSec}
            value={restSec}
            onChange={(next) => onChange({ ...exercise, restSec: next })}
          />
          {isCustom && (
            <button
              type="button"
              onClick={() => {
                onChange({ ...exercise, workSec: undefined, restSec: undefined })
                setEditingTime(false)
              }}
              className="h-14 rounded-xl bg-raised text-base font-semibold"
            >
              Use the shared times
            </button>
          )}
        </div>
      )}
    </li>
  )
}

interface RowButtonProps {
  icon: IconName
  label: string
  disabled: boolean
  onClick: () => void
}

function RowButton({ icon, label, disabled, onClick }: RowButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-14 shrink-0 place-items-center rounded-xl bg-raised disabled:opacity-35"
    >
      <Icon name={icon} />
    </button>
  )
}
