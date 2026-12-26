import { useCallback, useState } from 'react'

function read<T>(key: string, parse: (raw: unknown) => T): T {
  try {
    return parse(JSON.parse(localStorage.getItem(key) ?? 'null'))
  } catch {
    return parse(null)
  }
}

/**
 * State mirrored to localStorage. `parse` receives whatever was stored (or null) and must
 * return a valid value. The setter returns false if the device refused to save.
 */
export function useStoredState<T>(key: string, parse: (raw: unknown) => T) {
  const [value, setValue] = useState(() => read(key, parse))

  const save = useCallback(
    (next: T): boolean => {
      setValue(next)
      try {
        localStorage.setItem(key, JSON.stringify(next))
        return true
      } catch {
        return false
      }
    },
    [key],
  )

  return [value, save] as const
}
