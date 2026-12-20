import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"

type HomeSearch = {
  query: string
  setQuery: (query: string) => void
  /** Callback ref for each search input; both stay in sync. */
  registerInput: (slot: "page" | "sidebar", el: HTMLInputElement | null) => void
  clearQuery: () => void
}

const HomeSearchContext = createContext<HomeSearch | null>(null)

/**
 * Shared search state for the home surface: the sidebar input and the page
 * input mirror each other, and / or ⌘K focuses whichever is on screen.
 */
export function HomeSearchProvider({ children }: { children: ReactNode }) {
  const [query, setQuery] = useState("")
  const inputs = useRef<{
    page: HTMLInputElement | null
    sidebar: HTMLInputElement | null
  }>({ page: null, sidebar: null })

  const registerInput = useCallback(
    (slot: "page" | "sidebar", el: HTMLInputElement | null) => {
      inputs.current[slot] = el
    },
    []
  )

  const clearQuery = useCallback(() => setQuery(""), [])

  useEffect(() => {
    const focus = () => {
      const desktop = window.matchMedia("(min-width: 768px)").matches
      const el =
        (desktop ? inputs.current.sidebar : inputs.current.page) ??
        inputs.current.page ??
        inputs.current.sidebar
      el?.focus()
    }
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null
      const typing =
        el instanceof HTMLInputElement ||
        el instanceof HTMLTextAreaElement ||
        el?.isContentEditable
      if (
        (e.key === "k" && (e.metaKey || e.ctrlKey)) ||
        (e.key === "/" && !typing)
      ) {
        e.preventDefault()
        focus()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  return (
    <HomeSearchContext.Provider
      value={{ query, setQuery, registerInput, clearQuery }}
    >
      {children}
    </HomeSearchContext.Provider>
  )
}

export function useHomeSearch(): HomeSearch {
  const ctx = useContext(HomeSearchContext)
  if (!ctx) throw new Error("useHomeSearch must be used inside HomeSearchProvider")
  return ctx
}
