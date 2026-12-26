import { useEffect } from 'react'

/** Keeps the display on while `active`. Browsers only offer this on HTTPS or localhost. */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let sentinel: WakeLockSentinel | null = null
    let ended = false

    const request = async () => {
      if (document.visibilityState !== 'visible') return
      if (sentinel && !sentinel.released) return
      try {
        const lock = await navigator.wakeLock.request('screen')
        if (ended) void lock.release()
        else sentinel = lock
      } catch {
        // Refused, usually by battery saver. The timer still runs.
      }
    }

    void request()
    // The system drops the lock whenever the app is hidden.
    document.addEventListener('visibilitychange', request)
    return () => {
      ended = true
      document.removeEventListener('visibilitychange', request)
      void sentinel?.release()
    }
  }, [active])
}
