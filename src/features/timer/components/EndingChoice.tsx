const ENDINGS = [
  { untilDone: false, label: 'Timed' },
  { untilDone: true, label: 'Until I’m done' },
]

interface EndingChoiceProps {
  label: string
  untilDone: boolean
  onChange: (untilDone: boolean) => void
}

/** Whether work ends with a countdown or a tap on Done. */
export function EndingChoice({ label, untilDone, onChange }: EndingChoiceProps) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid grid-cols-2 gap-1.5 rounded-2xl bg-canvas p-1.5"
    >
      {ENDINGS.map((ending) => (
        <button
          key={ending.label}
          type="button"
          role="radio"
          aria-checked={ending.untilDone === untilDone}
          onClick={() => onChange(ending.untilDone)}
          className="h-14 rounded-xl text-base font-bold text-muted aria-checked:bg-ink aria-checked:text-canvas"
        >
          {ending.label}
        </button>
      ))}
    </div>
  )
}
