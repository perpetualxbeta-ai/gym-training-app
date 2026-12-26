import { useRef, useState } from 'react'
import { Icon, type IconName } from '../../../components/Icon'
import { Stepper } from '../../../components/Stepper'
import { LIMITS, newExercise } from '../config'
import type { Exercise } from '../types'

interface ExerciseListProps {
  exercises: Exercise[]
  sharedWorkSec: number
  onChange: (exercises: Exercise[]) => void
}

export function ExerciseList({ exercises, sharedWorkSec, onChange }: ExerciseListProps) {
  // The row to focus when it mounts, so a new exercise can be typed straight away.
  const focusId = useRef<string | null>(null)

  const move = (from: number, to: number) => {
    const next = [...exercises]
    next.splice(to, 0, ...next.splice(from, 1))
    onChange(next)
  }
  const add = () => {
    const exercise = newExercise()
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

interface ExerciseRowProps {
  exercise: Exercise
  number: number
  count: number
  sharedWorkSec: number
  shouldFocus: boolean
  onChange: (exercise: Exercise) => void
  onMove: (offset: 1 | -1) => void
  onRemove: () => void
  onEnter: () => void
}

function ExerciseRow(props: ExerciseRowProps) {
  const { exercise, number, count, sharedWorkSec, shouldFocus } = props
  const { onChange, onMove, onRemove, onEnter } = props
  const [editingTime, setEditingTime] = useState(false)
  const name = exercise.name || `exercise ${number}`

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
      <div className="mt-2 flex items-center gap-2">
        <button
          type="button"
          aria-expanded={editingTime}
          aria-label={`Work time for ${name}: ${exercise.workSec ?? sharedWorkSec} seconds`}
          onClick={() => setEditingTime(!editingTime)}
          className="h-14 flex-1 rounded-xl bg-raised px-3 text-left text-base leading-tight font-semibold"
        >
          {exercise.workSec ?? sharedWorkSec}s work
          <span className="block font-normal text-muted">
            {exercise.workSec === undefined ? 'Same for all' : 'Custom'}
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
          <Stepper
            label="Work"
            unit="seconds"
            step={5}
            {...LIMITS.workSec}
            value={exercise.workSec ?? sharedWorkSec}
            onChange={(workSec) => onChange({ ...exercise, workSec })}
          />
          {exercise.workSec !== undefined && (
            <button
              type="button"
              onClick={() => {
                onChange({ id: exercise.id, name: exercise.name })
                setEditingTime(false)
              }}
              className="h-14 rounded-xl bg-raised text-base font-semibold"
            >
              Use the same time as the others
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
