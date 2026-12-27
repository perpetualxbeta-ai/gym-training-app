import { useEffect, useRef } from 'react'

interface ConfirmDialogProps {
  title: string
  body: string
  confirmLabel: string
  cancelLabel: string
  /** A second way to go ahead, shown above the main one. */
  alternative?: { label: string; onClick: () => void }
  onConfirm: () => void
  onCancel: () => void
}

/** Render it to open it. Android's back button cancels. */
export function ConfirmDialog(props: ConfirmDialogProps) {
  const { title, body, confirmLabel, cancelLabel, alternative, onConfirm, onCancel } = props
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        onCancel()
      }}
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-3xl bg-surface p-6 text-ink"
    >
      <h2 className="type-wide text-2xl">{title}</h2>
      <p className="mt-2 text-lg text-muted">{body}</p>
      <div className="mt-6 grid gap-3">
        <button
          type="button"
          autoFocus
          onClick={onCancel}
          className="h-16 rounded-2xl bg-ink text-xl font-bold text-canvas"
        >
          {cancelLabel}
        </button>
        {alternative && (
          <button
            type="button"
            onClick={alternative.onClick}
            className="h-16 rounded-2xl bg-raised text-xl font-bold"
          >
            {alternative.label}
          </button>
        )}
        <button
          type="button"
          onClick={onConfirm}
          className="h-16 rounded-2xl bg-raised text-xl font-bold text-danger"
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
