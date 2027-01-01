import { useEffect, useState, type ComponentType } from 'react'
import { ActivityFeature } from './features/activity/ActivityFeature'
import { WorkoutLogFeature } from './features/log/WorkoutLogFeature'
import { PainFeature } from './features/pain/PainFeature'
import { TimerFeature } from './features/timer/TimerFeature'
import { useStoredState } from './lib/storage'

interface TabProps {
  /** Shows a day in the workout log. */
  onOpenDay: (date: string) => void
  /** The day that was asked for, for the log. */
  openDate?: string
  onOpenActivity: () => void
}

interface Tab {
  id: string
  label: string
  Component: ComponentType<TabProps>
}

/**
 * Add a feature here to give it a tab. Full-screen views (the running timer, the builder,
 * a workout being logged) are fixed overlays, so they cover the bar without extra wiring.
 */
const TABS: Tab[] = [
  { id: 'timer', label: 'Timer', Component: TimerFeature },
  { id: 'log', label: 'Log', Component: WorkoutLogFeature },
  { id: 'pain', label: 'Pain', Component: PainFeature },
  { id: 'activity', label: 'Activity', Component: ActivityFeature },
]

const parseTab = (raw: unknown) => TABS.find((tab) => tab.id === raw)?.id ?? TABS[0].id

/** Timer links and videos from the share sheet arrive in the address, and are for the timer. */
const hasTimerLink = () => location.hash.startsWith('#add=') || location.search !== ''

export function App() {
  // Remembered, so the log is still in front if Android closes the app between sets.
  const [storedId, storeId] = useStoredState('gym.tab.v1', parseTab)
  const [activeId, setActiveId] = useState(() => (hasTimerLink() ? 'timer' : storedId))
  const [openDate, setOpenDate] = useState<string>()
  const { Component } = TABS.find((tab) => tab.id === activeId) ?? TABS[0]

  useEffect(() => {
    const onHashChange = () => {
      if (hasTimerLink()) setActiveId('timer')
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const openTab = (id: string, date?: string) => {
    setOpenDate(date)
    setActiveId(id)
    storeId(id)
    window.scrollTo(0, 0)
  }

  return (
    <>
      <div className="pb-20">
        <Component
          key={activeId}
          openDate={openDate}
          onOpenActivity={() => openTab('activity')}
          onOpenDay={(date) => openTab('log', date)}
        />
      </div>
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-surface px-2 pt-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-current={tab.id === activeId ? 'page' : undefined}
            onClick={() => openTab(tab.id)}
            className="h-14 flex-1 rounded-xl text-lg font-bold text-muted aria-[current=page]:bg-raised aria-[current=page]:text-ink"
          >
            {tab.label}
          </button>
        ))}
      </nav>
    </>
  )
}
