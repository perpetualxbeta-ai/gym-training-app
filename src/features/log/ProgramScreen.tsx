import { useState } from 'react'
import { Icon } from '../../components/Icon'
import { formatDate, today, weekday } from '../../lib/date'
import { SaveFailed, ScreenFrame } from './components'
import { findEntry, formatSets } from './log'
import { countTicked, findPlanned, startingDay, tickOf, WEEKDAYS, type PlannedExercise, type Program } from './program'
import type { Log } from './types'

interface ProgramScreenProps {
  log: Log
  program: Program
  saveFailed: boolean
  onBack: () => void
  onToggle: (planned: PlannedExercise) => void
  /** Shows the exercise's log for a day. */
  onOpenExercise: (planned: PlannedExercise, date: string) => void
}

/** The week's exercises to tick off, a day at a time. */
export function ProgramScreen(props: ProgramScreenProps) {
  const { log, program, saveFailed, onBack, onToggle, onOpenExercise } = props
  const [dayId, setDayId] = useState(() => startingDay(program)?.id)
  const day = program.days.find((d) => d.id === dayId) ?? program.days[0]
  const all = program.days.flatMap((d) => d.exercises)

  /** What was logged when it was ticked, or else what is planned. */
  const describe = (planned: PlannedExercise) => {
    const ticked = tickOf(program, planned.id)
    if (!ticked) return planned.target
    const exercise = findPlanned(log, planned)
    const entry = exercise && findEntry(log, ticked.date, exercise.id)
    const logged = entry && (formatSets(entry.sets) || entry.note)
    return `${formatDate(ticked.date)}: ${logged || 'nothing in the log'}`
  }

  return (
    <ScreenFrame
      title={program.title}
      subtitle={`${countTicked(program, all)} of ${all.length} done this week`}
      onBack={onBack}
    >
      {saveFailed && <SaveFailed />}
      <div role="group" aria-label="Day" className="flex flex-wrap gap-2">
        {program.days.map((d) => (
          <button
            key={d.id}
            type="button"
            aria-pressed={d === day}
            onClick={() => setDayId(d.id)}
            className="min-h-14 flex-1 rounded-xl bg-raised px-3 text-base font-bold aria-pressed:bg-ink aria-pressed:text-canvas"
          >
            {WEEKDAYS[d.weekday]}
            <span className="block text-sm font-semibold">
              {countTicked(program, d.exercises)}/{d.exercises.length}
            </span>
          </button>
        ))}
      </div>
      <section className="grid grid-cols-1 gap-2">
        <h2 className="text-xl font-bold">
          {[day.weekday === weekday(today()) && 'Today', day.title].filter(Boolean).join(' · ')}
        </h2>
        <ul className="grid grid-cols-1 gap-2">
          {day.exercises.map((planned) => {
            const ticked = tickOf(program, planned.id)
            return (
              <li key={planned.id} className="flex items-center gap-2 rounded-2xl bg-surface p-2">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={ticked !== undefined}
                  aria-label={planned.name}
                  onClick={() => onToggle(planned)}
                  className="grid size-14 shrink-0 place-items-center rounded-xl border-2 border-line text-transparent aria-checked:border-work aria-checked:bg-work aria-checked:text-ink"
                >
                  <Icon name="check" className="size-8" />
                </button>
                <button
                  type="button"
                  aria-label={`Open ${planned.name} in the log`}
                  onClick={() => onOpenExercise(planned, ticked?.date ?? today())}
                  className="min-h-14 min-w-0 flex-1 px-2 text-left"
                >
                  <span className="block text-lg font-bold wrap-break-word">{planned.name}</span>
                  <span className="block text-base text-muted wrap-break-word">{describe(planned)}</span>
                </button>
              </li>
            )
          })}
        </ul>
        <p className="mt-2 text-base text-muted">
          A tick logs the planned sets today, at the weight you used last time. Tap an exercise’s name to
          change what was logged. Ticks start again each Monday.
        </p>
      </section>
    </ScreenFrame>
  )
}
