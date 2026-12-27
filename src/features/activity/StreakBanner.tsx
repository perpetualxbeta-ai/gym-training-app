import { Icon } from '../../components/Icon'
import type { Log } from '../log/types'
import { describeWeek, getStreaks, type Activity } from './activity'

interface StreakBannerProps {
  activity: Activity
  log: Log
  onOpen: () => void
}

/** The streak at a glance, on the timer and log home screens. Opens the Activity tab. */
export function StreakBanner({ activity, log, onOpen }: StreakBannerProps) {
  const streaks = getStreaks(activity, log)
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-center gap-4 rounded-3xl bg-surface p-4 text-left"
    >
      <Icon name="flame" className={`size-10 ${streaks.weeks > 0 ? 'text-streak' : 'text-line'}`} />
      <span className="min-w-0 flex-1">
        <span className="block text-xl font-bold">
          {streaks.weeks > 0 ? `${streaks.weeks}-week streak` : 'Your week'}
        </span>
        <span className="block text-base text-muted">{describeWeek(streaks)}</span>
      </span>
    </button>
  )
}
