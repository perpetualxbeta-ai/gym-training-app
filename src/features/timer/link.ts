import { newId, parseTimers } from './config'
import type { TimerConfig } from './types'

const PREFIX = '#add='

/**
 * Reads a timer from a link such as `https://app.example/#add=<base64url JSON>` and clears
 * it from the address, so a reload doesn't offer it again. Links are made by
 * `npm run link`. The part after # never leaves the phone.
 */
export function takeLinkedTimer(): TimerConfig | null {
  if (!location.hash.startsWith(PREFIX)) return null
  const encoded = location.hash.slice(PREFIX.length)
  history.replaceState(history.state, '', location.pathname + location.search)
  try {
    const binary = atob(encoded.replaceAll('-', '+').replaceAll('_', '/'))
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
    const [timer] = parseTimers([JSON.parse(new TextDecoder().decode(bytes))])
    return timer ? { ...timer, id: newId() } : null
  } catch {
    return null
  }
}
