import { useCallback, useState } from "react"

/**
 * State that survives reloads. Tools render client-side only, so reading
 * localStorage during the first render is safe.
 */
export function usePersisted<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw === null ? initial : (JSON.parse(raw) as T)
    } catch {
      return initial
    }
  })
  const set = useCallback(
    (next: T) => {
      setValue(next)
      try {
        localStorage.setItem(key, JSON.stringify(next))
      } catch {
        // Storage full or blocked: keep working in memory.
      }
    },
    [key]
  )
  return [value, set] as const
}
