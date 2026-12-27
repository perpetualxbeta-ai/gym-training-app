import { useEffect, useRef, useState } from 'react'
import { AppNotices } from '../../components/AppNotices'
import { Icon } from '../../components/Icon'
import { useStoredState } from '../../lib/storage'
import { useWakeLock } from '../../lib/useWakeLock'
import { findYouTubeUrl } from '../../lib/youtube'
import { ConvertError, convertVideo } from './convertVideo'
import type { ScreenNav } from './nav'
import type { TimerConfig } from './types'

interface VideoScreenProps {
  initialUrl: string
  nav: ScreenNav
  onConverted: (config: TimerConfig, note: string) => void
}

const input =
  'h-16 w-full min-w-0 rounded-2xl bg-surface px-5 text-lg font-semibold placeholder:font-normal placeholder:text-muted'

const parseKey = (raw: unknown) => (typeof raw === 'string' ? raw : '')

export function VideoScreen({ initialUrl, nav, onConverted }: VideoScreenProps) {
  const [link, setLink] = useState(initialUrl)
  const [apiKey, saveApiKey] = useStoredState('gym.gemini-key.v1', parseKey)
  const [keyDraft, setKeyDraft] = useState('')
  const [editingKey, setEditingKey] = useState(apiKey === '')
  const [busy, setBusy] = useState(false)
  const [secondTry, setSecondTry] = useState(false)
  const [error, setError] = useState('')
  const request = useRef<AbortController | null>(null)

  // If the screen locks, Android may drop the request.
  useWakeLock(busy)
  useEffect(() => () => request.current?.abort(), [])

  const convert = async () => {
    const url = findYouTubeUrl(link)
    if (!url) {
      setError('That isn’t a YouTube video link. In YouTube, tap Share, then Copy link.')
      return
    }
    const controller = new AbortController()
    request.current = controller
    setError('')
    setBusy(true)
    setSecondTry(false)
    try {
      const { config, note } = await convertVideo(url, apiKey, controller.signal, () =>
        setSecondTry(true),
      )
      if (!controller.signal.aborted) onConverted(config, note)
    } catch (e) {
      if (controller.signal.aborted) return
      setError(e instanceof ConvertError ? e.message : 'Something went wrong. Try again.')
      if (e instanceof ConvertError && e.badKey) setEditingKey(true)
    } finally {
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-canvas">
      <div className="safe-top safe-bottom mx-auto grid max-w-xl grid-cols-1 gap-6 px-4">
        <header className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Close"
            onClick={nav.back}
            className="grid size-14 shrink-0 place-items-center rounded-2xl bg-surface"
          >
            <Icon name="close" className="size-7" />
          </button>
          <h1 className="type-wide text-2xl">Timer from YouTube</h1>
        </header>

        {!busy && <AppNotices />}

        {error && (
          <p role="alert" className="rounded-2xl bg-surface p-4 text-lg text-danger">
            {error}
          </p>
        )}

        {editingKey && (
          <form
            className="grid grid-cols-1 gap-4 rounded-3xl bg-surface p-5"
            onSubmit={(e) => {
              e.preventDefault()
              const key = keyDraft.trim()
              if (!key) return
              setError(saveApiKey(key) ? '' : 'Chrome couldn’t save the key on this phone.')
              setKeyDraft('')
              setEditingKey(false)
            }}
          >
            <h2 className="text-xl font-bold">
              {apiKey ? 'Change your Google key' : 'One-time setup'}
            </h2>
            <p className="text-base text-muted">
              Google’s Gemini watches the video and lists the exercises. It needs a free key from
              your own Google account. The key stays on this phone and is sent only to Google.
            </p>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="grid h-14 place-items-center rounded-2xl bg-raised text-lg font-bold"
            >
              Get a key from Google
            </a>
            <label className="grid grid-cols-1 gap-2 text-lg font-semibold">
              Paste your key
              <input
                type="password"
                autoComplete="off"
                value={keyDraft}
                onChange={(e) => setKeyDraft(e.target.value)}
                className={input.replace('bg-surface', 'bg-canvas')}
              />
            </label>
            <div className="flex gap-3">
              {apiKey && (
                <button
                  type="button"
                  onClick={() => {
                    saveApiKey('')
                    setKeyDraft('')
                  }}
                  className="h-14 flex-1 rounded-2xl bg-raised text-lg font-bold text-danger"
                >
                  Remove key
                </button>
              )}
              <button
                type="submit"
                disabled={!keyDraft.trim()}
                className="h-14 flex-1 rounded-2xl bg-ink text-lg font-bold text-canvas disabled:opacity-35"
              >
                Save key
              </button>
            </div>
          </form>
        )}

        <form
          className="grid grid-cols-1 gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (apiKey && !busy) void convert()
          }}
        >
          <label className="grid grid-cols-1 gap-2 text-lg font-semibold">
            Video link
            <input
              type="text"
              inputMode="url"
              autoComplete="off"
              autoCapitalize="none"
              enterKeyHint="go"
              placeholder="https://youtu.be/…"
              value={link}
              disabled={busy}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => setLink(e.target.value)}
              className={input}
            />
          </label>
          <button
            type="submit"
            disabled={busy || !apiKey || !link.trim()}
            className="h-18 rounded-3xl bg-work text-xl font-bold disabled:opacity-35"
          >
            Make timer
          </button>
        </form>

        {busy ? (
          <p role="status" className="text-lg">
            {secondTry
              ? 'The first try didn’t work, so another Google model is watching the video. Keep the app open for another minute or two.'
              : 'Watching the video. This can take a minute or two, so keep the app open.'}
          </p>
        ) : (
          <p className="text-base text-muted">
            Works with public workouts and corrective exercise videos. You can check everything before it’s saved.
          </p>
        )}

        {apiKey && !editingKey && (
          <button
            type="button"
            onClick={() => setEditingKey(true)}
            className="h-14 justify-self-start rounded-2xl bg-surface px-5 text-base font-semibold"
          >
            Change Google key
          </button>
        )}
      </div>
    </div>
  )
}
