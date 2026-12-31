import type { DocKind } from "@workspace/tools/lib/doc-tree"

/**
 * Hands the JSON/XML document in the active tab to the viewer page. Runs from
 * the popup, so `activeTab` covers it: no host permissions, and nothing is
 * read until the person clicks the toolbar icon.
 */

export type ViewerDoc = { kind: DocKind; url: string; text: string }

export type ConvertResult =
  | "converted"
  | "none"
  /** Already viewed in this tab and came back: offer, don't force. */
  | "offer"
  /** Looks like JSON or XML, but the page would not hand it over. */
  | "unreadable"
  | "file-blocked"
  | "too-large"

const SEEN = "latebro:viewed:"
const looksLikeDocument = (url: string) =>
  /\.(json|geojson|xml)$/i.test(url.split(/[?#]/)[0]!)

const PREFIX = "latebro:doc:"

export const readViewerDoc = async (id: string): Promise<ViewerDoc | null> => {
  const key = PREFIX + id
  const got = await browser.storage.session.get(key)
  return (got[key] as ViewerDoc | undefined) ?? null
}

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

const save = async (key: string, doc: ViewerDoc) => {
  try {
    await browser.storage.session.set({ [key]: doc })
  } catch {
    // Session storage is full: drop older documents and try once more.
    const all = await browser.storage.session.get(null)
    await browser.storage.session.remove(
      Object.keys(all).filter((k) => k.startsWith(PREFIX))
    )
    await browser.storage.session.set({ [key]: doc })
  }
}

export async function convertActiveTab(
  opts: { force?: boolean } = {}
): Promise<ConvertResult> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true })
  if (!tab?.id || !tab.url) return "none"
  const url = tab.url

  let found: ReturnType<typeof grabDocument> = null
  try {
    const [res] = await browser.scripting.executeScript({
      target: { tabId: tab.id },
      func: grabDocument,
    })
    found = res?.result ?? null
  } catch {
    // Restricted page, or a local file without file access.
    if (!looksLikeDocument(url)) return "none"
    if (url.startsWith("file:")) {
      const allowed = await browser.extension.isAllowedFileSchemeAccess()
      if (!allowed) return "file-blocked"
    }
    return "unreadable"
  }
  if (!found?.text.trim()) return "none"

  // Coming back to the original must not trap the person in the viewer, or
  // no other tool could ever be used on this page.
  const seen = SEEN + tab.id
  if (!opts.force) {
    const got = await browser.storage.session.get(seen)
    if (got[seen] === url) return "offer"
  }

  const id = crypto.randomUUID()
  try {
    await save(PREFIX + id, { ...found, url })
  } catch {
    return "too-large"
  }
  await browser.storage.session.set({ [seen]: url })
  // The source address travels too, so the viewer can offer it again even
  // after the document itself is gone from memory.
  await browser.tabs.update(tab.id, {
    url: browser.runtime.getURL(
      `/viewer.html?src=${encodeURIComponent(url)}#${id}`
    ),
  })
  return "converted"
}
