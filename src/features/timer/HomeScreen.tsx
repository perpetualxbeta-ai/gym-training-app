import { useState } from 'react'
import { AppNotices } from '../../components/AppNotices'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Icon } from '../../components/Icon'
import type { Activity } from '../activity/activity'
import { StreakBanner } from '../activity/StreakBanner'
import type { Log } from '../log/types'
import { SoundToggles } from './components/SoundToggles'
import { TimerCard } from './components/TimerCard'
import { newCorrective, newTimer, PRESETS } from './config'
import type { SoundSettings, TimerConfig } from './types'

interface HomeScreenProps {
  timers: TimerConfig[]
  activity: Activity
  log: Log
  sound: SoundSettings
  saveFailed: boolean
  onOpenActivity: () => void
  onSoundChange: (sound: SoundSettings) => void
  onStart: (config: TimerConfig) => void
  onCreate: (config: TimerConfig) => void
  onAddVideo: () => void
  onEdit: (config: TimerConfig) => void
  onDelete: (id: string) => void
}

export function HomeScreen(props: HomeScreenProps) {
  const { timers, activity, log, sound, saveFailed, onOpenActivity } = props
  const { onSoundChange, onStart, onCreate, onAddVideo, onEdit, onDelete } = props
  const [deleting, setDeleting] = useState<TimerConfig | null>(null)

  return (
    <main className="safe-top safe-bottom mx-auto flex min-h-dvh max-w-xl flex-col gap-4 px-4">
      <h1 className="type-wide pt-2 text-3xl">Gym Timer</h1>
      <SoundToggles sound={sound} onChange={onSoundChange} />
      <AppNotices updateOnOpen />
      {saveFailed && (
        <p role="alert" className="rounded-2xl bg-surface p-4 text-base text-danger">
          Your last change wasn’t saved because Chrome’s storage is full or blocked. Free up space
          or leave incognito mode, then save it again.
        </p>
      )}

      <StreakBanner activity={activity} log={log} onOpen={onOpenActivity} />

      <h2 className="mt-4 text-xl font-bold">Quick start</h2>
      {PRESETS.map((config) => (
        <TimerCard key={config.id} config={config} onStart={onStart} />
      ))}

      <h2 className="mt-4 text-xl font-bold">My timers</h2>
      {timers.length === 0 && (
        <p className="text-lg text-muted">
          Set your own times, or build a circuit of exercises. They stay saved on this phone.
        </p>
      )}
      {timers.map((config) => (
        <TimerCard key={config.id} config={config} onStart={onStart}>
          <div className="grid grid-cols-2 divide-x divide-line/50">
            <button
              type="button"
              aria-label={`Edit ${config.title}`}
              onClick={() => onEdit(config)}
              className="flex h-14 items-center justify-center gap-2 text-lg font-semibold focus-visible:-outline-offset-4"
            >
              <Icon name="edit" className="size-5" /> Edit
            </button>
            <button
              type="button"
              aria-label={`Delete ${config.title}`}
              onClick={() => setDeleting(config)}
              className="flex h-14 items-center justify-center gap-2 text-lg font-semibold focus-visible:-outline-offset-4"
            >
              <Icon name="trash" className="size-5" /> Delete
            </button>
          </div>
        </TimerCard>
      ))}
      <button
        type="button"
        onClick={() => onCreate(newTimer())}
        className="flex h-18 shrink-0 items-center justify-center gap-3 rounded-3xl bg-raised text-xl font-bold"
      >
        <Icon name="plus" /> New timer
      </button>
      <button
        type="button"
        onClick={() => onCreate(newCorrective())}
        className="flex h-18 shrink-0 items-center justify-center gap-3 rounded-3xl bg-raised text-xl font-bold"
      >
        <Icon name="check" /> New corrective routine
      </button>
      <button
        type="button"
        onClick={onAddVideo}
        className="flex h-18 shrink-0 items-center justify-center gap-3 rounded-3xl bg-raised text-xl font-bold"
      >
        <Icon name="play" /> Timer from YouTube
      </button>

      {deleting && (
        <ConfirmDialog
          title={`Delete ${deleting.title}?`}
          body="This removes it from this phone for good."
          confirmLabel="Delete"
          cancelLabel="Keep it"
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            onDelete(deleting.id)
            setDeleting(null)
          }}
        />
      )}
    </main>
  )
}
