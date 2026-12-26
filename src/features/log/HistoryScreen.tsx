import { Icon } from '../../components/Icon'
import { HistoryList, ScreenFrame } from './components'
import { historyOf } from './log'
import type { Exercise, Log } from './types'

interface HistoryScreenProps {
  log: Log
  exercise: Exercise
  onBack: () => void
  onEdit: () => void
}

export function HistoryScreen({ log, exercise, onBack, onEdit }: HistoryScreenProps) {
  const history = historyOf(log, exercise.id)
  return (
    <ScreenFrame
      title={exercise.name}
      subtitle={exercise.group}
      onBack={onBack}
      action={
        <button
          type="button"
          aria-label="Edit exercise"
          onClick={onEdit}
          className="grid size-14 shrink-0 place-items-center rounded-2xl bg-surface"
        >
          <Icon name="edit" />
        </button>
      }
    >
      {history.length > 0 ? (
        <HistoryList history={history} />
      ) : (
        <p className="text-lg text-muted">Not logged yet.</p>
      )}
    </ScreenFrame>
  )
}
