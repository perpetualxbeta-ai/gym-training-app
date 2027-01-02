import { useMemo, useState } from 'react'
import { formatDate, today } from '../../lib/date'
import { versionDetail, versionName } from '../../lib/version'
import { mergeActivity, type Activity } from '../activity/activity'
import { mergePain, type PainEntry } from '../activity/pain'
import { bigButton, SaveFailed, ScreenFrame } from './components'
import { readImport } from './importSheet'
import { mergeLog } from './log'
import type { Program } from './program'
import { SheetSection } from './SheetSection'
import type { Log } from './types'

interface DataScreenProps {
  log: Log
  activity: Activity
  program: Program | null
  pain: PainEntry[]
  saveFailed: boolean
  onBack: () => void
  /** Returns false if the device refused to save. */
  onImport: (log: Log) => boolean
  /** Returns false if the device refused to save. */
  onImportActivity: (activity: Activity) => boolean
  /** Returns false if the device refused to save. */
  onImportProgram: (program: Program) => boolean
  /** Returns false if the device refused to save. */
  onImportPain: (pain: PainEntry[]) => boolean
  onSheetConnected: (fromSheet: Log) => boolean
}

const isEmptyLog = (log: Log) => log.exercises.length === 0 && log.days.length === 0

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export function DataScreen(props: DataScreenProps) {
  const { log, activity, program, pain, saveFailed, onBack, onImport, onImportActivity } = props
  const { onImportProgram, onImportPain, onSheetConnected } = props
  const [source, setSource] = useState('')
  const [done, setDone] = useState('')
  const found = useMemo(() => (source.trim() ? readImport(source) : null), [source])

  const change = (text: string) => {
    setSource(text)
    setDone('')
  }

  const runImport = () => {
    if (!found) return
    const { log: next, added, skipped, guided } = mergeLog(log, found.log)
    if (!onImport(next)) return
    const nextActivity = found.activity && mergeActivity(activity, found.activity)
    if (nextActivity && !onImportActivity(nextActivity)) return
    // Ticks stay on exercises that the new program still has. A corrected copy keeps its start.
    const nextProgram = found.program && {
      ...found.program,
      startedOn:
        program?.title === found.program.title ? program.startedOn : found.program.startedOn,
      ticks: { ...found.program.ticks, ...program?.ticks },
    }
    if (nextProgram && !onImportProgram(nextProgram)) return
    const nextPain = mergePain(pain, found.pain ?? [])
    const pains = nextPain.length - pain.length
    if (pains > 0 && !onImportPain(nextPain)) return
    const timers = (nextActivity ?? activity).sessions.length - activity.sessions.length
    setSource('')
    setDone(
      (isEmptyLog(found.log) && found.pain?.length && timers === 0
        ? ''
        : `Added ${plural(added, 'record')}${timers > 0 ? ` and ${plural(timers, 'timer session')}` : ''}. `) +
        (found.pain?.length ? `Added ${plural(pains, 'pain record')}, shown in Activity, under Pain log.` : '') +
        (nextProgram ? ` Your weekly program is now “${nextProgram.title}”.` : '') +
        (guided > 0 ? ` Added guidance to ${plural(guided, 'exercise')}.` : '') +
        (skipped > 0 ? ` Left out ${skipped} already in your log.` : ''),
    )
  }

  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ ...log, activity, program, pain })], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `workout-log-${today()}.json`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }

  return (
    <ScreenFrame title="Import, back up, sync" onBack={onBack}>
      {saveFailed && <SaveFailed />}
      <section className="grid grid-cols-1 gap-3">
        <h2 className="text-xl font-bold">Import</h2>
        <p className="text-lg text-muted">
          Copy your whole spreadsheet, including the row of dates, and paste it here. Or choose a CSV
          or backup file. What you’ve already logged isn’t changed.
        </p>
        <textarea
          aria-label="Paste your records"
          placeholder="Paste here"
          value={source}
          onChange={(e) => change(e.target.value)}
          rows={5}
          spellCheck={false}
          className="w-full rounded-2xl bg-surface p-4 text-base placeholder:text-muted"
        />
        <label className={`${bigButton} cursor-pointer bg-raised focus-within:outline-3 focus-within:outline-white`}>
          Choose a file
          <input
            type="file"
            accept=".json,.csv,.tsv,.txt,application/json,text/*"
            className="sr-only"
            onChange={async (e) => {
              const input = e.currentTarget
              const file = input.files?.[0]
              if (file) change(await file.text())
              input.value = ''
            }}
          />
        </label>
        {source.trim() && !found && (
          <p role="alert" className="text-lg text-danger">
            This doesn’t look like a workout sheet or backup. The sheet needs a first row that starts
            with “Exercise” and has a date above each column.
          </p>
        )}
        {found && (
          <>
            <p className="rounded-2xl bg-surface p-4 text-lg">
              {!(isEmptyLog(found.log) && (found.program || found.pain?.length)) && (
                <>
                  Found {plural(found.log.exercises.length, 'exercise')} and {plural(found.log.days.length, 'day')}
                  {found.log.days.length > 0 &&
                    `, from ${formatDate(found.log.days.at(-1)!.date)} to ${formatDate(found.log.days[0].date)}`}
                  {found.activity &&
                    found.activity.sessions.length > 0 &&
                    `, and ${plural(found.activity.sessions.length, 'timer session')}`}
                  .
                </>
              )}
              {found.pain && found.pain.length > 0 && ` Found ${plural(found.pain.length, 'pain record')}.`}
              {found.program &&
                ` The weekly program “${found.program.title}” has ${plural(found.program.days.length, 'day')}.`}
              {found.program && program && ` It replaces “${program.title}”.`}
            </p>
            {found.undated.length > 0 && (
              <p role="alert" className="text-lg text-danger">
                Some records will be left out because their date couldn’t be read:{' '}
                {found.undated.join(', ')}. Write dates like 18 Oct 2026.
              </p>
            )}
            <button type="button" onClick={runImport} className={`${bigButton} bg-work`}>
              Import
            </button>
          </>
        )}
        {done && (
          <p role="status" className="rounded-2xl bg-surface p-4 text-lg">
            {done}
          </p>
        )}
      </section>

      <section className="mt-4 grid grid-cols-1 gap-3">
        <h2 className="text-xl font-bold">Back up</h2>
        <p className="text-lg text-muted">
          Clearing Chrome’s site data erases the log, your timer activity, pain entries and weekly program on this phone, so save a copy now and then. Import the file to
          restore them. Your saved timers aren’t included.
        </p>
        <button
          type="button"
          disabled={log.exercises.length === 0 && log.days.length === 0 && activity.sessions.length === 0 && pain.length === 0 && !program}
          onClick={download}
          className={`${bigButton} bg-raised`}
        >
          Download backup
        </button>
      </section>

      <div className="mt-4">
        <SheetSection onConnected={onSheetConnected} />
      </div>

      <section className="mt-4 grid grid-cols-1 gap-1">
        <h2 className="text-xl font-bold">{versionName}</h2>
        <p className="text-lg text-muted">{versionDetail}</p>
      </section>
    </ScreenFrame>
  )
}
