import { useState, type ComponentType } from 'react'
import { TimerFeature } from './features/timer/TimerFeature'

interface Tab {
  id: string
  label: string
  Component: ComponentType
}

/**
 * Add a feature here to give it a tab, e.g.
 *   { id: 'log', label: 'Log', Component: WorkoutLogFeature }
 * The tab bar appears once there are two. Full-screen views (the running timer, the
 * builder) are fixed overlays, so they cover the bar without any extra wiring.
 */
const TABS: Tab[] = [{ id: 'timer', label: 'Timer', Component: TimerFeature }]

export function App() {
  const [activeId, setActiveId] = useState(TABS[0].id)
  const { Component } = TABS.find((tab) => tab.id === activeId) ?? TABS[0]

  return (
    <>
      <Component />
      {TABS.length > 1 && (
        <nav className="safe-bottom fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-surface px-2 pt-2">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-current={tab.id === activeId ? 'page' : undefined}
              onClick={() => setActiveId(tab.id)}
              className="h-14 flex-1 rounded-xl text-lg font-bold text-muted aria-[current=page]:bg-raised aria-[current=page]:text-ink"
            >
              {tab.label}
            </button>
          ))}
        </nav>
      )}
    </>
  )
}
