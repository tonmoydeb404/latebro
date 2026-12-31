/** Why the extension can or cannot work with the active tab. */
export type PageAccess = "ok" | "file-blocked" | "restricted"

export const isFirefox = () => navigator.userAgent.includes("Firefox")

/**
 * Asks the browser rather than guessing from the address: it also catches the
 * extension store, built-in viewers and anything else that refuses scripts.
 */
export async function checkPageAccess(): Promise<PageAccess> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true })
  if (!tab?.id) return "restricted"
  try {
    await browser.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => true,
    })
    return "ok"
  } catch {
    if (!tab.url?.startsWith("file:")) return "restricted"
    const allowed = await browser.extension.isAllowedFileSchemeAccess()
    return allowed ? "restricted" : "file-blocked"
  }
}

/** Latebro's own page in the browser's settings, where file access lives. */
export const openExtensionSettings = () =>
  browser.tabs.create({ url: `chrome://extensions/?id=${browser.runtime.id}` })
