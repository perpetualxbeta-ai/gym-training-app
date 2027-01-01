import { useState } from 'react'
import { formatDate } from '../../lib/date'
import type { DayRecord } from './activity'
import { describePain, MAX_SCORE } from './pain'
import { describeRating, EFFORTS } from './rating'

/**
 * Effort above and pain below, one column per rated day, oldest first. Tapping a column spells out
 * that day. Each has its own scale, so they are two charts and not one with two axes.
 */
export function RatingChart({ days }: { days: DayRecord[] }) {
  const [picked, setPicked] = useState<string | null>(null)
  const current = days.find((day) => day.date === picked) ?? days[days.length - 1]

  return (
    <div className="grid gap-3 rounded-3xl bg-surface p-4">
      <p aria-live="polite" className="text-lg leading-snug">
        <span className="block text-base text-muted">{formatDate(current.date)}</span>
        <span className="block font-bold">{describeRating(current.rating)}</span>
        {current.pain.map((entry) => (
          <span key={entry.id} className="block text-base wrap-break-word">
            {describePain(entry)}
          </span>
        ))}
        {current.dayBefore && (
          <span className="line-clamp-2 text-base text-muted">Day before: {current.dayBefore}</span>
        )}
      </p>
      <div className="flex gap-3">
        <div aria-hidden="true" className="grid grid-rows-[5rem_3rem] gap-3 text-sm text-muted">
          <span className="self-end">Effort</span>
          <span className="self-end">Pain</span>
        </div>
        <div className="flex flex-1 gap-0.5">
          {days.map((day) => (
            <button
              key={day.date}
              type="button"
              aria-label={`${formatDate(day.date)}. ${describeRating(day.rating)}`}
              aria-pressed={day === current}
              onClick={() => setPicked(day.date)}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setPicked(day.date)}
              className="grid max-w-10 min-w-0 flex-1 grid-rows-[5rem_3rem] gap-3 rounded-lg px-0.5 aria-pressed:bg-raised"
            >
              <Bar value={day.rating.effort} top={EFFORTS.length} className="bg-work" />
              <Bar value={day.painScore} top={MAX_SCORE} className="bg-streak" />
            </button>
          ))}
        </div>
      </div>
      <p className="text-base text-muted">
        The highest of each day: effort up to “all out”, pain up to 10. A mild, moderate or severe workout
        rating is drawn as 2, 5 or 8.5. Tap a day to read it.
      </p>
    </div>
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
