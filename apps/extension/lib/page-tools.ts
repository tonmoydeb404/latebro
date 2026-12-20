/**
 * One Latebro tool overlay per page. Every overlay (eyedropper, picked-color
 * panel, font hover) registers a stop function on `window.__latebroToolStop`;
 * a new launch calls it first, so tools never stack on top of each other.
 */

const activeTabId = async (): Promise<number | null> => {
  try {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true })
    return tab?.id ?? null
  } catch {
    return null
  }
}

/** Stops any running Latebro overlay in the active tab. Never throws. */
export async function stopActivePageTool() {
  const tabId = await activeTabId()
  if (tabId === null) return
  try {
    await browser.scripting.executeScript({
      target: { tabId },
      func: () => {
        const w = window as unknown as { __latebroToolStop?: () => void }
        try {
          w.__latebroToolStop?.()
        } catch {
          /* the overlay is already gone */
        }
        delete w.__latebroToolStop
      },
    })
  } catch {
    /* the page can't be scripted; there is nothing to stop */
  }
}
