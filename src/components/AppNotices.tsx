import { useRegisterSW } from 'virtual:pwa-register/react'

/** Shown on the home screen only, so an update never interrupts a workout. */
export function AppNotices() {
  const {
    needRefresh: [updateReady],
    updateServiceWorker,
  } = useRegisterSW()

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
