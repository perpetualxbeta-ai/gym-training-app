import { useMemo, type ReactNode } from 'react'
import { Icon } from '../../../components/Icon'
import { buildSteps, describeTimer, formatClock, hasUntilDone, totalMs } from '../plan'
import type { TimerConfig } from '../types'
import { WorkoutStrip } from './WorkoutStrip'

interface TimerCardProps {
  config: TimerConfig
  onStart: (config: TimerConfig) => void
  /** Extra controls under the start area. */
  children?: ReactNode
}

/** The whole top area starts the workout in one tap. */
export function TimerCard({ config, onStart, children }: TimerCardProps) {
  const steps = useMemo(() => buildSteps(config), [config])

  return (
    <article className="overflow-hidden rounded-3xl bg-surface">
      <button
        type="button"
        aria-label={`Start ${config.title}`}
        onClick={() => onStart(config)}
        className="block w-full text-left focus-visible:-outline-offset-4"
      >
        <span className="flex items-center gap-4 p-5">
          <span className="min-w-0 flex-1">
            <span className="type-wide block text-2xl leading-tight wrap-break-word">
              {config.title}
            </span>
            <span className="mt-2 flex items-center gap-3">
              {!hasUntilDone(steps) && (
                <span className="type-digits text-4xl">
                  {formatClock(Math.round(totalMs(steps) / 1000))}
                </span>
              )}
              <span className="text-base leading-tight text-muted">{describeTimer(config)}</span>
            </span>
          </span>
          <span className="grid size-16 shrink-0 place-items-center rounded-full bg-work">
            <Icon name="play" className="size-8" />
          </span>
        </span>
        <WorkoutStrip steps={steps} className="h-3" />
      </button>
      {children}
    </article>
  )
}
