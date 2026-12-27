/** Filled in by vite.config.ts when the app is built, so it describes the build that is running. */
declare const __BUILD__: {
  /** How many commits the build contains, so it rises by itself. Null when built without git. */
  number: number | null
  commit: string | null
  /** ISO date and time. */
  builtAt: string
}

export const versionName = __BUILD__.number === null ? 'Unnumbered version' : `Version ${__BUILD__.number}`

const builtAt = new Date(__BUILD__.builtAt).toLocaleString('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export const versionDetail = `Built ${builtAt}${__BUILD__.commit ? ` from ${__BUILD__.commit}` : ''}`
