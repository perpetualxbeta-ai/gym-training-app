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
  /** Whether it was long enough to be recorded. */
  counts: boolean
  /** The recorded session, or null until it's saved. */
  sessionId: string | null
  activity: Activity
  log: Log
  saveFailed: boolean
  onRate: (id: string, rating: Rating) => void
  onAgain: () => void
  onDone: () => void
}

export function CompleteView(props: CompleteViewProps) {
  const { title, elapsedMs, summary, counts, sessionId, activity, log, saveFailed } = props
  const { onRate, onAgain, onDone } = props
  const session = activity.sessions.find((s) => s.id === sessionId)

  return (
    <div className="phase phase-done fixed inset-0 z-50 overflow-y-auto">
      <div className="safe-top safe-bottom mx-auto flex min-h-full max-w-xl flex-col gap-6 px-4">
        <div className="flex flex-1 flex-col items-center justify-center gap-5 pt-4 text-center">
          <h1 className="type-wide text-4xl leading-none">Workout complete</h1>
          <p className="type-digits text-[min(30vw,20dvh)]">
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
        {!counts && (
          <p className="text-center text-lg">Under a minute, so it isn’t added to your activity.</p>
        )}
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
