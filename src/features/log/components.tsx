import type { ReactNode } from 'react'
import { Icon } from '../../components/Icon'
import { describeEntry, formatDate, type PastEntry } from './log'

export const textInput =
  'h-16 w-full rounded-2xl bg-surface px-5 text-xl font-semibold placeholder:font-normal placeholder:text-muted'
export const bigButton =
  'flex h-16 w-full items-center justify-center gap-3 rounded-2xl text-lg font-bold disabled:opacity-35'

interface ScreenFrameProps {
  title: string
  subtitle?: string
  onBack: () => void
  action?: ReactNode
  footer?: ReactNode
  children: ReactNode
}

export function ScreenFrame({ title, subtitle, onBack, action, footer, children }: ScreenFrameProps) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-canvas">
      <header className="safe-top mx-auto flex w-full max-w-xl items-center gap-3 px-4 pb-3">
        <button
          type="button"
          aria-label="Go back"
          onClick={onBack}
          className="grid size-14 shrink-0 place-items-center rounded-2xl bg-surface"
        >
          <Icon name="back" className="size-7" />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="type-wide line-clamp-2 text-xl leading-tight wrap-break-word">{title}</h1>
          {subtitle && <p className="text-base text-muted">{subtitle}</p>}
        </div>
        {action}
      </header>
      <main className="flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto grid max-w-xl grid-cols-1 gap-5 px-4 pt-2 pb-8">{children}</div>
      </main>
      {footer && (
        <footer className="bg-surface">
          <div className="safe-bottom mx-auto grid max-w-xl gap-3 px-4 pt-3">{footer}</div>
        </footer>
      )}
    </div>
  )
}

interface ChoicesProps<T extends string> {
  label: string
  options: { id: T; label: string }[]
  value: T
  onChange: (value: T) => void
  className: string
}

export function Choices<T extends string>(props: ChoicesProps<T>) {
  const { label, options, value, onChange, className } = props
  return (
    <div role="radiogroup" aria-label={label} className={`grid gap-1.5 ${className}`}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          role="radio"
          aria-checked={option.id === value}
          onClick={() => onChange(option.id)}
          className="min-h-12 rounded-xl bg-raised px-1 text-base font-bold text-ink aria-checked:bg-ink aria-checked:text-canvas"
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function SaveFailed() {
  return (
    <p role="alert" className="rounded-2xl bg-surface p-4 text-base text-danger">
      Your last change wasn’t saved because the browser’s storage is full or blocked. Free up space
      or leave incognito mode, then try again.
    </p>
  )
}

export function HistoryList({ history }: { history: PastEntry[] }) {
  return (
    <ol className="grid grid-cols-1 gap-2">
      {history.map(({ day, entry }) => (
        <li key={day.date} className="rounded-2xl bg-surface p-4">
          <p className="text-base text-muted">
            {[formatDate(day.date), day.title].filter(Boolean).join(' · ')}
          </p>
          <p className="mt-1 text-lg font-semibold wrap-break-word">{describeEntry(entry)}</p>
        </li>
      ))}
    </ol>
  )
}
