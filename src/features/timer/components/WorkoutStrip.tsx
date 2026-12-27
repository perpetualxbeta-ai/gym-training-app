import { memo } from 'react'
import { stripMs } from '../plan'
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
  const total = steps.reduce((sum, step) => sum + stripMs(step), 0)
  return (
    <svg
      viewBox={`0 0 ${total} 1`}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={`block w-full ${className}`}
    >
      {steps.map((step, i) => {
        const start = x
        x += stripMs(step)
        // A gap after each untimed exercise, as several in a row would look like one block.
        const width = stripMs(step) - (step.untilDone && i < steps.length - 1 ? total / 150 : 0)
        return (
          <rect key={i} x={start} width={Math.max(width, 0)} height="1" className={FILL[step.phase]} />
        )
      })}
    </svg>
  )
})
