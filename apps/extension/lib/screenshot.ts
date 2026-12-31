import {
  CAPTURE_INTERVAL_MS,
  hostOf,
  maxHeightPx,
  screenshotFileName,
} from "@workspace/tools/lib/screenshot-core"
import {
  composeStyledShot,
  resolveShotStyle,
} from "@workspace/tools/lib/screenshot-style"
import type {
  TCaptureOptions,
  TCaptureResult,
} from "@workspace/tools/types/page-bridge"

/**
 * Full-page capture by scrolling and stitching `captureVisibleTab` frames.
 * Runs in the background (survives the popup closing). Needs `activeTab`,
 * `scripting` and `downloads`.
 *
 * Page-side functions below are serialised by executeScript, so each must be
 * self-contained.
 */

type Metrics = { vw: number; vh: number; height: number }
type Pos = { scrollY: number; height: number }

const pagePrepare = (): Metrics => {
  const w = window as unknown as { __latebroShot?: unknown }
  const style = document.createElement("style")
  style.textContent =
    "html{scroll-behavior:auto!important;scrollbar-width:none!important}html::-webkit-scrollbar,body::-webkit-scrollbar{display:none!important}"
  document.documentElement.appendChild(style)
  w.__latebroShot = {
    style,
    x: window.scrollX,
    y: window.scrollY,
    hidden: [] as [HTMLElement, string, string][],
  }
  return {
    vw: window.innerWidth,
    vh: window.innerHeight,
    height: Math.max(
      document.documentElement.scrollHeight,
      document.body?.scrollHeight ?? 0
    ),
  }
}

const pageScrollTo = (y: number): Promise<Pos> => {
  window.scrollTo(0, y)
  return new Promise((resolve) =>
    requestAnimationFrame(() =>
      setTimeout(
        () =>
          resolve({
            scrollY: window.scrollY,
            height: Math.max(
              document.documentElement.scrollHeight,
              document.body?.scrollHeight ?? 0
            ),
          }),
        200 // let lazy images and scroll effects settle
      )
    )
  )
}

const pageHideFixed = () => {
  const s = (
    window as unknown as {
      __latebroShot: { hidden: [HTMLElement, string, string][] }
    }
  ).__latebroShot
  document.querySelectorAll<HTMLElement>("*").forEach((el) => {
    const p = getComputedStyle(el).position
    if (p === "fixed" || p === "sticky") {
      s.hidden.push([
        el,
        el.style.getPropertyValue("visibility"),
        el.style.getPropertyPriority("visibility"),
      ])
      el.style.setProperty("visibility", "hidden", "important")
    }
  })
}

const pageRestore = () => {
  const w = window as unknown as {
    __latebroShot?: {
      style: HTMLElement
      x: number
      y: number
      hidden: [HTMLElement, string, string][]
    }
  }
  const s = w.__latebroShot
  if (!s) return
  s.style.remove()
  for (const [el, v, prio] of s.hidden) {
    if (v) el.style.setProperty("visibility", v, prio)
    else el.style.removeProperty("visibility")
  }
  window.scrollTo(s.x, s.y)
  delete w.__latebroShot
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export const blobToUrl = (blob: Blob): Promise<string> => {
  if (typeof URL.createObjectURL === "function") {
    return Promise.resolve(URL.createObjectURL(blob))
  }
  // Chrome service workers have no object URLs: fall back to a data URL.
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result as string)
    r.onerror = () => reject(r.error)
    r.readAsDataURL(blob)
  })
}

export async function captureTab(
  opts: TCaptureOptions,
  onProgress?: (screensDone: number, totalScreens?: number) => void
): Promise<TCaptureResult> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true })
  if (!tab?.id || !tab.url || !/^https?:|^file:/.test(tab.url)) {
    throw new Error("This page can't be captured (browser or store page).")
  }
  const tabId = tab.id
  const windowId = tab.windowId
  const run = async <T, A extends unknown[]>(
    func: (...a: A) => T,
    args?: A
  ): Promise<Awaited<T>> => {
    const [res] = await browser.scripting.executeScript({
      target: { tabId },
      func: func as never,
      args: (args ?? []) as never,
    })
    return res?.result as Awaited<T>
  }

  const format = opts.format === "jpeg" ? "jpeg" : "png"
  const grab = async () => {
    const [current] = await browser.tabs.query({ active: true, windowId })
    if (current?.id !== tabId) {
      throw new Error(
        "Capture stopped: the tab was switched. Keep it in front."
      )
    }
    const url = await browser.tabs.captureVisibleTab(windowId, {
      format: "png",
    })
    return createImageBitmap(await (await fetch(url)).blob())
  }

  let metrics: Metrics | null = null
  let canvas!: OffscreenCanvas
  let ctx!: OffscreenCanvasRenderingContext2D
  let ready = false
  let scale = 1
  let capPx = 0
  let drawnH = 0
  let truncated = false
  let screens = 0

  try {
    metrics = await run(pagePrepare)
    await sleep(250)
    const full = opts.scope === "full"
    let y = 0
    // Safety valve against endless-scroll pages.
    for (let i = 0; i < 200; i++) {
      const pos = await run(pageScrollTo, [y])
      await sleep(CAPTURE_INTERVAL_MS)
      const bmp = await grab()
      if (!ready) {
        scale = bmp.width / metrics.vw
        capPx = maxHeightPx(bmp.width)
        const want = Math.min(
          capPx,
          Math.round((full ? pos.height : metrics.vh) * scale)
        )
        canvas = new OffscreenCanvas(bmp.width, Math.max(want, bmp.height))
        ctx = canvas.getContext("2d")!
        ready = true
      }
      // The page grew while scrolling (lazy content): enlarge the canvas.
      const needed = Math.min(
        capPx,
        Math.round(Math.max(pos.height, pos.scrollY + metrics.vh) * scale)
      )
      if (full && needed > canvas.height) {
        const bigger: OffscreenCanvas = new OffscreenCanvas(
          canvas.width,
          needed
        )
        const bctx: OffscreenCanvasRenderingContext2D = bigger.getContext("2d")!
        bctx.drawImage(canvas, 0, 0)
        canvas = bigger
        ctx = bctx
      }
      const dy = Math.round(pos.scrollY * scale)
      ctx.drawImage(bmp, 0, dy)
      drawnH = Math.max(drawnH, Math.min(dy + bmp.height, canvas.height))
      bmp.close()
      screens++
      onProgress?.(
        screens,
        full ? Math.max(screens, Math.ceil(pos.height / metrics.vh)) : 1
      )

      if (!full) break
      if (screens === 1) await run(pageHideFixed)
      const bottom = pos.scrollY + metrics.vh
      if (bottom >= pos.height - 1) break
      if (Math.round(bottom * scale) >= capPx) {
        truncated = true
        break
      }
      y = bottom
    }
    if (!ready) throw new Error("Nothing was captured.")

    const outH = Math.min(drawnH, canvas.height)
    const out = new OffscreenCanvas(canvas.width, outH)
    const octx = out.getContext("2d")!
    if (format === "jpeg") {
      octx.fillStyle = "#fff"
      octx.fillRect(0, 0, out.width, out.height)
    }
    octx.drawImage(canvas, 0, 0)
    // Dress the stitched image up (frame, backdrop, spacing) when the popup
    // chose a style; no style means the raw image, as always.
    const style = resolveShotStyle(opts.style, format)
    const composed = style
      ? composeStyledShot(out, style, { scale, host: hostOf(tab.url ?? "") })
      : out
    const blob = await composed.convertToBlob({
      type: `image/${format}`,
      quality: 0.92,
    })
    const filename = screenshotFileName(
      tab.title ?? "",
      format === "jpeg" ? "jpg" : "png"
    )
    await browser.downloads.download({
      url: await blobToUrl(blob),
      filename,
      saveAs: false,
    })
    return {
      filename,
      width: composed.width,
      height: composed.height,
      truncated,
      screens,
    }
  } finally {
    // Always put the page back the way it was.
    await run(pageRestore).catch(() => {})
  }
}
