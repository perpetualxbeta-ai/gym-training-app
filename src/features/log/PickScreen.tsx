import { useMemo, useState } from 'react'
import { Icon } from '../../components/Icon'
import { formatDate } from '../../lib/date'
import { bigButton, ScreenFrame, textInput } from './components'
import { describeEntry, GROUPS, historyOf, sameName } from './log'
import type { Log } from './types'

interface PickScreenProps {
  log: Log
  title: string
  onBack: () => void
  onPick: (exerciseId: string) => void
  onCreate: (name: string) => void
}

export function PickScreen({ log, title, onBack, onPick, onCreate }: PickScreenProps) {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('')
  const groups = useMemo(() => groupsOf(log), [log])
  const latest = useMemo(
    () => new Map(log.exercises.map((e) => [e.id, historyOf(log, e.id)[0]])),
    [log],
  )

  // Every word must appear, in any order: "cable fly" finds "Fly, cable".
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const matches = log.exercises.filter(
    (e) =>
      (group === '' || e.group === group) &&
      words.every((word) => `${e.name} ${e.group}`.toLowerCase().includes(word)),
  )
  const isNewName = query.trim() !== '' && !log.exercises.some((e) => sameName(e.name, query))

  return (
    <ScreenFrame
      title={title}
      onBack={onBack}
      footer={
        <button
          type="button"
          onClick={() => onCreate(query.trim())}
          className={`${bigButton} bg-raised px-4`}
        >
          <Icon name="plus" />
          <span className="truncate">{isNewName ? `Create “${query.trim()}”` : 'New exercise'}</span>
        </button>
      }
    >
      <input
        type="search"
        aria-label="Search exercises"
        placeholder="Search exercises"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        autoComplete="off"
        enterKeyHint="search"
        maxLength={80}
        className={textInput}
      />
      {log.exercises.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {['', ...groups].map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={group === name}
              onClick={() => setGroup(name)}
              className="min-h-12 rounded-xl bg-raised px-4 text-base font-bold aria-pressed:bg-ink aria-pressed:text-canvas"
            >
              {name || 'All'}
            </button>
          ))}
        </div>
      )}
      {matches.length === 0 && (
        <p className="text-lg text-muted">
          {log.exercises.length === 0 ? 'No exercises yet. Create your first one below.' : 'No exercise matches.'}
        </p>
      )}
      {groups.map((name) => {
        const inGroup = matches.filter((e) => e.group === name)
        if (inGroup.length === 0) return null
        return (
          <section key={name} className="grid grid-cols-1 gap-2">
            <h2 className="text-xl font-bold">{name}</h2>
            {inGroup.map((exercise) => {
              const last = latest.get(exercise.id)
              return (
                <button
                  key={exercise.id}
                  type="button"
                  onClick={() => onPick(exercise.id)}
                  className="rounded-2xl bg-surface p-4 text-left"
                >
                  <span className="block text-lg font-bold wrap-break-word">{exercise.name}</span>
                  {last && (
                    <span className="mt-1 line-clamp-2 text-base text-muted">
                      {formatDate(last.day.date)}: {describeEntry(last.entry)}
                    </span>
                  )}
                </button>
              )
            })}
          </section>
        )
      })}
    </ScreenFrame>
  )
}

/** The groups in use: the standard ones in their usual order, then any others. */
function groupsOf(log: Log): string[] {
  const used = new Set(log.exercises.map((e) => e.group))
  return [...GROUPS.filter((g) => used.has(g)), ...[...used].filter((g) => !GROUPS.includes(g))]
}
