import { COLOR_HISTORY_KEY } from "@workspace/tools/lib/color-picker-core"
import { launchColorPicker } from "./color-picker"
import {
  PageBridgeError,
  type TPageBridge,
  type TCaptureOptions,
  type TCaptureResult,
  type TFontScan,
  type TPageHtml,
  type TPageInfo,
  type TPageMeta,
  type TPickedColor,
  type TRawPageColor,
} from "@workspace/tools/types/page-bridge"

async function activeTab() {
  // Outside the extension (e.g. the popup served as a plain page) there is no
  // tabs API at all; say that plainly instead of leaking a TypeError.
  if (!browser?.tabs?.query) {
    throw new PageBridgeError(
      "This tool needs the Latebro extension.",
      "restricted-page"
    )
  }
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true })
  if (!tab?.id || !tab.url) {
    throw new PageBridgeError("No active tab", "failed")
  }
  // Browser-internal and store pages can't be scripted.
  if (!/^https?:|^file:/.test(tab.url)) {
    throw new PageBridgeError(
      "This page can't be inspected (browser or store page).",
      "restricted-page"
    )
  }
  return { id: tab.id, url: tab.url, title: tab.title ?? "" }
}

/**
 * Runs `func` inside the active tab and returns its result. `func` is
 * serialised, so it must be self-contained (no closures, no imports).
 * Works with `activeTab`: no host permissions needed.
 */
async function runInPage<T>(func: () => T): Promise<T> {
  const tab = await activeTab()
  try {
    const [res] = await browser.scripting.executeScript({
      target: { tabId: tab.id },
      func,
    })
    return res?.result as T
  } catch (e) {
    throw new PageBridgeError(
      e instanceof Error ? e.message : "Script injection failed",
      "no-permission"
    )
  }
}

export const extensionBridge: TPageBridge = {
  async getPageInfo(): Promise<TPageInfo> {
    const t = await activeTab()
    return { tabId: t.id, url: t.url, title: t.title }
  },

  getMeta(): Promise<TPageMeta> {
    return runInPage(() => {
      const meta = [...document.querySelectorAll("meta")]
        .map((m) => ({
          key:
            m.getAttribute("property") ||
            m.getAttribute("name") ||
            m.getAttribute("http-equiv") ||
            "",
          content: m.getAttribute("content") ?? "",
        }))
        .filter((m) => m.key)
      const links = [...document.querySelectorAll("link[rel]")].map((l) => ({
        rel: l.getAttribute("rel") ?? "",
        href: (l as HTMLLinkElement).href,
        sizes: l.getAttribute("sizes") ?? undefined,
      }))
      const jsonLd = [
        ...document.querySelectorAll('script[type="application/ld+json"]'),
      ].map((s) => s.textContent ?? "")
      return {
        url: location.href,
        title: document.title,
        meta,
        links,
        jsonLd,
        lang: document.documentElement.lang || null,
      }
    })
  },

  getPageHtml(): Promise<TPageHtml> {
    return runInPage(() => {
      const sel = window.getSelection()
      let selectionHtml: string | null = null
      if (sel && !sel.isCollapsed && sel.rangeCount) {
        const box = document.createElement("div")
        for (let i = 0; i < sel.rangeCount; i++) {
          box.appendChild(sel.getRangeAt(i).cloneContents())
        }
        selectionHtml = box.innerHTML || null
      }
      return {
        url: location.href,
        title: document.title,
        html: document.documentElement.outerHTML,
        selectionHtml,
      }
    })
  },

  /** Colors the page paints with, collected by the shared page collector. */
  async getPageColors(): Promise<TRawPageColor[]> {
    const tab = await activeTab()
    try {
      await browser.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["/page-colors.js"],
      })
      const [res] = await browser.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          const w = window as unknown as { __latebroPageColors?: unknown }
          const r = w.__latebroPageColors
          delete w.__latebroPageColors
          return r
        },
      })
      return (res?.result as TRawPageColor[]) ?? []
    } catch (e) {
      throw new PageBridgeError(
        e instanceof Error ? e.message : "Color scan failed",
        "no-permission"
      )
    }
  },

  async scanFonts(): Promise<TFontScan> {
    const tab = await activeTab()
    try {
      await browser.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["/font-scan.js"],
      })
      const [res] = await browser.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          const w = window as unknown as { __latebroFontScan?: unknown }
          const r = w.__latebroFontScan
          delete w.__latebroFontScan
          return r
        },
      })
      const scan = res?.result as TFontScan | undefined
      if (!scan?.uses) {
        throw new PageBridgeError(
          "Could not read the fonts on this page.",
          "failed"
        )
      }
      return scan
    } catch (e) {
      if (e instanceof PageBridgeError) throw e
      throw new PageBridgeError(
        e instanceof Error ? e.message : "Font scan failed",
        "no-permission"
      )
    }
  },

  /** Opens the Font Finder window inside the page. The popup closes. */
  async startFontPanel(options?: { inspect?: boolean }) {
    await browser.runtime.sendMessage({
      type: "latebro:open-panel",
      panel: "font",
      inspect: options?.inspect === true,
    })
  },

  /**
   * Outlines the text on the page that is rendered in one family, so the
   * popup's font list can point at it. Null clears the highlight.
   */
  async highlightFont(family: string | null) {
    const tab = await activeTab()
    await browser.scripting.executeScript({
      target: { tabId: tab.id },
      func: (fam: string | null) => {
        ;(
          window as unknown as { __latebroFontHighlightFamily?: string | null }
        ).__latebroFontHighlightFamily = fam
      },
      args: [family],
    })
    await browser.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["/font-highlight.js"],
    })
  },

  async captureScreenshot(opts: TCaptureOptions, onProgress) {
    const listener = (msg: unknown) => {
      const m = msg as { type?: string; screens?: number; total?: number }
      if (m?.type === "latebro:capture-progress" && m.screens) {
        onProgress?.(m.screens, m.total)
      }
    }
    browser.runtime.onMessage.addListener(listener)
    try {
      const res = (await browser.runtime.sendMessage({
        type: "latebro:capture",
        opts,
      })) as
        | { ok: true; result: TCaptureResult }
        | { ok: false; error: string }
        | undefined
      if (!res?.ok) {
        throw new PageBridgeError(res?.error ?? "Capture failed", "failed")
      }
      return res.result
    } finally {
      browser.runtime.onMessage.removeListener(listener)
    }
  },

  async startColorPicker() {
    try {
      await launchColorPicker()
    } catch (e) {
      throw new PageBridgeError(
        e instanceof Error ? e.message : "Could not start the picker",
        "failed"
      )
    }
  },

  async getColorHistory(): Promise<TPickedColor[]> {
    const got = await browser.storage.local.get(COLOR_HISTORY_KEY)
    return (got[COLOR_HISTORY_KEY] ?? []) as TPickedColor[]
  },

  async clearColorHistory() {
    await browser.storage.local.remove(COLOR_HISTORY_KEY)
  },

  /** Internal pages (chrome://net-internals, about:networking) open fine in
   * tabs; they just can't be scripted. */
  async openInternalPage(url: string) {
    if (!browser?.tabs?.create) {
      throw new PageBridgeError(
        "This tool needs the Latebro extension.",
        "restricted-page"
      )
    }
    try {
      await browser.tabs.create({ url })
    } catch {
      throw new PageBridgeError(
        `The browser blocked opening ${url}. Type it in the address bar instead.`,
        "failed"
      )
    }
  },

  /** Clears the HTTP cache: cached files and the redirects saved with them. */
  async clearHttpCache() {
    if (!browser?.browsingData?.remove) {
      throw new PageBridgeError(
        "This browser can't clear its cache from an extension.",
        "no-permission"
      )
    }
    try {
      await browser.browsingData.remove({}, { cache: true })
    } catch (e) {
      throw new PageBridgeError(
        e instanceof Error ? e.message : "Clearing the cache failed",
        "failed"
      )
    }
  },
}
