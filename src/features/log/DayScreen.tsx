import { useState } from 'react'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Icon } from '../../components/Icon'
import { formatDate, today } from '../../lib/date'
import { bigButton, SaveFailed, ScreenFrame, textInput } from './components'
import { describeEntry, findDay, MAX_NAME } from './log'
import type { Log } from './types'

interface DayScreenProps {
  log: Log
  date: string
  saveFailed: boolean
  onBack: () => void
  onTitleChange: (title: string) => void
  onAdd: () => void
  onOpenExercise: (exerciseId: string) => void
  onDelete: () => void
}

export function DayScreen(props: DayScreenProps) {
  const { log, date, saveFailed, onBack, onTitleChange, onAdd, onOpenExercise, onDelete } = props
  const [askDelete, setAskDelete] = useState(false)
  const day = findDay(log, date)
  const entries = day?.entries ?? []

  return (
    <ScreenFrame
      title={formatDate(date)}
      onBack={onBack}
      footer={
        <button type="button" onClick={onAdd} className={`${bigButton} bg-work`}>
          <Icon name="plus" /> Add exercise
        </button>
      }
    >
      {saveFailed && <SaveFailed />}
      <label className="grid grid-cols-1 gap-2 text-lg font-semibold">
        Workout (optional)
        <input
          type="text"
          value={day?.title ?? ''}
          onChange={(e) => onTitleChange(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          placeholder="Chest, pull, back"
          autoCapitalize="sentences"
          autoComplete="off"
          enterKeyHint="done"
          maxLength={MAX_NAME}
          className={textInput}
        />
      </label>
      {entries.length === 0 && (
        <p className="text-lg text-muted">No exercises yet. Each set is saved as you log it.</p>
      )}
      <ol className="grid grid-cols-1 gap-3">
        {entries.map((entry) => (
          <li key={entry.exerciseId}>
            <button
              type="button"
              onClick={() => onOpenExercise(entry.exerciseId)}
              className="w-full rounded-2xl bg-surface p-4 text-left"
            >
              <span className="block text-lg font-bold wrap-break-word">
                {log.exercises.find((e) => e.id === entry.exerciseId)?.name}
              </span>
              <span className="mt-1 block text-lg wrap-break-word text-muted">{describeEntry(entry)}</span>
            </button>
          </li>
        ))}
      </ol>
      {day && (
        <button
          type="button"
          onClick={() => setAskDelete(true)}
          className={`${bigButton} bg-raised text-danger`}
        >
          Delete this workout
        </button>
      )}
      {askDelete && (
        <ConfirmDialog
          title="Delete this workout?"
          body={`This deletes everything logged for ${date === today() ? 'today' : formatDate(date)}. Timer sessions stay in Activity.`}
          confirmLabel="Delete"
          cancelLabel="Keep it"
          onCancel={() => setAskDelete(false)}
          onConfirm={onDelete}
        />
      )}
    </ScreenFrame>
  )
}
