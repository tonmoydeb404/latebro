/** Pure helpers for the full-page screenshot (the capture itself lives in the extension). */

/** Safe canvas limits: browsers cap one side at ~32767px and total area at ~268M px. */
export const MAX_CANVAS_SIDE = 30000
export const MAX_CANVAS_AREA = 250_000_000

/** The host of a URL, or the input itself when it does not parse. */
export const hostOf = (url: string) => {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}

/** Tallest image (device pixels) we can stitch at a given width. */
export const maxHeightPx = (widthPx: number) =>
  Math.min(MAX_CANVAS_SIDE, Math.floor(MAX_CANVAS_AREA / Math.max(1, widthPx)))

export const screenshotFileName = (
  title: string,
  ext: "png" | "jpg",
  now = new Date()
) => {
  const slug =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 50) || "page"
  const d = now.toISOString().slice(0, 16).replace(/[-:T]/g, "")
  return `${slug}-${d}.${ext}`
}

/** Chrome allows ~2 captureVisibleTab calls per second. */
export const CAPTURE_INTERVAL_MS = 600
