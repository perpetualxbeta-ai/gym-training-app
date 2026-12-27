import { useEffect, useRef, useState } from 'react'
import { useStoredState } from '../../lib/storage'
import { ACTIVITY_KEY, parseActivity } from '../activity/activity'
import { DataScreen } from './DataScreen'
import { DayScreen } from './DayScreen'
import { EditExerciseScreen } from './EditExerciseScreen'
import { ExerciseScreen } from './ExerciseScreen'
import { HistoryScreen } from './HistoryScreen'
import { HomeScreen } from './HomeScreen'
import {
  mergeLog,
  parseLog,
  removeDay,
  saveExercise,
  setTitle,
  updateEntry,
  withGuidance,
} from './log'
import { PickScreen } from './PickScreen'
import { changedDates } from './sheetRows'
import { LOG_KEY, markChanged } from './sheetSync'
import type { Log } from './types'
import { useScreens, type Screen } from './useScreens'

interface WorkoutLogFeatureProps {
  /** A day to show straight away, when coming from the Activity tab. */
  openDate?: string
  onOpenActivity: () => void
}

export function WorkoutLogFeature({ openDate, onOpenActivity }: WorkoutLogFeatureProps) {
  const [log, saveLog] = useStoredState(LOG_KEY, parseLog)
  const [activity, saveActivity] = useStoredState(ACTIVITY_KEY, parseActivity)
  const [saveFailed, setSaveFailed] = useState(false)
  // For answers from the sheet, which can arrive after more has been logged.
  const latest = useRef(log)
  latest.current = log
  const { screen, open, replace, back } = useScreens()

  const openedDate = useRef(false)
  useEffect(() => {
    if (!openDate || openedDate.current) return
    openedDate.current = true
    open({ name: 'day', date: openDate })
  }, [openDate, open])

  const store = (next: Log) => {
    const saved = saveLog(next)
    setSaveFailed(!saved)
    if (saved) markChanged(changedDates(latest.current, next))
    latest.current = next
    return saved
  }

  /** Both sides end up with everything: the phone takes what it lacks, then sends all days. */
  const joinSheet = (fromSheet: Log) => {
    const { log: merged } = mergeLog(latest.current, fromSheet)
    const saved = store(merged)
    if (saved) markChanged(merged.days.map((day) => day.date))
    return saved
  }

  const renderScreen = (current: Screen) => {
    switch (current.name) {
      case 'day': {
        const { date } = current
        return (
          <DayScreen
            log={log}
            date={date}
            saveFailed={saveFailed}
            onBack={back}
            onTitleChange={(title) => store(setTitle(log, date, title))}
            onAdd={() => open({ name: 'pick', date })}
            onDelete={() => {
              store(removeDay(log, date))
              back()
            }}
            onOpenExercise={(exerciseId) => open({ name: 'exercise', date, exerciseId })}
          />
        )
      }
      case 'pick': {
        const { date } = current
        return (
          <PickScreen
            log={log}
            title={date ? 'Add exercise' : 'Exercises'}
            onBack={back}
            onPick={(exerciseId) =>
              date
                ? replace({ name: 'exercise', date, exerciseId })
                : open({ name: 'history', exerciseId })
            }
            onCreate={(suggestedName) => {
              const next: Screen = { name: 'edit', date, suggestedName }
              if (date) replace(next)
              else open(next)
            }}
          />
        )
      }
      case 'edit': {
        const { date } = current
        return (
          <EditExerciseScreen
            log={log}
            exercise={log.exercises.find((e) => e.id === current.exerciseId)}
            suggestedName={current.suggestedName}
            onBack={back}
            onSave={(exercise) => {
              store(saveExercise(log, exercise))
              if (date) replace({ name: 'exercise', date, exerciseId: exercise.id })
              else back()
            }}
          />
        )
      }
      case 'exercise': {
        const { date, exerciseId } = current
        const exercise = log.exercises.find((e) => e.id === exerciseId)
        return (
          exercise && (
            <ExerciseScreen
              log={log}
              date={date}
              exercise={exercise}
              saveFailed={saveFailed}
              onBack={back}
              onChange={(change) => store(updateEntry(log, date, exerciseId, change))}
              onGuidanceChange={(guidance) =>
                store(saveExercise(log, withGuidance(exercise, guidance)))
              }
            />
          )
        )
      }
      case 'history': {
        const { exerciseId } = current
        const exercise = log.exercises.find((e) => e.id === exerciseId)
        return (
          exercise && (
            <HistoryScreen
              log={log}
              exercise={exercise}
              onBack={back}
              onEdit={() => open({ name: 'edit', exerciseId })}
            />
          )
        )
      }
      case 'data':
        return (
          <DataScreen
            log={log}
            saveFailed={saveFailed}
            onBack={back}
            activity={activity}
            onImport={store}
            onImportActivity={(next) => {
              const saved = saveActivity(next)
              setSaveFailed(!saved)
              return saved
            }}
            onSheetConnected={joinSheet}
          />
        )
    }
  }

  return (
    <>
      <div inert={screen !== undefined}>
        <HomeScreen
          log={log}
          activity={activity}
          saveFailed={saveFailed}
          onOpenActivity={onOpenActivity}
          onOpenDay={(date) => open({ name: 'day', date })}
          onOpenHistory={() => open({ name: 'pick' })}
          onOpenData={() => open({ name: 'data' })}
        />
      </div>
      {screen && renderScreen(screen)}
    </>
  )
}
