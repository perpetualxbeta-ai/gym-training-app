import { useCallback, useEffect, useState } from 'react'
import { unlockAudio } from '../../lib/audio'
import { unlockSpeech } from '../../lib/speech'
import { useStoredState } from '../../lib/storage'
import { parseSound, parseTimers } from './config'
import { BuilderScreen } from './BuilderScreen'
import { HomeScreen } from './HomeScreen'
import { takeLinkedTimer, takeSharedVideo } from './link'
import { RunScreen } from './RunScreen'
import type { TimerConfig } from './types'
import { useScreen } from './useScreen'
import { VideoScreen } from './VideoScreen'

export function TimerFeature() {
  const [timers, saveTimers] = useStoredState('gym.timers.v1', parseTimers)
  const [sound, saveSound] = useStoredState('gym.sound.v1', parseSound)
  const [saveFailed, setSaveFailed] = useState(false)
  const { screen, guard, open, back, leave, stay } = useScreen()

  // A timer link opens in the builder, a shared video in the converter.
  const atHome = screen.name === 'home'
  useEffect(() => {
    if (!atHome) return
    const receive = () => {
      const config = takeLinkedTimer()
      if (config) open({ name: 'builder', config, isNew: true })
      const video = takeSharedVideo()
      if (video !== null) open({ name: 'video', url: video })
    }
    receive()
    window.addEventListener('hashchange', receive)
    return () => window.removeEventListener('hashchange', receive)
  }, [atHome, open])

  // Runs inside the tap on a start button, which is what lets Chrome play sound.
  const start = useCallback(
    (config: TimerConfig) => {
      unlockAudio()
      unlockSpeech()
      open({ name: 'run', config })
    },
    [open],
  )

  const store = (config: TimerConfig) => {
    const exists = timers.some((t) => t.id === config.id)
    const next = exists
      ? timers.map((t) => (t.id === config.id ? config : t))
      : [config, ...timers]
    setSaveFailed(!saveTimers(next))
  }

  const nav = { guard, back, leave, stay }

  if (screen.name === 'run') {
    return <RunScreen config={screen.config} sound={sound} onSoundChange={saveSound} nav={nav} />
  }
  if (screen.name === 'builder') {
    return (
      <BuilderScreen
        initial={screen.config}
        isNew={screen.isNew}
        note={screen.note}
        nav={nav}
        onSave={(config) => {
          store(config)
          leave()
        }}
        onSaveAndStart={(config) => {
          store(config)
          guard.current = null
          start(config)
        }}
      />
    )
  }
  if (screen.name === 'video') {
    return (
      <VideoScreen
        initialUrl={screen.url}
        nav={nav}
        onConverted={(config, note) => open({ name: 'builder', config, isNew: true, note })}
      />
    )
  }
  return (
    <HomeScreen
      timers={timers}
      sound={sound}
      saveFailed={saveFailed}
      onSoundChange={saveSound}
      onStart={start}
      onCreate={(config) => open({ name: 'builder', config, isNew: true })}
      onAddVideo={() => open({ name: 'video', url: '' })}
      onEdit={(config) => open({ name: 'builder', config, isNew: false })}
      onDelete={(id) => setSaveFailed(!saveTimers(timers.filter((t) => t.id !== id)))}
    />
  )
}
