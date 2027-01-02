import { useMemo, useState } from 'react'
import { AppNotices } from '../../components/AppNotices'
import { Choices } from '../../components/Choices'
import { Icon } from '../../components/Icon'
import { addDays, formatDate, today, weekStart } from '../../lib/date'
import { useStoredState } from '../../lib/storage'
import { parseLog } from '../log/log'
import { LOG_KEY } from '../log/sheetSync'
import {
  ACTIVITY_KEY,
  describeWeek,
  getBadges,
  getDays,
  getStreaks,
  isRated,
  parseActivity,
  rateSession,
  removeSession,
  setGoal,
  type Activity,
  type DayRecord,
  type Badge,
  type Session,
  type Streaks,
} from './activity'
import { ActivityGrid } from './ActivityGrid'
import { areasOf, describePain, PAIN_KEY, parsePain, removePain, savePain, type PainEntry } from './pain'
import { PainDialog } from './PainDialog'
import { describeRating } from './rating'
import { RatingChart } from './RatingChart'
import { SessionDialog } from './SessionDialog'

const PAGE = 10

type View = 'activity' | 'pain'
const VIEWS: { id: View; label: string }[] = [
  { id: 'activity', label: 'Activity log' },
  { id: 'pain', label: 'Pain log' },
]

const GOALS = Array.from({ length: 7 }, (_, i) => ({ id: String(i + 1), label: String(i + 1) }))

/** Streaks, badges and history, from both the timer and the workout log. */
export function ActivityFeature({ onOpenDay }: { onOpenDay: (date: string) => void }) {
  const [activity, saveActivity] = useStoredState(ACTIVITY_KEY, parseActivity)
  const [log] = useStoredState(LOG_KEY, parseLog)
  const [pain, storePain] = useStoredState(PAIN_KEY, parsePain)
  const [openPain, setOpenPain] = useState<PainEntry | 'new' | null>(null)
  const [view, setView] = useState<View>('activity')
  const [saveFailed, setSaveFailed] = useState(false)
  const [shown, setShown] = useState(PAGE)
  const [openId, setOpenId] = useState<string | null>(null)

  const now = today()
  // `now` is listed so that an app left open overnight moves on to the new day.
  const streaks = useMemo(() => getStreaks(activity, log), [activity, log, now])
  const badges = useMemo(() => getBadges(activity, log), [activity, log, now])
  const days = useMemo(() => getDays(activity, log, pain), [activity, log, pain, now])
  const rated = days.filter(isRated).reverse()
  const open = activity.sessions.find((s) => s.id === openId)

  const store = (next: Activity) => setSaveFailed(!saveActivity(next))
  const changePain = (next: PainEntry[]) => {
    setSaveFailed(!storePain(next))
    setOpenPain(null)
  }

  return (
    <main className="safe-top mx-auto flex min-h-dvh max-w-xl flex-col gap-4 px-4 pb-6">
      <h1 className="type-wide pt-2 text-3xl">Activity</h1>
      <AppNotices updateOnOpen />
      {saveFailed && (
        <p role="alert" className="rounded-2xl bg-surface p-4 text-base text-danger">
          Your last change wasn’t saved because the browser’s storage is full or blocked.
        </p>
      )}

      <Choices label="Show" options={VIEWS} value={view} onChange={setView} className="grid-cols-2" />

      {view === 'pain' ? (
        <PainLog days={days} onAdd={() => setOpenPain('new')} onOpen={setOpenPain} />
      ) : (
        <>
          <StreakCard streaks={streaks} onGoalChange={(goal) => store(setGoal(activity, goal))} />

          <dl className="grid grid-cols-3 gap-3">
            <Stat label="Days in a row" value={streaks.days} />
            <Stat label="Best week streak" value={streaks.bestWeeks} />
            <Stat label="Active days" value={streaks.activeDays.size} />
          </dl>

          <h2 className="mt-4 text-xl font-bold">Last 12 weeks</h2>
          <ActivityGrid activeDays={streaks.activeDays} />

          <h2 className="mt-4 text-xl font-bold">Effort and pain</h2>
          {rated.length > 0 ? (
            <RatingChart
              days={rated}
              renderDay={(date) => {
                const day = days.find((d) => d.date === date)
                return day ? (
                  <DayCard day={day} onOpen={setOpenId} onOpenPain={setOpenPain} onOpenLog={() => onOpenDay(date)} />
                ) : (
                  <section className="rounded-3xl bg-surface px-5 py-4">
                    <h3 className="text-base text-muted">{formatDate(date)}</h3>
                    <p className="text-lg font-bold">Nothing recorded</p>
                  </section>
                )
              }}
            />
          ) : (
            <p className="text-lg text-muted">
              Rate how a timer or an exercise felt, or log pain on any day, and it shows up here.
            </p>
          )}
          <LogPainButton onClick={() => setOpenPain('new')} />

          <h2 className="mt-4 text-xl font-bold">Badges</h2>
          <ul className="grid grid-cols-2 gap-3">
            {badges.map((badge) => (
              <BadgeCard key={badge.id} badge={badge} />
            ))}
          </ul>

          <h2 className="mt-4 text-xl font-bold">History</h2>
          {days.length === 0 && (
            <p className="text-lg text-muted">
              Finish a timer or log an exercise, and it’s added here by itself.
            </p>
          )}
          {days.slice(0, shown).map((day) => (
            <DayCard key={day.date} day={day} onOpen={setOpenId} onOpenPain={setOpenPain} onOpenLog={() => onOpenDay(day.date)} />
          ))}
          {days.length > shown && (
            <button
              type="button"
              onClick={() => setShown(shown + PAGE)}
              className="flex h-16 shrink-0 items-center justify-center rounded-2xl bg-raised text-lg font-bold"
            >
              Show older
            </button>
          )}
        </>
      )}

      {open && (
        <SessionDialog
          session={open}
          onRate={(rating) => store(rateSession(activity, open.id, rating))}
          onDelete={() => {
            store(removeSession(activity, open.id))
            setOpenId(null)
          }}
          onClose={() => setOpenId(null)}
        />
      )}
      {openPain && (
        <PainDialog
          entry={openPain === 'new' ? null : openPain}
          areas={areasOf(pain)}
          onSave={(entry) => changePain(savePain(pain, entry))}
          onDelete={(id) => changePain(removePain(pain, id))}
          onClose={() => setOpenPain(null)}
        />
      )}
    </main>
  )
}

interface StreakCardProps {
  streaks: Streaks
  onGoalChange: (goal: number) => void
}

function StreakCard({ streaks, onGoalChange }: StreakCardProps) {
  const [editing, setEditing] = useState(false)
  const now = today()
  const monday = weekStart(now)

  return (
    <section aria-label="Streak" className="grid gap-5 rounded-3xl bg-surface p-5">
      <div className="flex items-center gap-4">
        <Icon name="flame" className={`size-16 ${streaks.weeks > 0 ? 'text-streak' : 'text-line'}`} />
        <p className="flex items-center gap-3">
          <span className="type-digits text-7xl">{streaks.weeks}</span>
          <span className="text-xl leading-tight font-bold">
            {streaks.weeks === 1 ? 'week' : 'weeks'}
            <br />
            in a row
          </span>
        </p>
      </div>

      <ol className="grid grid-cols-7 gap-1.5">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((name, i) => {
          const date = addDays(monday, i)
          const active = streaks.activeDays.has(date)
          return (
            <li key={name} className="grid justify-items-center gap-1.5">
              <span
                className={`grid aspect-square w-full max-w-12 place-items-center rounded-full ${
                  active ? 'bg-work' : 'bg-raised'
                } ${date === now ? 'outline-3 outline-offset-2 outline-ink' : ''}`}
              >
                {active && <Icon name="check" className="size-6" />}
                <span className="sr-only">{active ? 'Active' : 'Not active'}</span>
              </span>
              <span className={`text-sm ${date === now ? 'font-bold' : 'text-muted'}`}>{name}</span>
            </li>
          )
        })}
      </ol>

      <div className="flex items-center justify-between gap-3">
        <p className="text-lg leading-snug">{describeWeek(streaks)}</p>
        <button
          type="button"
          aria-expanded={editing}
          onClick={() => setEditing(!editing)}
          className="h-14 shrink-0 rounded-xl bg-raised px-4 text-base font-bold"
        >
          {editing ? 'Close' : 'Change goal'}
        </button>
      </div>
      {editing && (
        <div className="grid gap-2">
          <p className="text-lg font-semibold">Active days per week</p>
          <Choices
            label="Active days per week"
            options={GOALS}
            value={String(streaks.goal)}
            onChange={(goal) => onGoalChange(Number(goal))}
            className="grid-cols-7"
          />
          <p className="text-base text-muted">
            Applies from this week. Rest days don’t break the streak as long as the week meets the goal.
          </p>
        </div>
      )}
    </section>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col-reverse justify-end gap-2 rounded-2xl bg-surface p-4">
      <dt className="text-base leading-tight text-muted">{label}</dt>
      <dd className="type-digits text-4xl">{value}</dd>
    </div>
  )
}

function BadgeCard({ badge }: { badge: Badge }) {
  const { label, value, level, next, progress } = badge
  return (
    <li className="grid content-start gap-3 rounded-2xl bg-surface p-4">
      <div className="flex items-center gap-2">
        <Icon name="badge" className={`size-9 ${level > 0 ? 'text-streak' : 'text-line'}`} />
        <span className="text-base font-bold">{level > 0 ? `Level ${level}` : 'Not yet'}</span>
      </div>
      <p className="text-lg leading-tight font-bold">{label}</p>
      <div>
        <div aria-hidden="true" className="h-2.5 overflow-hidden rounded-full bg-raised">
          <div className="h-full rounded-full bg-streak" style={{ width: `${progress * 100}%` }} />
        </div>
        <p className="mt-2 text-base text-muted">{next ? `${value} of ${next}` : `${value}, top level`}</p>
      </div>
    </li>
  )
}

interface DayCardProps {
  day: DayRecord
  onOpen: (sessionId: string) => void
  onOpenPain: (entry: PainEntry) => void
  onOpenLog: () => void
}

function DayCard({ day, onOpen, onOpenPain, onOpenLog }: DayCardProps) {
  return (
    <section className="overflow-hidden rounded-3xl bg-surface">
      <h3 className="px-5 pt-4 text-base text-muted">{formatDate(day.date)}</h3>
      {day.exercises.length > 0 && (
        <button
          type="button"
          onClick={onOpenLog}
          className="flex w-full items-center gap-3 px-5 pt-1 pb-4 text-left focus-visible:-outline-offset-4"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-bold wrap-break-word">{day.title || 'Logged workout'}</span>
            <span className="line-clamp-2 text-base">{day.exercises.join(', ')}</span>
            <span className="block text-base text-muted">{describeRating(day.logRating)}</span>
          </span>
          <Icon name="edit" className="size-5" />
        </button>
      )}
      {day.sessions.map((session) => (
        <SessionRow key={session.id} session={session} onOpen={() => onOpen(session.id)} />
      ))}
      {day.pain.map((entry) => (
        <PainRow key={entry.id} entry={entry} dayBefore={day.dayBefore} onOpen={() => onOpenPain(entry)} />
      ))}
    </section>
  )
}

function SessionRow({ session, onOpen }: { session: Session; onOpen: () => void }) {
  const minutes = Math.max(1, Math.round(session.seconds / 60))
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-center gap-3 px-5 pt-1 pb-4 text-left focus-visible:-outline-offset-4"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-bold wrap-break-word">{session.title || 'Timer'}</span>
        <span className="block text-base">
          {minutes} min{session.finished ? '' : ', ended early'}
        </span>
        <span className="block text-base text-muted">
          {describeRating(session) || 'Tap to rate effort and pain'}
        </span>
      </span>
      <Icon name="edit" className="size-5" />
    </button>
  )
}

interface PainRowProps {
  entry: PainEntry
  dayBefore: string
  onOpen: () => void
}

function PainRow({ entry, dayBefore, onOpen }: PainRowProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-center gap-3 px-5 pt-1 pb-4 text-left focus-visible:-outline-offset-4"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-bold wrap-break-word">{describePain(entry)}</span>
        {entry.note && (
          <span className="block text-base wrap-break-word whitespace-pre-line">{entry.note}</span>
        )}
        {dayBefore && (
          <span className="line-clamp-2 text-base text-muted">Day before: {dayBefore}</span>
        )}
      </span>
      <Icon name="edit" className="size-5" />
    </button>
  )
}

interface PainLogProps {
  days: DayRecord[]
  onAdd: () => void
  onOpen: (entry: PainEntry) => void
}

/** Every pain entry, newest first, without the workouts. */
function PainLog({ days, onAdd, onOpen }: PainLogProps) {
  const [shown, setShown] = useState(PAGE)
  const painDays = days.filter((day) => day.pain.length > 0)
  const count = painDays.reduce((sum, day) => sum + day.pain.length, 0)
  return (
    <>
      <LogPainButton onClick={onAdd} />
      <h2 className="mt-4 text-xl font-bold">
        {count === 0 ? 'No pain entries yet' : count === 1 ? '1 pain entry' : `${count} pain entries`}
      </h2>
      {count === 0 && (
        <p className="text-lg text-muted">
          Log one with the button above. If you have past records in a file, bring them in from the Log tab
          with “Import, sync”.
        </p>
      )}
      {painDays.slice(0, shown).map((day) => (
        <section key={day.date} className="shrink-0 overflow-hidden rounded-3xl bg-surface">
          <h3 className="px-5 pt-4 text-base text-muted">{formatDate(day.date)}</h3>
          {day.pain.map((entry) => (
            <PainRow key={entry.id} entry={entry} dayBefore={day.dayBefore} onOpen={() => onOpen(entry)} />
          ))}
        </section>
      ))}
      {painDays.length > shown && (
        <button
          type="button"
          onClick={() => setShown(shown + PAGE)}
          className="flex h-16 shrink-0 items-center justify-center rounded-2xl bg-raised text-lg font-bold"
        >
          Show older
        </button>
      )}
    </>
  )
}

function LogPainButton({ onClick }: { onClick: () => void }) {
  return (
    <>
      <button
        type="button"
        onClick={onClick}
        className="flex h-16 shrink-0 items-center justify-center gap-3 rounded-2xl bg-work text-lg font-bold"
      >
        <Icon name="plus" /> Log pain or soreness
      </button>
      <p className="text-base text-muted">
        For any day, also rest days. It doesn’t count towards your streak and isn’t copied to a Google
        Sheet.
      </p>
    </>
  )
}
