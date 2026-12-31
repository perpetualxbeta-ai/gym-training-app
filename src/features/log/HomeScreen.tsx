import { useState } from 'react'
import { AppNotices } from '../../components/AppNotices'
import { Icon } from '../../components/Icon'
import { formatDate, today } from '../../lib/date'
import type { Activity } from '../activity/activity'
import { StreakBanner } from '../activity/StreakBanner'
import { bigButton, SaveFailed } from './components'
import { findDay } from './log'
import { countTicked, type Program } from './program'
import { describeStatus } from './SheetSection'
import { useSheetStatus } from './sheetSync'
import type { Log } from './types'

const PAGE = 20

interface HomeScreenProps {
  log: Log
  activity: Activity
  program: Program | null
  saveFailed: boolean
  onOpenActivity: () => void
  onOpenProgram: () => void
  onOpenDay: (date: string) => void
  onOpenHistory: () => void
  onOpenData: () => void
}

export function HomeScreen(props: HomeScreenProps) {
  const { log, activity, program, saveFailed, onOpenActivity, onOpenProgram, onOpenDay } = props
  const { onOpenHistory, onOpenData } = props
  const [otherDate, setOtherDate] = useState('')
  const [shown, setShown] = useState(PAGE)
  const sheet = useSheetStatus()
  const now = today()
  const names = new Map(log.exercises.map((e) => [e.id, e.name]))
  const planned = program?.days.flatMap((day) => day.exercises) ?? []
  const canOpenOther = otherDate >= '2000-01-01' && otherDate <= now

  return (
    <main className="safe-top mx-auto flex min-h-dvh max-w-xl flex-col gap-4 px-4 pb-6">
      <h1 className="type-wide pt-2 text-3xl">Workout log</h1>
      <AppNotices updateOnOpen />
      {saveFailed && <SaveFailed />}
      <StreakBanner activity={activity} log={log} onOpen={onOpenActivity} />

      {program && (
        <button type="button" onClick={onOpenProgram} className="rounded-3xl bg-surface p-5 text-left">
          <span className="block text-xl font-bold wrap-break-word">{program.title}</span>
          <span className="mt-1 block text-base text-muted">
            {countTicked(program, planned)} of {planned.length} done this week
          </span>
        </button>
      )}
      <button
        type="button"
        onClick={() => onOpenDay(now)}
        className="flex h-20 shrink-0 items-center justify-center gap-3 rounded-3xl bg-work text-xl font-bold"
      >
        <Icon name="plus" /> {findDay(log, now) ? 'Continue today’s workout' : 'Log today’s workout'}
      </button>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={onOpenHistory} className={`${bigButton} bg-raised`}>
          Exercises
        </button>
        <button type="button" onClick={onOpenData} className={`${bigButton} bg-raised`}>
          Import, sync
        </button>
      </div>
      {sheet.linked && <p className="text-base text-muted">{describeStatus(sheet)}</p>}
      <form
        className="grid gap-2 rounded-3xl bg-surface p-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (canOpenOther) onOpenDay(otherDate)
        }}
      >
        <label htmlFor="other-date" className="text-lg font-semibold">
          Log another day
        </label>
        <div className="flex gap-3">
          <input
            id="other-date"
            type="date"
            max={now}
            value={otherDate}
            onChange={(e) => setOtherDate(e.target.value)}
            className="h-14 min-w-0 flex-1 rounded-xl bg-canvas px-4 text-lg scheme-dark"
          />
          <button
            type="submit"
            disabled={!canOpenOther}
            className="h-14 rounded-xl bg-raised px-6 text-lg font-bold disabled:opacity-35"
          >
            Open
          </button>
        </div>
      </form>

      <h2 className="mt-4 text-xl font-bold">Past workouts</h2>
      {log.days.length === 0 && (
        <p className="text-lg text-muted">
          Nothing logged yet. If you keep records in a spreadsheet, bring them in with “Import, sync”.
          Everything stays on this phone unless you connect a Google Sheet.
        </p>
      )}
      {log.days.slice(0, shown).map((day) => (
        <button
          key={day.date}
          type="button"
          onClick={() => onOpenDay(day.date)}
          className="rounded-3xl bg-surface p-5 text-left"
        >
          <span className="block text-base text-muted">{formatDate(day.date)}</span>
          {day.title && <span className="mt-1 block text-xl font-bold wrap-break-word">{day.title}</span>}
          <span className="mt-1 line-clamp-2 text-base">
            {day.entries.map((e) => names.get(e.exerciseId)).join(', ') || 'No exercises logged'}
          </span>
        </button>
      ))}
      {log.days.length > shown && (
        <button
          type="button"
          onClick={() => setShown(shown + PAGE)}
          className={`${bigButton} shrink-0 bg-raised`}
        >
          Show older
        </button>
      )}
    </main>
  )
}
