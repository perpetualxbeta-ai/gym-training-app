import { useMemo } from 'react'
import { Icon } from '../../../components/Icon'
import { badgesFrom, describeWeek, getStreaks, type Activity } from '../../activity/activity'
import type { Rating } from '../../activity/rating'
import { RatingInput } from '../../activity/RatingInput'
import type { Log } from '../../log/types'
import { formatClock } from '../plan'

interface CompleteViewProps {
  title: string
  elapsedMs: number
  summary: string
  /** Too short to be recorded unless the person asks for it. */
  tooShort: boolean
  /** The recorded session, or null if it isn't recorded. */
  sessionId: string | null
  activity: Activity
  log: Log
  saveFailed: boolean
  onRate: (id: string, rating: Rating) => void
  onRecordChange: (record: boolean) => void
  onAgain: () => void
  onDone: () => void
}

export function CompleteView(props: CompleteViewProps) {
  const { title, elapsedMs, summary, tooShort, sessionId, activity, log, saveFailed } = props
  const { onRate, onRecordChange, onAgain, onDone } = props
  const session = activity.sessions.find((s) => s.id === sessionId)

  return (
    <div className="phase phase-done fixed inset-0 z-50 overflow-y-auto">
      <div className="safe-top safe-bottom mx-auto flex min-h-full max-w-xl flex-col gap-4 px-4">
        <div className="flex flex-1 flex-col items-center justify-center gap-5 pt-4 text-center">
          <h1 className="type-wide text-3xl leading-none">Workout complete</h1>
          <p className="type-digits text-[min(22vw,16dvh)]">
            {formatClock(Math.round(elapsedMs / 1000))}
          </p>
          <p className="text-lg">
            <span className="block text-xl font-bold">{title}</span>
            {summary}
          </p>
        </div>
        {saveFailed && (
          <p role="alert" className="rounded-2xl bg-surface p-4 text-base text-danger">
            This wasn’t saved because the browser’s storage is full or blocked.
          </p>
        )}
        <div className="flex items-center gap-3 rounded-3xl bg-(--phase-control) p-4">
          <p aria-live="polite" className="min-w-0 flex-1 text-lg leading-snug">
            <span className="block text-xl font-bold">{session ? 'Recorded' : 'Not recorded'}</span>
            {!session && (tooShort ? 'It was under a minute' : 'It won’t count towards your streak')}
          </p>
          <button
            type="button"
            onClick={() => onRecordChange(!session)}
            className="h-14 shrink-0 rounded-xl bg-raised px-4 text-lg font-bold"
          >
            {session ? 'Don’t record' : 'Record it'}
          </button>
        </div>
        {session && (
          <>
            <StreakNews activity={activity} log={log} sessionId={session.id} />
            <RatingInput value={session} onChange={(rating) => onRate(session.id, rating)} />
            {(session.pain ?? 0) >= 2 && (
              <p role="status" className="text-lg">
                Rest if you need to. Your streak counts weeks, so days off don’t break it.
              </p>
            )}
          </>
        )}
        <div className="grid gap-3">
          <button
            type="button"
            onClick={onDone}
            className="h-20 rounded-3xl bg-white text-2xl font-bold text-done"
          >
            Done
          </button>
          <button
            type="button"
            onClick={onAgain}
            className="h-16 rounded-3xl bg-(--phase-control) text-xl font-bold"
          >
            Do it again
          </button>
        </div>
      </div>
    </div>
  )
}

interface StreakNewsProps {
  activity: Activity
  log: Log
  sessionId: string
}

function StreakNews({ activity, log, sessionId }: StreakNewsProps) {
  const streaks = useMemo(() => getStreaks(activity, log), [activity, log])
  const badges = useMemo(() => badgesFrom(activity, log, sessionId), [activity, log, sessionId])
  return (
    <div className="grid gap-3 rounded-3xl bg-(--phase-control) p-4">
      <div className="flex items-center gap-4">
        <Icon name="flame" className="size-10 text-streak" />
        <p className="min-w-0 flex-1 text-lg leading-snug">
          {streaks.weeks > 0 && <span className="block text-xl font-bold">{streaks.weeks}-week streak</span>}
          {describeWeek(streaks)}
        </p>
      </div>
      {badges.map((badge) => (
        <p key={badge.id} className="flex items-center gap-4 text-xl font-bold">
          <Icon name="badge" className="size-10 text-streak" />
          New badge: {badge.label.toLowerCase()}, level {badge.level}
        </p>
      ))}
    </div>
  )
}
