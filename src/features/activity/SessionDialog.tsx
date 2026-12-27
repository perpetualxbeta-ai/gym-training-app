import { useEffect, useRef, useState } from 'react'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import type { Session } from './activity'
import { RatingInput } from './RatingInput'
import type { Rating } from './rating'

interface SessionDialogProps {
  session: Session
  onRate: (rating: Rating) => void
  onDelete: () => void
  onClose: () => void
}

/** Rates or deletes a past timer session. Render it to open it. */
export function SessionDialog({ session, onRate, onDelete, onClose }: SessionDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const [askDelete, setAskDelete] = useState(false)

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [askDelete])

  if (askDelete) {
    return (
      <ConfirmDialog
        title="Delete this session?"
        body="It no longer counts towards your streak or badges."
        confirmLabel="Delete"
        cancelLabel="Keep it"
        onCancel={() => setAskDelete(false)}
        onConfirm={onDelete}
      />
    )
  }
  return (
    <dialog
      ref={ref}
      aria-label={session.title || 'Timer'}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      className="m-auto w-[min(30rem,calc(100vw-1.5rem))] rounded-3xl bg-surface p-5 text-ink"
    >
      <h2 className="type-wide mb-4 text-2xl wrap-break-word">{session.title || 'Timer'}</h2>
      <RatingInput value={session} onChange={onRate} />
      <div className="mt-6 grid gap-3">
        <button
          type="button"
          onClick={onClose}
          className="h-16 rounded-2xl bg-work text-xl font-bold"
        >
          Done
        </button>
        <button
          type="button"
          onClick={() => setAskDelete(true)}
          className="h-14 rounded-2xl bg-raised text-lg font-bold text-danger"
        >
          Delete session
        </button>
      </div>
    </dialog>
  )
}
