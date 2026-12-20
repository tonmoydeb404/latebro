import { useEffect, useState } from "react"

export type Theme = "light" | "dark"

const KEY = "latebro:popup-theme"

/** Light unless the person chose dark. Never follows the system on its own. */
const read = (): Theme => {
  try {
    return localStorage.getItem(KEY) === "dark" ? "dark" : "light"
  } catch {
    return "light"
  }
}

export const useTheme = () => {
  const [theme, setTheme] = useState<Theme>(read)

  useEffect(() => {
    document.documentElement.className = theme
    try {
      localStorage.setItem(KEY, theme)
    } catch {
      // storage unavailable: the choice just won't be remembered
    }
    // The in-page tool windows read the choice from extension storage (they
    // can't see this localStorage). Best effort either way.
    try {
      void browser.storage.local.set({ [KEY]: theme })
    } catch {
      /* not in an extension context */
    }
  }, [theme])

  return {
    theme,
    toggle: () => setTheme((t) => (t === "light" ? "dark" : "light")),
  }
}
