/**
 * Turns the JSON/XML document in the active tab into an editor, in place. Runs
 * from the popup, so `activeTab` covers it: no host permissions, and nothing
 * is read until the person clicks the toolbar icon.
 */

export type ConvertResult =
  | "converted"
  | "none"
  /** The editor was closed on this page: offer to bring it back. */
  | "offer"
  /** Looks like JSON or XML, but the page would not hand it over. */
  | "unreadable"
  | "file-blocked"

const looksLikeDocument = (url: string) =>
  /\.(json|geojson|xml)$/i.test(url.split(/[?#]/)[0]!)

/** Injected into the page, so it must not reference anything outside itself. */
function grabDocument(): { kind: "json" | "xml"; text: string } | null {
  const type = document.contentType.toLowerCase()
  const path = location.pathname.toLowerCase()
  // Raw file hosts often serve both as text/plain: go by the extension there.
  const plain = type === "text/plain"

  if (
    /^(application|text)\/([\w.-]+\+)?json$/.test(type) ||
    (plain && /\.(json|geojson)$/.test(path))
  ) {
    const pre = document.querySelector("body > pre")
    return pre ? { kind: "json", text: pre.textContent ?? "" } : null
  }

  const xml =
    /^(application|text)\/([\w.-]+\+)?xml$/.test(type) &&
    type !== "application/xhtml+xml"
  if (!xml && !(plain && path.endsWith(".xml"))) return null

  if (plain) {
    const pre = document.querySelector("body > pre")
    return pre ? { kind: "xml", text: pre.textContent ?? "" } : null
  }
  // Chrome's built-in XML tree moves the original nodes into a hidden div.
  const moved = document.getElementById("webkit-xml-viewer-source-xml")
  const nodes = moved
    ? Array.from(moved.childNodes)
    : Array.from(document.childNodes)
  const serializer = new XMLSerializer()
  return {
    kind: "xml",
    text: nodes.map((n) => serializer.serializeToString(n)).join("\n"),
  }
}

type Page = {
  __latebroDoc?: { visible: boolean; show: () => void }
  __latebroDocInput?: unknown
}

export async function convertActiveTab(
  opts: { force?: boolean } = {}
): Promise<ConvertResult> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true })
  if (!tab?.id || !tab.url) return "none"
  const url = tab.url
  const target = { tabId: tab.id }

  try {
    // Already an editor here (possibly closed)? Keep it, edits and all.
    const [state] = await browser.scripting.executeScript({
      target,
      args: [!!opts.force],
      func: (force: boolean) => {
        const doc = (window as unknown as Page).__latebroDoc
        if (!doc) return null
        if (doc.visible) return "open"
        if (!force) return "closed"
        doc.show()
        return "shown"
      },
    })
    if (state?.result === "open") return "none"
    if (state?.result === "closed") return "offer"
    if (state?.result === "shown") return "converted"

    const [res] = await browser.scripting.executeScript({
      target,
      func: grabDocument,
    })
    const found = res?.result
    if (!found?.text.trim()) return "none"

    // A file injection takes no arguments, so the text is handed over first.
    await browser.scripting.executeScript({
      target,
      args: [found],
      func: (input: unknown) => {
        ;(window as unknown as Page).__latebroDocInput = input
      },
    })
    // The background finishes the job, so the popup can close right away
    // instead of staying up while the editor loads.
    void browser.runtime.sendMessage({
      type: "latebro:open-document",
      tabId: target.tabId,
    })
    return "converted"
  } catch (e) {
    console.warn("document editor:", e)
    // Restricted page, or a local file without file access.
    if (!looksLikeDocument(url)) return "none"
    if (url.startsWith("file:")) {
      const allowed = await browser.extension.isAllowedFileSchemeAccess()
      if (!allowed) return "file-blocked"
    }
    return "unreadable"
  }
}
