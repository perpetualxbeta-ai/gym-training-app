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
