import {
  PageBridgeError,
  type TPageBridge,
  type TPageInfo,
} from "@workspace/tools/types/page-bridge"

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/**
 * A harmless stand-in for the browser tab. The landing pages hand it to the
 * real tool components, so the demo is the actual tool running on sample
 * data. Nothing here reads a page, saves, downloads or leaves the browser:
 * every method resolves with sample data or does nothing.
 */
export const createMockBridge = (
  info: TPageInfo,
  overrides: Partial<TPageBridge> = {}
): TPageBridge => {
  const unavailable = async (): Promise<never> => {
    await wait(0)
    throw new PageBridgeError("Not part of this demo.", "failed")
  }
  return {
    getPageInfo: async () => info,
    getMeta: unavailable,
    getPageHtml: unavailable,
    getPageColors: async () => [],
    startColorPicker: async () => {},
    scanFonts: unavailable,
    startFontPanel: async () => {},
    captureScreenshot: unavailable,
    getColorHistory: async () => [],
    clearColorHistory: async () => {},
    openInternalPage: unavailable,
    clearHttpCache: unavailable,
    ...overrides,
  }
}

export { wait }
