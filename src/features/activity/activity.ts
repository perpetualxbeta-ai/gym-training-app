import { addDays, today, weekStart } from '../../lib/date'
import { newId } from '../../lib/id'
import type { Log } from '../log/types'
import { levelOf, worstScore, type PainEntry } from './pain'
import { hasRating, highest, parseRating, type Rating } from './rating'

export const ACTIVITY_KEY = 'gym.activity.v1'

/** Timers used for less than this aren't recorded, so trying one out doesn't earn a streak. */
export const MIN_SESSION_MS = 60_000
export const DEFAULT_GOAL = 3

const MAX_TITLE = 80

/** One use of a timer or corrective routine. */
export interface Session extends Rating {
  id: string
  date: string
  title: string
  seconds: number
  /** False if it was ended early. */
  finished: boolean
}

/** Active days wanted per week, from one week until the next goal. */
export interface Goal {
  /** The Monday it starts on. */
  week: string
  days: number
}

/** What the workout log doesn't hold. Streaks and badges are worked out from both. */
export interface Activity {
  /** Newest first. */
  sessions: Session[]
  /** Oldest first. Earlier goals are kept, so a new one doesn't rewrite past weeks. */
  goals: Goal[]
}

/* Changing. Each returns a new activity. */

export const makeSession = (title: string, elapsedMs: number, finished: boolean): Session => ({
  id: newId(),
  date: today(),
  title: title.slice(0, MAX_TITLE),
  seconds: Math.round(elapsedMs / 1000),
  finished,
})

export const addSession = (activity: Activity, session: Session): Activity => ({
  ...activity,
  sessions: [session, ...activity.sessions],
})

export const rateSession = (activity: Activity, id: string, rating: Rating): Activity => ({
  ...activity,
  sessions: activity.sessions.map((s) => (s.id === id ? { ...s, ...rating } : s)),
})

export const removeSession = (activity: Activity, id: string): Activity => ({
  ...activity,
  sessions: activity.sessions.filter((s) => s.id !== id),
})

/** Applies from this week on. */
export function setGoal(activity: Activity, days: number): Activity {
  const week = weekStart(today())
  return {
    ...activity,
    goals: [...activity.goals.filter((g) => g.week < week), { week, days }],
  }
}

/** Adds what a backup has and this phone lacks. */
export function mergeActivity(current: Activity, incoming: Activity): Activity {
  const known = new Set(current.sessions.map((s) => s.id))
  const added = incoming.sessions.filter((s) => !known.has(s.id))
  return {
    sessions: [...current.sessions, ...added].sort((a, b) => b.date.localeCompare(a.date)),
    goals: current.goals.length > 0 ? current.goals : incoming.goals,
  }
}

/* Streaks */

export interface Streaks {
  /** Weeks in a row that met the goal. This week counts once it does, and can't break it before. */
  weeks: number
  bestWeeks: number
  /** Active days in a row, up to today or yesterday. */
  days: number
  activeDays: Set<string>
  /** This week. */
  goal: number
  doneThisWeek: number
}

function goalFor(goals: Goal[], week: string) {
  return goals.findLast((g) => g.week <= week)?.days ?? DEFAULT_GOAL
}

/** Days with a timer session or a logged exercise. */
export function activeDaysOf(activity: Activity, log: Log): Set<string> {
  const dates = [
    ...activity.sessions.map((s) => s.date),
    ...log.days.filter((day) => day.entries.length > 0).map((day) => day.date),
  ]
  const now = today()
  return new Set(dates.filter((date) => date <= now))
}

export function getStreaks(activity: Activity, log: Log): Streaks {
  const activeDays = activeDaysOf(activity, log)
  const now = today()
  const thisWeek = weekStart(now)

  const perWeek = new Map<string, number>()
  for (const date of activeDays) {
    const week = weekStart(date)
    perWeek.set(week, (perWeek.get(week) ?? 0) + 1)
  }

  let weeks = 0
  let bestWeeks = 0
  const first = [...perWeek.keys()].sort()[0] ?? thisWeek
  for (let week = first; week <= thisWeek; week = addDays(week, 7)) {
    if ((perWeek.get(week) ?? 0) >= goalFor(activity.goals, week)) weeks++
    else if (week < thisWeek) weeks = 0
    bestWeeks = Math.max(bestWeeks, weeks)
  }

  let days = 0
  let date = activeDays.has(now) ? now : addDays(now, -1)
  while (activeDays.has(date)) {
    days++
    date = addDays(date, -1)
  }

  return {
    weeks,
    bestWeeks,
    days,
    activeDays,
    goal: goalFor(activity.goals, thisWeek),
    doneThisWeek: perWeek.get(thisWeek) ?? 0,
  }
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export function describeWeek({ weeks, goal, doneThisWeek }: Streaks): string {
  const left = goal - doneThisWeek
  if (left <= 0) return `Goal met: ${plural(doneThisWeek, 'active day')} this week`
  const sofar = `${doneThisWeek} of ${plural(goal, 'day')} this week`
  return weeks > 0 ? `${sofar}. ${left} more to keep it going` : `${sofar}. ${left} more to start a streak`
}

/* Badges */

export interface Badge {
  id: string
  label: string
  value: number
  /** How many of its levels have been reached. */
  level: number
  /** What the next level takes, or null at the top. */
  next: number | null
  /** 0 to 1, towards the next level. */
  progress: number
}

export function getBadges(activity: Activity, log: Log): Badge[] {
  const { activeDays, bestWeeks } = getStreaks(activity, log)
  const sets = log.days.flatMap((day) => day.entries).reduce((sum, e) => sum + e.sets.length, 0)
  return [
    makeBadge('days', 'Active days', activeDays.size, [1, 5, 10, 25, 50, 100, 150, 200, 300, 500]),
    makeBadge('weeks', 'Best week streak', bestWeeks, [2, 4, 8, 12, 26, 52, 104]),
    makeBadge('timers', 'Timers finished', activity.sessions.filter((s) => s.finished).length, [
      1, 5, 10, 25, 50, 100, 250, 500,
    ]),
    makeBadge('sets', 'Sets logged', sets, [10, 50, 100, 250, 500, 1000, 2500, 5000]),
  ]
}

function makeBadge(id: string, label: string, value: number, levels: number[]): Badge {
  const level = levels.filter((l) => value >= l).length
  const next = levels[level] ?? null
  const from = levels[level - 1] ?? 0
  return { id, label, value, level, next, progress: next ? (value - from) / (next - from) : 1 }
}

/** Badges that moved up a level thanks to one session. */
export function badgesFrom(activity: Activity, log: Log, sessionId: string): Badge[] {
  const before = getBadges(removeSession(activity, sessionId), log)
  return getBadges(activity, log).filter((badge, i) => badge.level > before[i].level)
}

/* Days, for the list and the chart */

/** A day with a timer, a logged exercise or a pain entry. One with only pain isn't an active day. */
export interface DayRecord {
  date: string
  /** Logged by itself, on any day. */
  pain: PainEntry[]
  /** What was done the day before, if this day has pain entries. Soreness often comes a day late. */
  dayBefore: string
  /** 0 to 10, for the chart. */
  painScore?: number
  sessions: Session[]
  /** From the workout log. */
  title: string
  exercises: string[]
  /** The highest of the exercises logged that day. */
  logRating: Rating
  /** The highest of everything that day. */
  rating: Rating
}

/** Newest first. */
export function getDays(activity: Activity, log: Log, pain: PainEntry[]): DayRecord[] {
  const now = today()
  const names = new Map(log.exercises.map((e) => [e.id, e.name]))
  const logged = new Map(log.days.map((day) => [day.date, day]))
  const workoutOn = (date: string) => {
    const day = logged.get(date)
    const exercises = day?.entries.flatMap((e) => names.get(e.exerciseId) ?? []) ?? []
    const timers = activity.sessions.filter((s) => s.date === date).map((s) => s.title || 'Timer')
    const workout = [day?.title, exercises.join(', ')].filter(Boolean).join(': ')
    return [exercises.length > 0 ? workout : '', ...timers].filter(Boolean).join(', ')
  }
  const painDates = pain.map((e) => e.date).filter((date) => date <= now)
  return [...new Set([...activeDaysOf(activity, log), ...painDates])]
    .sort((a, b) => b.localeCompare(a))
    .map((date) => {
      const day = logged.get(date)
      const entries = day?.entries ?? []
      const timers = activity.sessions.filter((s) => s.date === date)
      const pains = pain.filter((e) => e.date === date)
      const rating = highest([...entries, ...timers])
      return {
        date,
        pain: pains,
        dayBefore: pains.length > 0 ? workoutOn(addDays(date, -1)) : '',
        painScore: worstScore(pains, rating.pain),
        sessions: timers,
        title: day?.title ?? '',
        exercises: entries.flatMap((e) => names.get(e.exerciseId) ?? []),
        logRating: highest(entries),
        rating: highest([rating, ...pains.map((e) => ({ pain: levelOf(e.score) }))]),
      }
    })
}

export const isRated = (day: DayRecord) => hasRating(day.rating)

/* Parsing of stored data and backups: never trust it to match the current shape. */

type Loose = Record<string, unknown>
const isObject = (v: unknown): v is Loose => typeof v === 'object' && v !== null
const list = (v: unknown): Loose[] => (Array.isArray(v) ? v.filter(isObject) : [])
const isDate = (v: unknown): v is string =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))

export function parseActivity(raw: unknown): Activity {
  const stored = isObject(raw) ? raw : {}
  const ids = new Set<string>()
  const sessions = list(stored.sessions).flatMap((item): Session[] => {
    const { id, date, title, seconds, finished } = item
    if (typeof id !== 'string' || ids.has(id) || !isDate(date)) return []
    ids.add(id)
    return [
      {
        id,
        date,
        title: typeof title === 'string' ? title.slice(0, MAX_TITLE) : '',
        seconds: typeof seconds === 'number' && seconds > 0 ? Math.round(seconds) : 0,
        finished: finished === true,
        ...parseRating(item),
      },
    ]
  })
  const goals = list(stored.goals)
    .flatMap(({ week, days }): Goal[] =>
      isDate(week) && Number.isInteger(days) && Number(days) >= 1 && Number(days) <= 7
        ? [{ week, days: Number(days) }]
        : [],
    )
    .sort((a, b) => a.week.localeCompare(b.week))
  return { sessions: sessions.sort((a, b) => b.date.localeCompare(a.date)), goals }
}
