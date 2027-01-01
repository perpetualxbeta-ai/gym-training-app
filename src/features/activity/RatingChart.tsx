import { useLayoutEffect, useRef, useState } from 'react'
import { Icon } from '../../components/Icon'
import { addDays, formatDate, formatShortDate, today } from '../../lib/date'
import type { DayRecord } from './activity'
import { describePain, MAX_SCORE } from './pain'
import { describeRating, EFFORTS } from './rating'

/**
 * Column widths in pixels, the height of each chart in rem, and how many columns share one date.
 * The first shows about four weeks on a phone.
 */
const ZOOMS = [
  { width: 8, height: 5, every: 7 },
  { width: 20, height: 5, every: 3 },
  { width: 48, height: 9, every: 1 },
]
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

const describeDay = (day?: DayRecord) => (day ? describeRating(day.rating) : 'No effort or pain recorded')

/**
 * Effort above and pain below, one column per calendar day, oldest first. `days` are the rated ones,
 * and the days between them stay empty, so it shows how often there was pain. It scrolls sideways and
 * zooms. Tapping a column spells out that day. Each has its own scale, so they are two charts and not
 * one with two axes.
 */
export function RatingChart({ days }: { days: DayRecord[] }) {
  const [picked, setPicked] = useState<string | null>(null)
  const [zoom, setZoom] = useState(0)
  const { width, height, every } = ZOOMS[zoom]
  const gridTemplateRows = `${height}rem ${height}rem 1.25rem`
  const scroller = useRef<HTMLDivElement>(null)
  const selected = useRef<HTMLButtonElement>(null)
  const opened = useRef(false)

  const records = new Map(days.map((day) => [day.date, day]))
  const dates = calendar(days[0].date)
  const date = picked && dates.includes(picked) ? picked : days[days.length - 1].date
  const current = records.get(date)

  // Opens at today, or further back if the latest record is, and then keeps the chosen day in view.
  useLayoutEffect(() => {
    const box = scroller.current
    const column = selected.current
    if (!box || !column) return
    box.scrollLeft = opened.current
      ? column.offsetLeft - (box.clientWidth - column.offsetWidth) / 2
      : Math.min(box.scrollWidth - box.clientWidth, column.offsetLeft)
    opened.current = true
  }, [zoom])

  return (
    <div className="grid grid-cols-1 gap-3 rounded-3xl bg-surface p-4">
      <p aria-live="polite" className="text-lg leading-snug">
        <span className="block text-base text-muted">{formatDate(date)}</span>
        <span className="block font-bold">{describeDay(current)}</span>
        {current?.pain.map((entry) => (
          <span key={entry.id} className="block text-base wrap-break-word">
            {describePain(entry)}
          </span>
        ))}
        {current?.dayBefore && (
          <span className="line-clamp-2 text-base text-muted">Day before: {current.dayBefore}</span>
        )}
      </p>
      <div className="flex gap-3">
        <div aria-hidden="true" style={{ gridTemplateRows }} className="grid gap-3 text-sm text-muted">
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
                onPointerEnter={(e) => e.pointerType === 'mouse' && setPicked(d)}
                style={{ width, gridTemplateRows }}
                className="grid shrink-0 grid-cols-1 gap-3 rounded-t-lg aria-pressed:bg-raised focus-visible:-outline-offset-3"
              >
                <Bar value={day?.rating.effort} top={EFFORTS.length} className="bg-work" />
                <Bar value={day?.painScore} top={MAX_SCORE} className="bg-streak" />
                <span className="flex justify-end text-xs whitespace-nowrap text-muted">
                  {(dates.length - 1 - i) % every === 0 && formatShortDate(d)}
                </span>
              </button>
            )
          })}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <ZoomButton label="Zoom out" icon="minus" disabled={zoom === 0} onClick={() => setZoom(zoom - 1)} />
        <ZoomButton label="Zoom in" icon="plus" disabled={zoom === ZOOMS.length - 1} onClick={() => setZoom(zoom + 1)} />
      </div>
      <p className="text-base text-muted">
        Every day has its place. An empty space means you didn’t record it, and a thin line at the bottom
        means no pain. Swipe sideways for older days.
      </p>
      <p className="text-base text-muted">
        The highest of each day: effort up to “all out”, pain up to 10. A mild, moderate or severe workout
        rating is drawn as 2, 5 or 8.5. Tap a day to read it.
      </p>
    </div>
  )
}

interface ZoomButtonProps {
  label: string
  icon: 'plus' | 'minus'
  disabled: boolean
  onClick: () => void
}

function ZoomButton({ label, icon, disabled, onClick }: ZoomButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex h-14 items-center justify-center gap-2 rounded-xl bg-raised text-base font-bold disabled:opacity-35"
    >
      <Icon name={icon} /> {label}
    </button>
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
