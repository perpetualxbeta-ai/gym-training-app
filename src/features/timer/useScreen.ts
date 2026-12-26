import { useCallback, useEffect, useRef, useState } from 'react'
import type { TimerConfig } from './types'

export type Screen =
  | { name: 'home' }
  | { name: 'builder'; config: TimerConfig; isNew: boolean; note?: string }
  | { name: 'video'; url: string }
  | { name: 'run'; config: TimerConfig }

/**
 * Screen state wired to Android's back button. A screen can set `guard` to a function that
 * returns true when it wants to ask before being left; it then calls `leave` or `stay`.
 */
export function useScreen() {
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const guard = useRef<(() => boolean) | null>(null)
  const isOpen = useRef(false)

  useEffect(() => {
    const onPopState = () => {
      isOpen.current = false
      if (guard.current?.()) return
      setScreen({ name: 'home' })
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const pushEntry = useCallback(() => {
    if (isOpen.current) return
    history.pushState({ screen: true }, '')
    isOpen.current = true
  }, [])

  return {
    screen,
    guard,
    open: useCallback(
      (next: Screen) => {
        pushEntry()
        setScreen(next)
      },
      [pushEntry],
    ),
    /** Same as pressing Android's back button. */
    back: useCallback(() => {
      if (isOpen.current) history.back()
      else if (!guard.current?.()) setScreen({ name: 'home' })
    }, []),
    /** Go home without asking. */
    leave: useCallback(() => {
      guard.current = null
      setScreen({ name: 'home' })
      if (isOpen.current) history.back()
    }, []),
    /** The person chose not to leave: re-arm the back button. */
    stay: pushEntry,
  }
}
