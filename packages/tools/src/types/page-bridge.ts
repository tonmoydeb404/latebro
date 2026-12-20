/**
 * The contract between page-aware tools (runtime: "page") and the host that can
 * reach the active tab. The extension implements it; the website provides none.
 *
 * Rules:
 * - Collectors only gather raw, JSON-serialisable data from the page.
 * - All analysis / rendering lives in `packages/tools/src/lib` as pure code.
 */

export type TPageInfo = {
  tabId: number
  url: string
  title: string
}

export type TPageMeta = {
  url: string
  title: string
  /** Every <meta>: name/property/http-equiv -> content, in document order. */
  meta: { key: string; content: string }[]
  /** <link rel=...> entries (canonical, icon, alternate, ...). */
  links: { rel: string; href: string; sizes?: string }[]
  /** Raw JSON-LD script bodies. */
  jsonLd: string[]
  lang: string | null
}

export type TPageHtml = {
  url: string
  title: string
  /** Full document HTML (rendered DOM, so JS-built content is included). */
  html: string
  /** HTML of the user's current selection, or null when nothing is selected. */
  selectionHtml: string | null
}

export type TRawPageColor = {
  css: string
  use: "text" | "background" | "border" | "svg"
  count: number
}

export type TPickedColor = { hex: string; at: number; url?: string }

export type TFontUse = {
  /** font-family stack as written in CSS, unquoted. */
  stack: string[]
  /** The family the browser most likely rendered. */
  rendered: string
  kind: "web" | "system" | "generic"
  size: number
  weight: string
  style: string
  lineHeight: string
  letterSpacing: string
  /** Characters of text drawn with this combination. */
  chars: number
  sample: string
}

export type TFontScan = {
  url: string
  uses: TFontUse[]
  faces: { family: string; weight: string; style: string; status: string }[]
  files: { url: string; ext: string }[]
  providers: { name: string; href: string }[]
}

export type TShotFrame = "none" | "card" | "browser"
export type TShotBackdrop =
  "transparent" | "paper" | "ink" | "mist" | "peach" | "sky" | "lilac" | "mint"
export type TShotSpacing = "none" | "snug" | "cozy" | "roomy"

/** How a finished capture is dressed up before download. */
export type TShotStyle = {
  frame: TShotFrame
  backdrop: TShotBackdrop
  spacing: TShotSpacing
}

export type TCaptureOptions = {
  scope: "full" | "visible"
  format: "png" | "jpeg"
  /** Look applied to the stitched image. Absent = raw pixels, as before. */
  style?: TShotStyle
}

export type TCaptureResult = {
  filename: string
  width: number
  height: number
  /** The page was taller than the browser can stitch, so the bottom is cut. */
  truncated: boolean
  screens: number
}

export type TPageBridge = {
  /** Info about the tab the user is looking at. */
  getPageInfo(): Promise<TPageInfo>
  /** Meta tags, link tags and JSON-LD of the active page. */
  getMeta(): Promise<TPageMeta>
  /** Rendered HTML of the active page, plus the current selection. */
  getPageHtml(): Promise<TPageHtml>
  /** Computed colors used on the page, tallied by property. */
  getPageColors(): Promise<TRawPageColor[]>
  /**
   * Starts the on-page eyedropper. Resolves once the overlay is up; the popup
   * closes when the user clicks the page, so picked colors go to the history.
   */
  startColorPicker(): Promise<void>
  /** Fonts rendered on the page: families, sizes, weights, files, providers. */
  scanFonts(): Promise<TFontScan>
  /**
   * Opens the Font Finder window inside the page (drag, hover to inspect,
   * click to select a font). The popup closes; the window stays. With
   * `inspect: true` the window opens already inspecting.
   */
  startFontPanel(options?: { inspect?: boolean }): Promise<void>
  /**
   * Outlines the page text rendered in one family (the popup's font list uses
   * this while a family is hovered). Null clears it. Optional: hosts without
   * page access don't implement it.
   */
  highlightFont?(family: string | null): Promise<void>
  /**
   * Captures the active tab and downloads the image. Runs in the background so
   * it survives the popup closing. `onProgress` gets the number of screens done.
   */
  captureScreenshot(
    opts: TCaptureOptions,
    onProgress?: (screensDone: number, totalScreens?: number) => void
  ): Promise<TCaptureResult>
  getColorHistory(): Promise<TPickedColor[]>
  clearColorHistory(): Promise<void>
  /**
   * Opens a browser-internal page (chrome://net-internals/#dns,
   * about:networking#dns) in a new tab. Hosts that cannot reach internal
   * pages reject.
   */
  openInternalPage(url: string): Promise<void>
  /**
   * Clears the browser's HTTP cache: cached files and the redirects saved
   * with them. Hosts without the browsingData API reject.
   */
  clearHttpCache(): Promise<void>
}

export class PageBridgeError extends Error {
  constructor(
    message: string,
    readonly code: "restricted-page" | "no-permission" | "failed"
  ) {
    super(message)
  }
}
