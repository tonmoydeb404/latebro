import { useCallback, useEffect, useRef, useState } from "react"

/** Copies text and reports which value was copied for ~1.4s (for "Copied" labels). */
export const useCopy = () => {
  const [copied, setCopied] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    []
  )
  const copy = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      return false
    }
    setCopied(text)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(null), 1400)
    return true
  }, [])
  return { copied, copy }
}
