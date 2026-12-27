import { addDays, today, weekStart } from '../../lib/date'

const WEEKS = 12

/** One column per week, Monday at the top. The current week is on the right. */
export function ActivityGrid({ activeDays }: { activeDays: Set<string> }) {
  const now = today()
  const first = addDays(weekStart(now), -7 * (WEEKS - 1))
  const dates = Array.from({ length: WEEKS * 7 }, (_, i) => addDays(first, i))
  const count = dates.filter((date) => activeDays.has(date)).length

  return (
    <div className="rounded-3xl bg-surface p-4">
      <div className="flex gap-2">
        <div aria-hidden="true" className="grid grid-rows-7 gap-1 text-sm text-muted">
          {['Mon', '', 'Wed', '', 'Fri', '', 'Sun'].map((name, i) => (
            <span key={i} className="flex items-center">
              {name}
            </span>
          ))}
        </div>
        <div
          role="img"
          aria-label={`${count} active days in the last ${WEEKS} weeks`}
          className="grid flex-1 grid-flow-col grid-cols-12 grid-rows-7 gap-1"
        >
          {dates.map((date) => (
            <span
              key={date}
              className={`aspect-square rounded-sm ${
                activeDays.has(date) ? 'bg-work' : date > now ? 'bg-transparent' : 'bg-raised'
              } ${date === now ? 'outline-2 outline-ink' : ''}`}
            />
          ))}
        </div>
      </div>
      <p className="mt-3 text-base text-muted">
        {count} active {count === 1 ? 'day' : 'days'}. Today is outlined.
      </p>
    </div>
  )
}
