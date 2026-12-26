import { useSyncExternalStore } from 'react'
import { parseLog } from './log'
import { fromRows, toRows } from './sheetRows'
import type { Log } from './types'

/**
 * Copies changed days to a Google Sheet through the script in scripts/google-sheet-sync.gs.
 * It lives outside React, so a copy still goes out after switching to the timer. Dates wait in
 * localStorage until the sheet confirms them, so logging works offline.
 */

export const LOG_KEY = 'gym.log.v1'
const LINK_KEY = 'gym.sheet.v1'
const PENDING_KEY = 'gym.sheet.pending.v1'
/** Lets a few sets go out together. */
const DELAY_MS = 4000
const RETRY_MS = 60_000
const TIMEOUT_MS = 45_000

interface SheetLink {
  url: string
  key: string
}

export interface SheetStatus {
  linked: boolean
  busy: boolean
  /** Days not yet in the sheet. */
  waiting: number
  error: string
}

export class SheetError extends Error {}

/* Storage */

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}

function write(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

function readLink(): SheetLink | null {
  const raw = read(LINK_KEY) as Partial<SheetLink> | null
  return typeof raw?.url === 'string' && typeof raw.key === 'string'
    ? { url: raw.url, key: raw.key }
    : null
}

/** Each waiting date with a mark that changes when the day is edited again. */
function readPending(): Record<string, string> {
  const raw = read(PENDING_KEY)
  return typeof raw === 'object' && raw !== null ? (raw as Record<string, string>) : {}
}

/* Status, for the screens */

let busy = false
let error = ''
let status: SheetStatus = makeStatus()
const listeners = new Set<() => void>()

function makeStatus(): SheetStatus {
  return {
    linked: readLink() !== null,
    busy,
    waiting: Object.keys(readPending()).length,
    error,
  }
}

function announce() {
  status = makeStatus()
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useSheetStatus = () => useSyncExternalStore(subscribe, () => status)

/* Talking to the script */

/** The web app address, or null if it's something else, such as the sheet's own address. */
export function readScriptUrl(source: string): string | null {
  const match = /^https:\/\/script\.google\.com\/[\w./-]+\/exec$/.exec(source.trim())
  return match?.[0] ?? null
}

async function send(link: SheetLink, body: Record<string, unknown>): Promise<{ rows?: unknown }> {
  let result: { ok?: boolean; error?: string; rows?: unknown }
  try {
    // A plain string body: Apps Script can't answer the browser's check for other types.
    const response = await fetch(link.url, {
      method: 'POST',
      body: JSON.stringify({ ...body, key: link.key }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    result = await response.json()
  } catch {
    throw new SheetError(
      navigator.onLine
        ? 'Couldn’t reach the sheet. Check that the script is deployed with access for “Anyone”.'
        : 'You’re offline.',
    )
  }
  if (result.ok) return result
  throw new SheetError(
    result.error === 'key'
      ? 'The key doesn’t match the one in the script.'
      : `The sheet reported a problem: ${result.error ?? 'unknown'}`,
  )
}

let timer: number | undefined

function schedule(delay: number) {
  window.clearTimeout(timer)
  timer = window.setTimeout(() => void syncNow(), delay)
}

export async function syncNow(): Promise<void> {
  const link = readLink()
  const sent = readPending()
  const dates = Object.keys(sent)
  if (busy || !link || dates.length === 0) return
  window.clearTimeout(timer)
  busy = true
  announce()
  try {
    // Read at the last moment, so the newest version goes out. A deleted day sends no rows.
    await send(link, { action: 'save', dates, rows: toRows(parseLog(read(LOG_KEY)), dates) })
    // A day edited while this was on its way stays waiting.
    const left = Object.entries(readPending()).filter(([date, mark]) => sent[date] !== mark)
    write(PENDING_KEY, Object.fromEntries(left))
    error = ''
  } catch (e) {
    error = e instanceof SheetError ? e.message : String(e)
  }
  busy = false
  announce()
  if (Object.keys(readPending()).length > 0) schedule(error ? RETRY_MS : DELAY_MS)
}

/** Call after the log has been saved on the phone. */
export function markChanged(dates: string[]) {
  if (dates.length === 0 || !readLink()) return
  const mark = Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
  write(PENDING_KEY, { ...readPending(), ...Object.fromEntries(dates.map((d) => [d, mark])) })
  announce()
  schedule(DELAY_MS)
}

/** Links the sheet and returns what it already holds, to be merged into the phone's log. */
export async function connectSheet(url: string, key: string): Promise<Log> {
  const link = { url, key: key.trim() }
  const { rows } = await send(link, { action: 'load' })
  if (!write(LINK_KEY, link)) throw new SheetError('This phone’s storage is full or blocked.')
  error = ''
  announce()
  return fromRows(rows)
}

/** Stops copying. The sheet and the phone both keep what they have. */
export function disconnectSheet() {
  window.clearTimeout(timer)
  write(LINK_KEY, null)
  write(PENDING_KEY, null)
  error = ''
  announce()
}

/** Sends anything left over from last time, and again whenever the phone is back online. */
window.addEventListener('online', () => void syncNow())
document.addEventListener('visibilitychange', () => {
  // Also on hiding: the phone often goes into a pocket right after a set.
  void syncNow()
})
schedule(DELAY_MS)
