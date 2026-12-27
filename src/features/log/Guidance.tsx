import { useState } from 'react'
import { Icon } from '../../components/Icon'
import { bigButton } from './components'
import { guidanceLines } from './guidanceLines'
import { MAX_GUIDANCE } from './log'

interface GuidanceProps {
  value: string
  onChange: (guidance: string) => void
}

export function GuidanceInput({ value, onChange }: GuidanceProps) {
  return (
    <label className="grid grid-cols-1 gap-2 text-lg font-semibold">
      Guidance (optional)
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={'How to avoid injury, such as:\n#1 Unshrug shoulders\n#2 Tuck in elbows\nYou can paste a video link too'}
        rows={8}
        maxLength={MAX_GUIDANCE}
        className="w-full rounded-2xl bg-surface p-4 text-lg font-normal placeholder:text-muted"
      />
    </label>
  )
}

export function GuidanceText({ value }: { value: string }) {
  return (
    <ul className="grid grid-cols-1 gap-2 text-lg leading-snug">
      {guidanceLines(value).map((line, i) => (
        <li key={i} className="min-w-0 wrap-break-word">
          {'url' in line ? (
            <a
              href={line.url}
              target="_blank"
              rel="noreferrer"
              className="flex min-h-14 items-center gap-3 rounded-xl bg-raised px-4 font-bold"
            >
              <Icon name="play" className="size-5" />
              <span className="min-w-0 wrap-break-word">{line.label}</span>
            </a>
          ) : (
            line.text
          )}
        </li>
      ))}
    </ul>
  )
}

/** Guidance while logging. It can be changed here, so values set for the next set aren't lost. */
export function GuidanceSection({ value, startOpen, onChange }: GuidanceProps & { startOpen: boolean }) {
  const [isOpen, setIsOpen] = useState(startOpen)
  const [isEditing, setIsEditing] = useState(false)

  if (isEditing) {
    return (
      <section className="grid grid-cols-1 gap-3">
        <GuidanceInput value={value} onChange={onChange} />
        <button
          type="button"
          onClick={() => {
            setIsEditing(false)
            setIsOpen(true)
          }}
          className={`${bigButton} bg-raised`}
        >
          Done
        </button>
      </section>
    )
  }

  if (!value.trim()) {
    return (
      <button type="button" onClick={() => setIsEditing(true)} className={`${bigButton} bg-raised`}>
        <Icon name="plus" /> Add guidance
      </button>
    )
  }

  return (
    <section className="rounded-3xl bg-surface p-4">
      <div className="flex items-center gap-2">
        <h2 className="flex-1">
          <button
            type="button"
            aria-expanded={isOpen}
            onClick={() => setIsOpen(!isOpen)}
            className="flex min-h-12 w-full items-center gap-3 text-left text-lg font-semibold"
          >
            <Icon name={isOpen ? 'minus' : 'plus'} className="size-5" /> Guidance
          </button>
        </h2>
        <button
          type="button"
          aria-label="Edit guidance"
          onClick={() => setIsEditing(true)}
          className="grid size-12 shrink-0 place-items-center rounded-xl bg-raised"
        >
          <Icon name="edit" className="size-5" />
        </button>
      </div>
      {isOpen && (
        <div className="mt-2">
          <GuidanceText value={value} />
        </div>
      )}
    </section>
  )
}
