import { EFFORTS, PAINS, type Rating } from './rating'

interface RatingInputProps {
  value: Rating
  /** Receives both ratings. One that was cleared is undefined. */
  onChange: (rating: Rating) => void
}

/** Both are optional. Tapping the chosen answer again clears it. */
export function RatingInput({ value: { effort, pain }, onChange }: RatingInputProps) {
  return (
    <div className="grid grid-cols-1 gap-4">
      <Scale
        label="Effort (optional)"
        options={EFFORTS}
        value={effort}
        onChange={(next) => onChange({ effort: next, pain })}
        className="grid-cols-5"
      />
      <Scale
        label="Pain (optional)"
        options={PAINS}
        value={pain}
        onChange={(next) => onChange({ effort, pain: next })}
        className="grid-cols-4"
      />
    </div>
  )
}

interface ScaleProps {
  label: string
  options: { value: number; label: string }[]
  value?: number
  onChange: (value: number | undefined) => void
  className: string
}

function Scale({ label, options, value, onChange, className }: ScaleProps) {
  return (
    <div role="group" aria-label={label} className="grid gap-2 text-left">
      <p className="text-lg font-semibold">{label}</p>
      <div className={`grid gap-1.5 ${className}`}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value === value ? undefined : option.value)}
            className="min-h-14 rounded-xl bg-raised px-0.5 text-[min(1rem,3.5vw)] leading-tight font-bold text-ink aria-pressed:bg-ink aria-pressed:text-canvas"
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}
