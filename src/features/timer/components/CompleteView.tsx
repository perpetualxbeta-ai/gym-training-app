import { formatClock } from '../plan'

interface CompleteViewProps {
  title: string
  elapsedMs: number
  summary: string
  onAgain: () => void
  onDone: () => void
}

export function CompleteView({ title, elapsedMs, summary, onAgain, onDone }: CompleteViewProps) {
  return (
    <div className="phase phase-done fixed inset-0 z-50 overflow-y-auto">
      <div className="safe-top safe-bottom mx-auto flex min-h-full max-w-xl flex-col gap-8 px-4">
        <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
          <h1 className="type-wide text-5xl leading-none">Workout complete</h1>
          <p className="type-digits text-[min(38vw,34dvh)]">
            {formatClock(Math.round(elapsedMs / 1000))}
          </p>
          <p className="text-xl">
            <span className="block font-bold">{title}</span>
            {summary}
          </p>
        </div>
        <div className="grid gap-3">
          <button
            type="button"
            onClick={onDone}
            className="h-20 rounded-3xl bg-white text-2xl font-bold text-done"
          >
            Done
          </button>
          <button
            type="button"
            onClick={onAgain}
            className="h-16 rounded-3xl bg-(--phase-control) text-xl font-bold"
          >
            Do it again
          </button>
        </div>
      </div>
    </div>
  )
}
