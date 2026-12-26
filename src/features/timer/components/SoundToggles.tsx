import { Icon, type IconName } from '../../../components/Icon'
import type { SoundSettings } from '../types'

const TOGGLES: { key: keyof SoundSettings; label: string; icon: IconName }[] = [
  { key: 'voice', label: 'Voice coach', icon: 'voice' },
  { key: 'beeps', label: 'Beeps', icon: 'beep' },
]

interface SoundTogglesProps {
  sound: SoundSettings
  onChange: (sound: SoundSettings) => void
  /** Icon-only version for the running timer. */
  compact?: boolean
}

export function SoundToggles({ sound, onChange, compact = false }: SoundTogglesProps) {
  return (
    <div className={compact ? 'flex gap-2' : 'grid grid-cols-2 gap-3'}>
      {TOGGLES.map(({ key, label, icon }) => {
        const on = sound[key]
        const props = {
          type: 'button' as const,
          role: 'switch',
          'aria-checked': on,
          'aria-label': label,
          onClick: () => onChange({ ...sound, [key]: !on }),
        }
        if (compact) {
          return (
            <button
              key={key}
              {...props}
              className="relative grid size-14 place-items-center rounded-2xl bg-(--phase-control)"
            >
              <Icon name={icon} className={`size-7 ${on ? '' : 'opacity-60'}`} />
              {!on && <Slash />}
            </button>
          )
        }
        return (
          <button
            key={key}
            {...props}
            className={`flex h-20 items-center gap-2.5 rounded-2xl px-3.5 text-left whitespace-nowrap ${
              on ? 'bg-raised text-ink' : 'bg-surface text-muted'
            }`}
          >
            <span className="relative">
              <Icon name={icon} className="size-7" />
              {!on && <Slash />}
            </span>
            <span className="leading-tight">
              <span className="block text-[min(4.4vw,1.125rem)] font-bold">{label}</span>
              <span className="block text-base">{on ? 'On' : 'Off'}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

function Slash() {
  return (
    <span
      aria-hidden="true"
      className="absolute top-1/2 left-1/2 h-[3px] w-9 -translate-1/2 rotate-45 rounded bg-current"
    />
  )
}
