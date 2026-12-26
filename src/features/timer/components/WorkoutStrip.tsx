import { memo } from 'react'
import { totalMs } from '../plan'
import type { Step } from '../types'

const FILL = {
  prepare: 'fill-prepare',
  work: 'fill-work',
  rest: 'fill-rest',
}

/** The whole workout drawn to scale, one block per interval in its phase color. */
export const WorkoutStrip = memo(function WorkoutStrip({
  steps,
  className = '',
}: {
  steps: Step[]
  className?: string
}) {
  let x = 0
  return (
    <svg
      viewBox={`0 0 ${totalMs(steps)} 1`}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={`block w-full ${className}`}
    >
      {steps.map((step, i) => {
        const start = x
        x += step.durationMs
        return (
          <rect key={i} x={start} width={step.durationMs} height="1" className={FILL[step.phase]} />
        )
      })}
    </svg>
  )
})
