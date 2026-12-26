import { useEffect, useId, useRef, useState } from 'react'
import { Icon } from './Icon'

interface StepperProps {
  label: string
  value: number
  onChange: (value: number) => void
  min: number
  max: number
  step?: number
  unit?: string
  /** Allows typed values such as 12.5. */
  decimals?: boolean
}

/** Large -/+ buttons (hold to repeat) around a number that can also be typed. */
export function Stepper(props: StepperProps) {
  const { label, value, onChange, min, max, step = 1, unit, decimals = false } = props
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const latest = useRef(value)
  latest.current = value

  const nudge = (direction: 1 | -1) => {
    setDraft(null)
    const v = latest.current
    // Move to the next multiple of `step`, so 7 goes to 10 rather than 12.
    const next =
      direction === 1 ? (Math.floor(v / step) + 1) * step : (Math.ceil(v / step) - 1) * step
    const clamped = Math.min(max, Math.max(min, next))
    latest.current = clamped
    onChange(clamped)
  }

  const type = (text: string) => {
    const digits = decimals
      ? (text.replace(',', '.').match(/\d{0,4}(\.\d{0,2})?/)?.[0] ?? '')
      : text.replace(/\D/g, '').slice(0, 4)
    setDraft(digits)
    if (/\d/.test(digits)) onChange(Math.min(max, Math.max(min, Number(digits))))
  }

  return (
    <div className="flex items-center justify-between gap-3">
      <label htmlFor={id} className="min-w-0 text-lg font-semibold">
        {label}
        {unit && <span className="block text-base font-normal text-muted">{unit}</span>}
      </label>
      <div className="flex shrink-0 items-center gap-1.5">
        <NudgeButton
          label={`Decrease ${label}`}
          icon="minus"
          disabled={value <= min}
          onNudge={() => nudge(-1)}
        />
        <input
          id={id}
          type="text"
          inputMode={decimals ? 'decimal' : 'numeric'}
          autoComplete="off"
          enterKeyHint="done"
          value={draft ?? String(value)}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => type(e.target.value)}
          onBlur={() => setDraft(null)}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          className="type-digits h-16 w-16 rounded-xl bg-canvas min-[360px]:w-20 text-center text-4xl"
        />
        <NudgeButton
          label={`Increase ${label}`}
          icon="plus"
          disabled={value >= max}
          onNudge={() => nudge(1)}
        />
      </div>
    </div>
  )
}

interface NudgeButtonProps {
  label: string
  icon: 'plus' | 'minus'
  disabled: boolean
  onNudge: () => void
}

function NudgeButton({ label, icon, disabled, onNudge }: NudgeButtonProps) {
  const timer = useRef<number | undefined>(undefined)
  const repeated = useRef(false)
  const nudge = useRef(onNudge)
  nudge.current = onNudge

  const stop = () => window.clearTimeout(timer.current)
  useEffect(() => stop, [])
  useEffect(() => {
    if (disabled) stop()
  }, [disabled])

  const start = () => {
    repeated.current = false
    const repeat = () => {
      repeated.current = true
      nudge.current()
      timer.current = window.setTimeout(repeat, 90)
    }
    stop()
    timer.current = window.setTimeout(repeat, 450)
  }

  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        // The click that ends a hold must not count as one more step.
        if (!repeated.current) onNudge()
        repeated.current = false
      }}
      className="grid h-16 w-14 place-items-center rounded-xl bg-raised min-[360px]:w-16 disabled:opacity-35"
    >
      <Icon name={icon} className="size-7" />
    </button>
  )
}
