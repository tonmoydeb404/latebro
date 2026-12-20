import {
  createSnippet,
  normalizeSnippets,
  type TSnippet,
} from "./clipboard-scratchpad-store"

/**
 * Handoff from the extension's context menu to the popup's Notes tool.
 *
 * The service worker has no localStorage (where notes live), so a queued
 * clip waits in `browser.storage.local` until Notes is opened next and
 * `takeScratchpadInbox` merges it into the list. Outside the extension
 * (the website) there is no extension storage and every call is a no-op.
 */
export const SCRATCHPAD_INBOX_KEY = "latebro:scratchpad:inbox"

type TStorageArea = {
  get(keys?: string | string[] | null): Promise<Record<string, unknown>>
  set(items: Record<string, unknown>): Promise<void>
  remove(keys: string | string[]): Promise<void>
}

/** Chrome exposes `chrome`, Firefox `browser`; both only in extension pages. */
const storageLocal = (): TStorageArea | undefined => {
  const g = globalThis as {
    browser?: { storage?: { local?: TStorageArea } }
    chrome?: { storage?: { local?: TStorageArea } }
  }
  return g.browser?.storage?.local ?? g.chrome?.storage?.local
}

/** Queues a selection as a note. Dropped when empty or storage is broken. */
export const queueScratchpadNote = async (
  text: string,
  title = ""
): Promise<void> => {
  const trimmed = text.trim()
  const store = storageLocal()
  if (!trimmed || !store) return
  try {
    const got = await store.get(SCRATCHPAD_INBOX_KEY)
    const queued = normalizeSnippets(got[SCRATCHPAD_INBOX_KEY])
    await store.set({
      [SCRATCHPAD_INBOX_KEY]: [...queued, createSnippet(trimmed, title)],
    })
  } catch {
    // Storage unavailable: the clip is dropped rather than half-saved.
  }
}

/** Reads and clears the queue. Always empty outside the extension. */
export const takeScratchpadInbox = async (): Promise<TSnippet[]> => {
  const store = storageLocal()
  if (!store) return []
  try {
    const got = await store.get(SCRATCHPAD_INBOX_KEY)
    const queued = normalizeSnippets(got[SCRATCHPAD_INBOX_KEY])
    if (queued.length) await store.remove(SCRATCHPAD_INBOX_KEY)
    return queued
  } catch {
    return []
  }
}
