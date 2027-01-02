import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { addDays, formatDate, formatShortDate, today } from '../../lib/date'
import type { DayRecord } from './activity'
import { MAX_SCORE } from './pain'
import { describeRating, EFFORTS } from './rating'

/** How many columns share one date. */
const DATE_EVERY = 3
/** Older days stay in the history list. */
const MAX_DAYS = 366

/** Every date from the first record up to today, also those without one. */
function calendar(first: string): string[] {
  const dates: string[] = []
  for (let date = today(); date >= first && dates.length < MAX_DAYS; date = addDays(date, -1)) {
    dates.unshift(date)
  }
  return dates
}

interface RatingChartProps {
  days: DayRecord[]
  /** What was recorded on the chosen date. */
  renderDay: (date: string) => ReactNode
}

const describeDay = (day?: DayRecord) => (day ? describeRating(day.rating) : 'No effort or pain recorded')

/**
 * Effort above and pain below, one column per calendar day, oldest first. `days` are the rated ones,
 * and the days between them stay empty, so it shows how often there was pain. It scrolls
 * sideways. Tapping a column shows that day below the chart. Each has its own scale, so they are two charts and not
 * one with two axes.
 */
export function RatingChart({ days, renderDay }: RatingChartProps) {
  const [picked, setPicked] = useState<string | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const selected = useRef<HTMLButtonElement>(null)

  const records = new Map(days.map((day) => [day.date, day]))
  const dates = calendar(days[0].date)
  const date = picked && dates.includes(picked) ? picked : days[days.length - 1].date

  // Opens at today, or further back if the latest record is.
  useLayoutEffect(() => {
    const box = scroller.current
    const column = selected.current
    if (box && column) box.scrollLeft = Math.min(box.scrollWidth - box.clientWidth, column.offsetLeft)
  }, [])

  return (
    <>
      <div className="grid grid-cols-1 gap-3 rounded-3xl bg-surface p-4">
        <p className="text-lg font-semibold">Tap a bar to see the entry</p>
        <div className="flex gap-3">
          <div aria-hidden="true" className="grid grid-rows-[5rem_5rem_1.25rem] gap-3 text-sm text-muted">
            <span className="self-end">Effort</span>
            <span className="self-end">Pain</span>
          </div>
          <div ref={scroller} className="relative flex min-w-0 flex-1 gap-0.5 overflow-x-auto overscroll-x-contain">
            {dates.map((d, i) => {
              const day = records.get(d)
              return (
                <button
                  key={d}
                  ref={d === date ? selected : undefined}
                  type="button"
                  tabIndex={day ? undefined : -1}
                  aria-label={`${formatDate(d)}. ${describeDay(day)}`}
                  aria-pressed={d === date}
                  onClick={() => setPicked(d)}
                  className="grid w-6 shrink-0 grid-cols-1 grid-rows-[5rem_5rem_1.25rem] gap-3 rounded-t-lg aria-pressed:bg-raised focus-visible:-outline-offset-3"
                >
                  <Bar value={day?.rating.effort} top={EFFORTS.length} className="bg-work" />
                  <Bar value={day?.painScore} top={MAX_SCORE} className="bg-streak" />
                  <span className="flex justify-end text-xs whitespace-nowrap text-muted">
                    {(dates.length - 1 - i) % DATE_EVERY === 0 && formatShortDate(d)}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
      <div aria-live="polite">{renderDay(date)}</div>
      <p className="text-base text-muted">
        Every day has its place. An empty space means you didn’t record it, and a thin line at the bottom
        means no pain. Swipe sideways for older days.
      </p>
      <p className="text-base text-muted">
        The highest of each day: effort up to “all out”, pain up to 10. A mild, moderate or severe workout
        rating is drawn as 2, 5 or 8.5.
      </p>
    </>
  )
}

/** Nothing for "not rated". A thin line for zero, which is a rating: no pain. */
function Bar({ value, top, className }: { value?: number; top: number; className: string }) {
  return (
    <span className="flex items-end border-b border-line">
      {value !== undefined && (
        <span
          className={`w-full rounded-t ${className}`}
          style={{ height: value === 0 ? '3px' : `${(value / top) * 100}%` }}
        />
      )}
    </span>
  )
}
