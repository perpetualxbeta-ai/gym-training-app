import { useState } from 'react'
import { Choices } from '../../components/Choices'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Icon } from '../../components/Icon'
import { Stepper } from '../../components/Stepper'
import { formatDate } from '../../lib/date'
import { RatingInput } from '../activity/RatingInput'
import { bigButton, HistoryList, SaveFailed, ScreenFrame } from './components'
import { GuidanceSection } from './Guidance'
import {
  findEntry,
  formatSeconds,
  formatSets,
  historyOf,
  KINDS,
  LIMITS,
  makeSets,
  MAX_NOTE,
  nextKind,
  suggestSet,
  UNITS,
  type SetValues,
} from './log'
import type { Entry, Exercise, Log, LoggedSet, Unit } from './types'

const COUNTING: { id: 'reps' | 'time'; label: string }[] = [
  { id: 'reps', label: 'Reps' },
  { id: 'time', label: 'Time held' },
]

interface ExerciseScreenProps {
  log: Log
  date: string
  exercise: Exercise
  saveFailed: boolean
  onBack: () => void
  onChange: (change: (entry: Entry) => Entry) => void
  onGuidanceChange: (guidance: string) => void
}

/** Logs one exercise. Values start from last time, so a repeat set takes one tap. */
export function ExerciseScreen(props: ExerciseScreenProps) {
  const { log, date, exercise, saveFailed, onBack, onChange, onGuidanceChange } = props
  const [draft, setDraft] = useState<SetValues>(() => suggestSet(log, date, exercise.id))
  const [count, setCount] = useState(1)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [askRemove, setAskRemove] = useState(false)

  const entry = findEntry(log, date, exercise.id)
  const sets = entry?.sets ?? []
  const [last, ...older] = historyOf(log, exercise.id, date)
  const update = (changes: Partial<SetValues>) => setDraft((d) => ({ ...d, ...changes }))
  const isBlank = draft.weight === 0 && draft.reps === 0 && !draft.seconds
  const isHold = draft.seconds !== undefined
  const onBodyweight = draft.unit === 'bodyweight'

  // A dumbbell's weight isn't weight added to the body, so it doesn't carry over.
  const changeUnit = (unit: Unit) =>
    update(unit === 'bodyweight' && !onBodyweight ? { unit, weight: 0 } : { unit })

  const changeCounting = (counting: 'reps' | 'time') => {
    if (counting === 'time' && !isHold) update({ reps: 0, seconds: 30 })
    if (counting === 'reps' && isHold) update({ reps: 10, seconds: undefined })
  }

  const stopEditing = () => {
    setEditingId(null)
    setDraft(suggestSet(log, date, exercise.id))
  }

  const save = () => {
    if (editingId) {
      onChange((e) => ({
        ...e,
        sets: e.sets.map((set) => (set.id === editingId ? { ...draft, id: editingId } : set)),
      }))
      setEditingId(null)
      return
    }
    onChange((e) => ({ ...e, sets: [...e.sets, ...makeSets(draft, count)] }))
    setCount(1)
    update({ kind: nextKind(draft.kind) })
  }

  const edit = (set: LoggedSet) => {
    const { id, ...values } = set
    setEditingId(id)
    setDraft(values)
  }

  return (
    <ScreenFrame
      title={exercise.name}
      subtitle={formatDate(date)}
      onBack={onBack}
      footer={
        <>
          <p aria-live="polite" className="line-clamp-2 text-base text-muted">
            {sets.length > 0 ? formatSets(sets) : 'No sets logged yet'}
          </p>
          <div className="flex gap-3">
            {editingId && (
              <button type="button" onClick={stopEditing} className={`${bigButton} bg-raised`}>
                Cancel
              </button>
            )}
            <button type="button" disabled={isBlank} onClick={save} className={`${bigButton} bg-work`}>
              {editingId ? 'Update set' : count > 1 ? `Save ${count} sets` : 'Save set'}
            </button>
          </div>
        </>
      }
    >
      {saveFailed && <SaveFailed />}
      <GuidanceSection
        value={exercise.guidance ?? ''}
        startOpen={sets.length === 0}
        onChange={onGuidanceChange}
      />
      {last && (
        <section className="grid gap-2">
          <h2 className="text-lg font-semibold">Last time</h2>
          <HistoryList history={[last]} />
        </section>
      )}

      <section aria-label="Set" className="grid gap-4 rounded-3xl bg-surface p-4">
        <Stepper
          label={onBodyweight ? 'Added weight' : 'Weight'}
          unit={onBodyweight ? 'kg' : draft.unit}
          decimals
          step={UNITS.find((u) => u.id === draft.unit)?.step}
          {...LIMITS.weight}
          value={draft.weight}
          onChange={(weight) => update({ weight })}
        />
        <Choices
          label="Unit"
          options={UNITS}
          value={draft.unit}
          onChange={changeUnit}
          className="grid-cols-3"
        />
        <Choices
          label="Count reps or time"
          options={COUNTING}
          value={isHold ? 'time' : 'reps'}
          onChange={changeCounting}
          className="grid-cols-2"
        />
        {draft.seconds === undefined ? (
          <Stepper
            label="Reps"
            {...LIMITS.reps}
            value={draft.reps}
            onChange={(reps) => update({ reps })}
          />
        ) : (
          <Stepper
            label="Seconds"
            unit={draft.seconds < 60 ? undefined : formatSeconds(draft.seconds)}
            step={5}
            {...LIMITS.seconds}
            value={draft.seconds}
            onChange={(seconds) => update({ seconds })}
          />
        )}
        {!editingId && (
          <Stepper label="Sets" {...LIMITS.sets} value={count} onChange={setCount} />
        )}
        <Choices
          label="Type of set"
          options={KINDS}
          value={draft.kind}
          onChange={(kind) => update({ kind })}
          className="grid-cols-3"
        />
      </section>

      {sets.length > 0 && (
        <section className="grid gap-2">
          <h2 className="text-lg font-semibold">Sets logged</h2>
          <ol className="grid grid-cols-1 gap-2">
            {sets.map((set, i) => (
              <li key={set.id} className="flex gap-2">
                <button
                  type="button"
                  aria-label={`Edit set ${i + 1}: ${formatSets([set])}`}
                  aria-pressed={set.id === editingId}
                  onClick={() => edit(set)}
                  className="flex min-h-14 flex-1 items-center gap-3 rounded-xl bg-surface px-4 text-left text-lg font-semibold aria-pressed:bg-ink aria-pressed:text-canvas"
                >
                  <span className="type-digits w-6 text-2xl opacity-70">{i + 1}</span>
                  <span className="flex-1">{formatSets([set])}</span>
                  <Icon name="edit" className="size-5" />
                </button>
                <button
                  type="button"
                  aria-label={`Delete set ${i + 1}`}
                  onClick={() => {
                    onChange((e) => ({ ...e, sets: e.sets.filter((s) => s.id !== set.id) }))
                    if (set.id === editingId) setEditingId(null)
                  }}
                  className="grid size-14 shrink-0 place-items-center rounded-xl bg-raised"
                >
                  <Icon name="trash" />
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}

      <RatingInput
        value={entry ?? {}}
        onChange={(rating) => onChange((current) => ({ ...current, ...rating }))}
      />

      <label className="grid grid-cols-1 gap-2 text-lg font-semibold">
        Remarks (optional)
        <textarea
          value={entry?.note ?? ''}
          onChange={(e) => {
            const note = e.target.value
            onChange((current) => ({ ...current, note }))
          }}
          placeholder="How it felt, discomfort, grip"
          rows={3}
          maxLength={MAX_NOTE}
          className="w-full rounded-2xl bg-surface p-4 text-lg font-normal placeholder:text-muted"
        />
      </label>

      {entry && (
        <button
          type="button"
          onClick={() => setAskRemove(true)}
          className={`${bigButton} bg-raised text-danger`}
        >
          Remove from this workout
        </button>
      )}

      {older.length > 0 && (
        <section className="grid gap-2">
          <h2 className="text-lg font-semibold">Earlier</h2>
          <HistoryList history={older} />
        </section>
      )}

      {askRemove && (
        <ConfirmDialog
          title={`Remove ${exercise.name}?`}
          body="This deletes its sets, ratings and remarks for this day."
          confirmLabel="Remove"
          cancelLabel="Keep it"
          onCancel={() => setAskRemove(false)}
          onConfirm={() => {
            onChange((e) => ({ exerciseId: e.exerciseId, sets: [], note: '' }))
            onBack()
          }}
        />
      )}
    </ScreenFrame>
  )
}
