import { useCallback, useState } from "react"

export const SCRATCHPAD_KEY = "latebro:scratchpad"
export const MAX_SNIPPETS = 200

export type TSnippet = {
  id: string
  title: string
  text: string
  pinned: boolean
  createdAt: number
  updatedAt: number
}

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`

/** A blank note with fresh timestamps (also used by the context-menu inbox). */
export const createSnippet = (text: string, title = ""): TSnippet => {
  const now = Date.now()
  return {
    id: newId(),
    title: title.trim(),
    text,
    pinned: false,
    createdAt: now,
    updatedAt: now,
  }
}

const isSnippet = (v: unknown): v is TSnippet => {
  if (!v || typeof v !== "object") return false
  const s = v as Record<string, unknown>
  return typeof s.id === "string" && typeof s.text === "string"
}

/** Coerces unknown data into snippets; ignores malformed entries. */
export const normalizeSnippets = (data: unknown): TSnippet[] => {
  if (!Array.isArray(data)) return []
  const now = Date.now()
  return data.filter(isSnippet).map((s) => ({
    id: s.id,
    title: typeof s.title === "string" ? s.title : "",
    text: s.text,
    pinned: s.pinned === true,
    createdAt: typeof s.createdAt === "number" ? s.createdAt : now,
    updatedAt: typeof s.updatedAt === "number" ? s.updatedAt : now,
  }))
}

const load = (): TSnippet[] => {
  try {
    const raw = localStorage.getItem(SCRATCHPAD_KEY)
    return raw ? normalizeSnippets(JSON.parse(raw)) : []
  } catch {
    return []
  }
}

/** Keeps at most MAX_SNIPPETS, dropping the oldest unpinned first. */
export const enforceLimit = (list: TSnippet[]): TSnippet[] => {
  let out = list
  while (out.length > MAX_SNIPPETS) {
    let idx = -1
    let oldest = Infinity
    out.forEach((s, i) => {
      if (!s.pinned && s.createdAt < oldest) {
        oldest = s.createdAt
        idx = i
      }
    })
    if (idx === -1) {
      // Everything is pinned: drop the oldest pinned one.
      idx = out.reduce((m, s, i) => (s.createdAt < out[m].createdAt ? i : m), 0)
    }
    out = out.filter((_, i) => i !== idx)
  }
  return out
}

export const useScratchpad = () => {
  const [snippets, setSnippets] = useState<TSnippet[]>(load)
  const [error, setError] = useState("")

  const commit = useCallback((next: TSnippet[]) => {
    const limited = enforceLimit(next)
    try {
      localStorage.setItem(SCRATCHPAD_KEY, JSON.stringify(limited))
      setError("")
    } catch {
      setError(
        "Could not save: browser storage is full or unavailable. Your changes are kept only until you close this view."
      )
    }
    setSnippets(limited)
  }, [])

  const add = useCallback(
    (text: string, title = ""): string => {
      const note = createSnippet(text, title)
      commit([note, ...snippets])
      return note.id
    },
    [commit, snippets]
  )

  /** Prepends notes queued by the extension's context menu, skipping ids
      that already exist. Returns how many were added. */
  const mergeIncoming = useCallback(
    (fresh: TSnippet[]): number => {
      const have = new Set(snippets.map((s) => s.id))
      const unique = fresh.filter((s) => !have.has(s.id))
      if (unique.length) commit([...unique, ...snippets])
      return unique.length
    },
    [commit, snippets]
  )

  const update = useCallback(
    (id: string, patch: Partial<Pick<TSnippet, "title" | "text">>) =>
      commit(
        snippets.map((s) =>
          s.id === id ? { ...s, ...patch, updatedAt: Date.now() } : s
        )
      ),
    [commit, snippets]
  )

  const togglePin = useCallback(
    (id: string) =>
      commit(
        snippets.map((s) => (s.id === id ? { ...s, pinned: !s.pinned } : s))
      ),
    [commit, snippets]
  )

  const remove = useCallback(
    (id: string) => commit(snippets.filter((s) => s.id !== id)),
    [commit, snippets]
  )

  const clearAll = useCallback(() => commit([]), [commit])

  const exportJson = useCallback(
    () =>
      JSON.stringify(
        { app: "latebro-scratchpad", version: 1, snippets },
        null,
        2
      ),
    [snippets]
  )

  /** Merges snippets from an export (by id). Returns how many were added. */
  const importJson = useCallback(
    (text: string): number => {
      const parsed: unknown = JSON.parse(text)
      const incoming = normalizeSnippets(
        Array.isArray(parsed)
          ? parsed
          : (parsed as { snippets?: unknown })?.snippets
      )
      const have = new Set(snippets.map((s) => s.id))
      const fresh = incoming.filter((s) => !have.has(s.id))
      if (fresh.length) commit([...snippets, ...fresh])
      return fresh.length
    },
    [commit, snippets]
  )

  return {
    snippets,
    error,
    add,
    mergeIncoming,
    update,
    togglePin,
    remove,
    clearAll,
    exportJson,
    importJson,
  }
}
