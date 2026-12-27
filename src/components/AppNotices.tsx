import { useEffect } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

let touched = false
for (const event of ['pointerdown', 'keydown']) {
  window.addEventListener(event, () => (touched = true), { capture: true, once: true })
}

interface AppNoticesProps {
  /** Installs an update straight away if the app was just opened and nothing has been tapped. */
  updateOnOpen?: boolean
}

/** Never shown during a workout, so an update can't interrupt one. */
export function AppNotices({ updateOnOpen = false }: AppNoticesProps) {
  const {
    needRefresh: [updateReady],
    updateServiceWorker,
  } = useRegisterSW()

  useEffect(() => {
    if (updateReady && updateOnOpen && !touched) void updateServiceWorker(true)
  }, [updateReady, updateOnOpen, updateServiceWorker])

  return (
    <>
      {updateReady && (
        <button
          type="button"
          onClick={() => void updateServiceWorker(true)}
          className="h-16 w-full rounded-2xl bg-ink px-5 text-lg font-bold text-canvas"
        >
          Update to the new version
        </button>
      )}
      {!window.isSecureContext && (
        <p className="rounded-2xl bg-surface p-4 text-base text-muted">
          This address isn’t HTTPS, so Chrome can’t keep the screen on, install the app or run it
          offline. The timer, voice and beeps still work.
        </p>
      )}
    </>
  )
}
