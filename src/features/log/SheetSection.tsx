import { useState } from 'react'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { bigButton, textInput } from './components'
import {
  connectSheet,
  disconnectSheet,
  readScriptUrl,
  SheetError,
  syncNow,
  useSheetStatus,
  type SheetStatus,
} from './sheetSync'
import type { Log } from './types'

export function describeStatus({ busy, waiting, error }: SheetStatus): string {
  const days = `${waiting} ${waiting === 1 ? 'day' : 'days'}`
  if (busy) return 'Copying to your Google Sheet…'
  if (error) return `${days} not in your Google Sheet yet. ${error}`
  if (waiting > 0) return `${days} waiting to be copied to your Google Sheet.`
  return 'Your Google Sheet is up to date.'
}

interface SheetSectionProps {
  /** Merges the sheet's records into the log. Returns false if the device refused to save. */
  onConnected: (fromSheet: Log) => boolean
}

export function SheetSection({ onConnected }: SheetSectionProps) {
  const status = useSheetStatus()
  const [url, setUrl] = useState('')
  const [key, setKey] = useState('')
  const [connecting, setConnecting] = useState(false)
  const [problem, setProblem] = useState('')
  const [askDisconnect, setAskDisconnect] = useState(false)

  const connect = async () => {
    const address = readScriptUrl(url)
    if (!address) {
      setProblem(
        'That isn’t the web app address. It starts with https://script.google.com and ends with /exec.',
      )
      return
    }
    setConnecting(true)
    setProblem('')
    try {
      if (onConnected(await connectSheet(address, key))) void syncNow()
      setUrl('')
      setKey('')
    } catch (e) {
      setProblem(e instanceof SheetError ? e.message : 'Something went wrong. Try again.')
    }
    setConnecting(false)
  }

  return (
    <section className="grid grid-cols-1 gap-3">
      <h2 className="text-xl font-bold">Google Sheet</h2>
      {status.linked ? (
        <>
          <p role="status" className="rounded-2xl bg-surface p-4 text-lg">
            {describeStatus(status)}
          </p>
          <p className="text-lg text-muted">
            Workouts are copied to the “App log” tab as you log them. Changes made in the sheet don’t
            come back to the app.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={status.busy || status.waiting === 0}
              onClick={() => void syncNow()}
              className={`${bigButton} bg-raised`}
            >
              Sync now
            </button>
            <button
              type="button"
              disabled={status.busy}
              onClick={() => setAskDisconnect(true)}
              className={`${bigButton} bg-raised`}
            >
              Disconnect
            </button>
          </div>
        </>
      ) : (
        <form
          className="grid grid-cols-1 gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            void connect()
          }}
        >
          <p className="text-lg text-muted">
            Copy every workout to a sheet you own. It needs a small script in that sheet first. The
            steps are in the project’s README.
          </p>
          <label className="grid grid-cols-1 gap-2 text-lg font-semibold">
            Web app address
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://script.google.com/…/exec"
              autoComplete="off"
              className={textInput}
            />
          </label>
          <label className="grid grid-cols-1 gap-2 text-lg font-semibold">
            Key from the script
            <input
              type="text"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              className={textInput}
            />
          </label>
          {problem && (
            <p role="alert" className="text-lg text-danger">
              {problem}
            </p>
          )}
          <button
            type="submit"
            disabled={connecting || !url.trim() || !key.trim()}
            className={`${bigButton} bg-work`}
          >
            {connecting ? 'Connecting…' : 'Connect'}
          </button>
        </form>
      )}
      {askDisconnect && (
        <ConfirmDialog
          title="Disconnect the sheet?"
          body="New workouts will stay on this phone only. The sheet keeps what it has."
          confirmLabel="Disconnect"
          cancelLabel="Stay connected"
          onCancel={() => setAskDisconnect(false)}
          onConfirm={() => {
            disconnectSheet()
            setAskDisconnect(false)
          }}
        />
      )}
    </section>
  )
}
