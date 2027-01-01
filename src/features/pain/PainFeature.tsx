import { useState } from 'react'
import { AppNotices } from '../../components/AppNotices'
import { Icon } from '../../components/Icon'
import { formatDate } from '../../lib/date'
import { useStoredState } from '../../lib/storage'
import { PainChart } from './PainChart'
import { PainDialog } from './PainDialog'
import {
  areasOf,
  inArea,
  levelName,
  PAIN_KEY,
  parsePain,
  removePain,
  savePain,
  TIMES,
  type PainEntry,
} from './pain'

const PAGE = 20
const CHART_ENTRIES = 14

/** Pain and soreness by part of the body, apart from the workout log. It is never sent anywhere. */
export function PainFeature() {
  const [entries, saveEntries] = useStoredState(PAIN_KEY, parsePain)
  const [saveFailed, setSaveFailed] = useState(false)
  const [area, setArea] = useState<string | null>(null)
  const [shown, setShown] = useState(PAGE)
  const [open, setOpen] = useState<PainEntry | 'new' | null>(null)

  const areas = areasOf(entries)
  // An area can disappear when its last entry is changed or deleted.
  const current = areas.find((a) => a === area) ?? areas[0]
  const visible = current === undefined ? [] : inArea(entries, current)

  const store = (next: PainEntry[]) => {
    setSaveFailed(!saveEntries(next))
    setOpen(null)
  }

  return (
    <main className="safe-top mx-auto flex min-h-dvh max-w-xl flex-col gap-4 px-4 pb-6">
      <h1 className="type-wide pt-2 text-3xl">Pain and soreness</h1>
      <AppNotices updateOnOpen />
      {saveFailed && (
        <p role="alert" className="rounded-2xl bg-surface p-4 text-base text-danger">
          Your last change wasn’t saved because the browser’s storage is full or blocked.
        </p>
      )}
      <button
        type="button"
        onClick={() => setOpen('new')}
        className="flex h-20 shrink-0 items-center justify-center gap-3 rounded-3xl bg-work text-xl font-bold"
      >
        <Icon name="plus" /> Log pain or soreness
      </button>

      {areas.length === 0 && (
        <p className="text-lg text-muted">
          Nothing logged yet. Entries stay on this phone and in the backups you download, and aren’t
          copied to a Google Sheet.
        </p>
      )}
      {areas.length > 1 && (
        <div role="group" aria-label="Show" className="flex flex-wrap gap-1.5">
          {areas.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={name === current}
              onClick={() => {
                setArea(name)
                setShown(PAGE)
              }}
              className="min-h-12 max-w-full rounded-xl bg-raised px-4 text-base font-bold wrap-break-word aria-pressed:bg-ink aria-pressed:text-canvas"
            >
              {name}
            </button>
          ))}
        </div>
      )}
      {current !== undefined && (
        <>
          <h2 className="mt-2 text-xl font-bold wrap-break-word">{current}</h2>
          <PainChart key={current} entries={visible.slice(0, CHART_ENTRIES).reverse()} />
        </>
      )}
      {visible.slice(0, shown).map((entry) => (
        <EntryCard key={entry.id} entry={entry} onOpen={() => setOpen(entry)} />
      ))}
      {visible.length > shown && (
        <button
          type="button"
          onClick={() => setShown(shown + PAGE)}
          className="flex h-16 shrink-0 items-center justify-center rounded-2xl bg-raised text-lg font-bold"
        >
          Show older
        </button>
      )}

      {open && (
        <PainDialog
          entry={open === 'new' ? null : open}
          areas={open === 'new' && current !== undefined ? [current, ...areas.filter((a) => a !== current)] : areas}
          onSave={(entry) => {
            setArea(entry.area)
            store(savePain(entries, entry))
          }}
          onDelete={(id) => store(removePain(entries, id))}
          onClose={() => setOpen(null)}
        />
      )}
    </main>
  )
}

function EntryCard({ entry, onOpen }: { entry: PainEntry; onOpen: () => void }) {
  const time = entry.time && TIMES.find((t) => t.id === entry.time)?.label
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex items-center gap-4 rounded-3xl bg-surface p-5 text-left"
    >
      <span className="type-digits w-12 shrink-0 text-center text-5xl">{entry.score}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-base text-muted">
          {[formatDate(entry.date), time].filter(Boolean).join(' · ')}
        </span>
        <span className="block text-lg font-bold">{levelName(entry.score)}</span>
        {entry.note && <span className="block text-base wrap-break-word whitespace-pre-line">{entry.note}</span>}
      </span>
      <Icon name="edit" className="size-5" />
    </button>
  )
}
