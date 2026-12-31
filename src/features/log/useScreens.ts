import { useCallback, useEffect, useState } from 'react'

export type Screen =
  | { name: 'day'; date: string }
  /** With a date, choosing an exercise logs it. Without one, it shows the exercise's history. */
  | { name: 'pick'; date?: string }
  | { name: 'edit'; date?: string; exerciseId?: string; suggestedName?: string }
  | { name: 'exercise'; date: string; exerciseId: string }
  | { name: 'history'; exerciseId: string }
  | { name: 'program' }
  | { name: 'data' }

const depthOf = (state: unknown) => (state as { logDepth?: number } | null)?.logDepth ?? 0

/** A stack of screens over the log's home, in step with Android's back button. */
export function useScreens() {
  const [stack, setStack] = useState<Screen[]>([])

  useEffect(() => {
    // A reload keeps the browser's entry but not the stack.
    if (depthOf(history.state) > 0) history.replaceState(null, '')
    const onPopState = (e: PopStateEvent) => setStack((s) => s.slice(0, depthOf(e.state)))
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const depth = stack.length
  return {
    screen: stack.at(-1),
    open: useCallback(
      (next: Screen) => {
        history.pushState({ logDepth: depth + 1 }, '')
        setStack((s) => [...s, next])
      },
      [depth],
    ),
    /** Swaps the current screen, so back skips it. */
    replace: useCallback((next: Screen) => setStack((s) => [...s.slice(0, -1), next]), []),
    back: useCallback(() => history.back(), []),
  }
}
