import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Choices } from '../../components/Choices'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { today } from '../../lib/date'
import { newId } from '../../lib/id'
import { levelName, MAX_AREA, MAX_PAIN_NOTE, MAX_SCORE, TIMES, type PainEntry } from './pain'

interface PainDialogProps {
  /** The entry to change, or null for a new one. */
  entry: PainEntry | null
  /** Areas noted before, to choose from. */
  areas: string[]
  onSave: (entry: PainEntry) => void
  onDelete: (id: string) => void
  onClose: () => void
}

const SCORES = Array.from({ length: MAX_SCORE + 1 }, (_, score) => score)
const field = 'w-full rounded-xl bg-canvas px-4 text-lg placeholder:text-muted'

/** Adds or changes an entry. Render it to open it. Android's back button cancels. */
export function PainDialog({ entry, areas, onSave, onDelete, onClose }: PainDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const [askDelete, setAskDelete] = useState(false)
  const [area, setArea] = useState(entry?.area ?? areas[0] ?? '')
  // Not filled in for a new entry, so a score is never saved by accident.
  const [score, setScore] = useState(entry?.score)
  const [date, setDate] = useState(entry?.date ?? today())
  const [time, setTime] = useState(entry?.time ?? '')
  const [note, setNote] = useState(entry?.note ?? '')
  const canSave = area.trim() !== '' && score !== undefined && date >= '2000-01-01' && date <= today()

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [askDelete])

  if (askDelete && entry) {
    return (
      <ConfirmDialog
        title="Delete this entry?"
        body="It is removed from this phone."
        confirmLabel="Delete"
        cancelLabel="Keep it"
        onCancel={() => setAskDelete(false)}
        onConfirm={() => onDelete(entry.id)}
      />
    )
  }
  const title = entry ? 'Change entry' : 'Log pain or soreness'
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      className="m-auto w-[min(30rem,calc(100vw-1.5rem))] rounded-3xl bg-surface p-5 text-ink"
    >
      <h2 className="type-wide mb-4 text-2xl">{title}</h2>
      <form
        className="grid grid-cols-1 gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          if (!canSave) return
          onSave({ id: entry?.id ?? newId(), date, time, area: area.trim(), score, note: note.trim() })
        }}
      >
        <Field label="Where" htmlFor="pain-area">
          {areas.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {areas.slice(0, 6).map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={name === area}
                  onClick={() => setArea(name)}
                  className="min-h-12 max-w-full rounded-xl bg-raised px-4 text-base font-bold wrap-break-word aria-pressed:bg-ink aria-pressed:text-canvas"
                >
                  {name}
                </button>
              ))}
            </div>
          )}
          <input
            id="pain-area"
            type="text"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder="Left shoulder, lower back"
            autoCapitalize="sentences"
            autoComplete="off"
            enterKeyHint="done"
            maxLength={MAX_AREA}
            className={`h-14 ${field}`}
          />
        </Field>

        <div role="group" aria-label="Pain from 0 to 10" className="grid gap-2">
          <p aria-live="polite" className="text-lg font-semibold">
            {score === undefined ? 'How bad, 0 to 10' : `${score} out of 10: ${levelName(score).toLowerCase()}`}
          </p>
          <div className="grid grid-cols-6 gap-1.5">
            {SCORES.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={value === score}
                aria-label={`${value}, ${levelName(value).toLowerCase()}`}
                onClick={() => setScore(value)}
                className="min-h-14 rounded-xl bg-raised text-xl font-bold aria-pressed:bg-ink aria-pressed:text-canvas"
              >
                {value}
              </button>
            ))}
          </div>
          <p className="text-base text-muted">0 none, 1–3 mild, 4–6 moderate, 7–10 severe</p>
        </div>

        <Field label="Date" htmlFor="pain-date">
          <input
            id="pain-date"
            type="date"
            max={today()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={`h-14 scheme-dark ${field}`}
          />
        </Field>

        <div className="grid gap-2">
          <p className="text-lg font-semibold">Time of day</p>
          <Choices
            label="Time of day"
            options={TIMES}
            value={time}
            onChange={setTime}
            className="grid-cols-3"
          />
        </div>

        <Field label="Note (optional)" htmlFor="pain-note">
          <textarea
            id="pain-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What you did, what hurt, what helped"
            rows={3}
            maxLength={MAX_PAIN_NOTE}
            className={`py-3 ${field}`}
          />
        </Field>

        <div className="grid gap-3">
          <button
            type="submit"
            disabled={!canSave}
            className="h-16 rounded-2xl bg-work text-xl font-bold disabled:opacity-35"
          >
            Save
          </button>
          <button type="button" onClick={onClose} className="h-14 rounded-2xl bg-raised text-lg font-bold">
            Cancel
          </button>
          {entry && (
            <button
              type="button"
              onClick={() => setAskDelete(true)}
              className="h-14 rounded-2xl bg-raised text-lg font-bold text-danger"
            >
              Delete entry
            </button>
          )}
        </div>
      </form>
    </dialog>
  )
}

interface FieldProps {
  label: string
  htmlFor: string
  children: ReactNode
}

function Field({ label, htmlFor, children }: FieldProps) {
  return (
    <div className="grid grid-cols-1 gap-2">
      <label htmlFor={htmlFor} className="text-lg font-semibold">
        {label}
      </label>
      {children}
    </div>
  )
}
