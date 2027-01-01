import { useState } from 'react'
import { formatDate } from '../../lib/date'
import { levelName, MAX_SCORE, type PainEntry } from './pain'

/** Where each level starts, as a share of the chart's height. */
const LEVELS = [
  { label: 'Severe', from: 7, to: 10 },
  { label: 'Moderate', from: 4, to: 7 },
  { label: 'Mild', from: 0, to: 4 },
]

/** One bar per entry, oldest first. Tapping a bar spells it out. */
export function PainChart({ entries }: { entries: PainEntry[] }) {
  const [picked, setPicked] = useState<string | null>(null)
  const current = entries.find((e) => e.id === picked) ?? entries[entries.length - 1]

  return (
    <div className="grid gap-3 rounded-3xl bg-surface p-4">
      <p aria-live="polite" className="text-lg leading-snug">
        <span className="block text-base text-muted">{formatDate(current.date)}</span>
        <span className="font-bold">
          {current.score} out of 10, {levelName(current.score).toLowerCase()}
        </span>
      </p>
      <div className="flex h-40 gap-2">
        <div aria-hidden="true" className="relative w-18 text-sm text-muted">
          {LEVELS.map(({ label, from, to }) => (
            <span
              key={label}
              className="absolute translate-y-1/2"
              style={{ bottom: `${((from + to) / 2 / MAX_SCORE) * 100}%` }}
            >
              {label}
            </span>
          ))}
        </div>
        <div className="relative flex flex-1 gap-0.5 border-b border-line">
          {LEVELS.slice(0, 2).map(({ label, from }) => (
            <span
              key={label}
              aria-hidden="true"
              className="absolute inset-x-0 border-t border-line/50"
              style={{ bottom: `${(from / MAX_SCORE) * 100}%` }}
            />
          ))}
          {entries.map((entry) => (
            <button
              key={entry.id}
              type="button"
              aria-label={`${formatDate(entry.date)}. ${entry.score} out of 10, ${levelName(entry.score).toLowerCase()}`}
              aria-pressed={entry === current}
              onClick={() => setPicked(entry.id)}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setPicked(entry.id)}
              className="relative flex max-w-10 min-w-0 flex-1 items-end rounded-t-lg px-0.5 aria-pressed:bg-raised"
            >
              <span
                className="w-full rounded-t bg-streak"
                style={{ height: entry.score === 0 ? '3px' : `${(entry.score / MAX_SCORE) * 100}%` }}
              />
            </button>
          ))}
        </div>
      </div>
      <p className="text-base text-muted">Oldest on the left. Tap a bar to read it.</p>
    </div>
  )
}
