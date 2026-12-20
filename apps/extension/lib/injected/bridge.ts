import { COLOR_HISTORY_KEY } from "@workspace/tools/lib/color-picker-core"
import { scanFonts } from "@workspace/tools/lib/font-detect-dom"
import { setFontHighlight } from "@workspace/tools/lib/font-highlight-dom"
import { collectPageColors } from "@workspace/tools/lib/page-colors"
import {
  PageBridgeError,
  type TPickedColor,
  type TPageBridge,
} from "@workspace/tools/types/page-bridge"

const unavailable = async (): Promise<never> => {
  throw new PageBridgeError("Not available inside the page.", "failed")
}

/**
 * The bridge for tool components running inside an injected window. There is
 * no tab API here, so everything a window needs is collected from the page
 * itself; anything that needs the background goes through runtime messages.
 */
export function createPageBridge(): TPageBridge {
  return {
    getPageInfo: async () => ({
      tabId: 0,
      url: location.href,
      title: document.title,
    }),
    getMeta: unavailable,
    getPageHtml: unavailable,
    getPageColors: async () => collectPageColors(),
    startColorPicker: async () => {
      // The background relaunches the eyedropper; it stops this window first,
      // and the picker reopens it with the picked color.
      await browser.runtime.sendMessage({ type: "latebro:pick-color" })
    },
    scanFonts: async () => scanFonts(),
    startFontPanel: unavailable,
    highlightFont: async (family) => setFontHighlight(family),
    captureScreenshot: unavailable,
    getColorHistory: async () => {
      const got = await browser.storage.local.get(COLOR_HISTORY_KEY)
      return (got[COLOR_HISTORY_KEY] ?? []) as TPickedColor[]
    },
    clearColorHistory: async () => {
      await browser.storage.local.remove(COLOR_HISTORY_KEY)
    },
    openInternalPage: unavailable,
    clearHttpCache: unavailable,
  }
}
