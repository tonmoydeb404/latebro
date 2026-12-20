import type {
  TShotBackdrop,
  TShotFrame,
  TShotSpacing,
  TShotStyle,
} from "@workspace/tools/types/page-bridge"
import { MAX_CANVAS_SIDE } from "./screenshot-core"

/**
 * Pure styling for a finished capture: browser/card frames, backdrops and
 * spacing, painted onto a canvas before the download. Runs anywhere an
 * OffscreenCanvas exists (background worker, page), needs no DOM and makes
 * no network calls.
 *
 * All CSS measurements below are in CSS pixels; everything is multiplied by
 * the capture's device scale before painting.
 */

export type TBackdropDef = {
  label: string
  /** One color is a solid fill, two a linear gradient. Missing = transparent. */
  colors?: [string] | [string, string]
  /** Gradient angle in CSS degrees. */
  angle?: number
}

export const BACKDROPS: Record<TShotBackdrop, TBackdropDef> = {
  transparent: { label: "None" },
  paper: { label: "Paper", colors: ["#f4f1ea"] },
  ink: { label: "Ink", colors: ["#17171c"] },
  mist: { label: "Mist", colors: ["#f8fafc", "#dbe2ea"], angle: 135 },
  peach: { label: "Peach", colors: ["#ffe3cf", "#fbc7d8"], angle: 135 },
  sky: { label: "Sky", colors: ["#cfe8fd", "#c7bcf8"], angle: 135 },
  lilac: { label: "Lilac", colors: ["#ecd9fd", "#c9b4f6"], angle: 135 },
  mint: { label: "Mint", colors: ["#d5f4dd", "#ace9dc"], angle: 135 },
}

export const FRAME_OPTIONS: { key: TShotFrame; label: string }[] = [
  { key: "none", label: "Plain" },
  { key: "card", label: "Card" },
  { key: "browser", label: "Browser" },
]

export const SPACING_OPTIONS: { key: TShotSpacing; label: string }[] = [
  { key: "none", label: "None" },
  { key: "snug", label: "Small" },
  { key: "cozy", label: "Medium" },
  { key: "roomy", label: "Large" },
]

/** Backdrop margin around the window, in CSS pixels. */
export const SPACING: Record<TShotSpacing, number> = {
  none: 0,
  snug: 24,
  cozy: 48,
  roomy: 96,
}

/** First paint: the popup and the shortcut demo both start here. */
export const DEFAULT_STYLE: TShotStyle = {
  frame: "browser",
  backdrop: "mist",
  spacing: "cozy",
}

/**
 * Chrome bar, corner radius, traffic lights and pill metrics, in CSS pixels.
 * Exported so the DOM preview on the landing page can mirror the canvas.
 */
export const SHOT_CHROME = {
  bar: 44,
  radius: 16,
  dotR: 6,
  dotStep: 20,
  dotX0: 20,
  pillH: 24,
  pillFont: 11,
} as const

/**
 * Smallest margin that keeps the soft shadow from being cut at the image
 * edge when the spacing is set to None.
 */
const MIN_MARGIN = 28

/** Margin actually used: None still clears room for the shadow under a frame. */
export const shotMarginCss = (style: TShotStyle) =>
  Math.max(SPACING[style.spacing], style.frame === "none" ? 0 : MIN_MARGIN)

/** CSS background for a backdrop, for swatches and previews. */
export const backdropCss = (key: TShotBackdrop): string => {
  const def = BACKDROPS[key]
  if (!def.colors) return "transparent"
  return def.colors.length === 1
    ? def.colors[0]
    : `linear-gradient(${def.angle ?? 135}deg, ${def.colors[0]}, ${def.colors[1]})`
}

/**
 * Fills in missing keys and applies the format's limits. No style at all
 * means the capture stays raw, exactly as it was before this existed.
 */
export const resolveShotStyle = (
  style: Partial<TShotStyle> | undefined,
  format: "png" | "jpeg"
): TShotStyle | null => {
  if (!style) return null
  const s: TShotStyle = { ...DEFAULT_STYLE, ...style }
  // JPEG has no alpha channel, so transparency falls back to Paper.
  if (s.backdrop === "transparent" && format === "jpeg") s.backdrop = "paper"
  return s
}

/** Composed image size, in device pixels, for a source and a style. */
export const composedSize = (
  srcW: number,
  srcH: number,
  style: TShotStyle,
  scale: number
) => {
  const m = shotMarginCss(style) * scale
  const bar = style.frame === "browser" ? SHOT_CHROME.bar * scale : 0
  return {
    width: Math.round(srcW + 2 * m),
    height: Math.round(srcH + bar + 2 * m),
  }
}

/** The window's soft drop shadow, in CSS pixels. */
const SHADOW = { blur: 24, y: 8, color: "rgba(15,23,42,0.30)" }

type TComposeSource = ImageBitmap | OffscreenCanvas | HTMLCanvasElement

const roundRectPath = (
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

const paintBackdrop = (
  ctx: OffscreenCanvasRenderingContext2D,
  def: TBackdropDef,
  w: number,
  h: number
) => {
  if (!def.colors) return
  if (def.colors.length === 1) {
    ctx.fillStyle = def.colors[0]
  } else {
    // Endpoint math matching a CSS linear-gradient at `def.angle` degrees.
    const rad = ((def.angle ?? 135) * Math.PI) / 180
    const cx = w / 2
    const cy = h / 2
    const len = Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad))
    const grad = ctx.createLinearGradient(
      cx - (Math.cos(rad) * len) / 2,
      cy - (Math.sin(rad) * len) / 2,
      cx + (Math.cos(rad) * len) / 2,
      cy + (Math.sin(rad) * len) / 2
    )
    grad.addColorStop(0, def.colors[0])
    grad.addColorStop(1, def.colors[1])
    ctx.fillStyle = grad
  }
  ctx.fillRect(0, 0, w, h)
}

const paintChromeBar = (
  ctx: OffscreenCanvasRenderingContext2D,
  host: string | undefined,
  x: number,
  y: number,
  w: number,
  scale: number
) => {
  ctx.fillStyle = "#f2f2f4"
  ctx.fillRect(x, y, w, SHOT_CHROME.bar * scale)
  const hair = Math.max(1, Math.round(scale))
  ctx.fillStyle = "rgba(0,0,0,0.08)"
  ctx.fillRect(x, y + SHOT_CHROME.bar * scale - hair, w, hair)

  const cy = y + (SHOT_CHROME.bar * scale) / 2
  const dotColors = ["#ff5f57", "#febc2e", "#28c840"]
  dotColors.forEach((c, i) => {
    ctx.beginPath()
    ctx.arc(
      x + (SHOT_CHROME.dotX0 + i * SHOT_CHROME.dotStep) * scale,
      cy,
      SHOT_CHROME.dotR * scale,
      0,
      Math.PI * 2
    )
    ctx.fillStyle = c
    ctx.fill()
  })

  if (!host) return
  ctx.font = `${SHOT_CHROME.pillFont * scale}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif`
  ctx.textBaseline = "middle"
  const pad = 12 * scale
  const maxW =
    w -
    (SHOT_CHROME.dotX0 + 3 * SHOT_CHROME.dotStep + SHOT_CHROME.dotR + 16) *
      scale
  let text = host
  let tw = ctx.measureText(text).width
  while (tw > maxW && text.length > 1) {
    text = `${text.slice(0, -2)}…`
    tw = ctx.measureText(text).width
  }
  const pillW = Math.min(tw + 2 * pad, maxW)
  const pillX = x + (w - pillW) / 2
  const pillY = y + (SHOT_CHROME.bar * scale - SHOT_CHROME.pillH * scale) / 2
  ctx.fillStyle = "#e2e2e7"
  roundRectPath(
    ctx,
    pillX,
    pillY,
    pillW,
    SHOT_CHROME.pillH * scale,
    (SHOT_CHROME.pillH * scale) / 2
  )
  ctx.fill()
  ctx.fillStyle = "#6f6f78"
  ctx.fillText(text, pillX + (pillW - tw) / 2, cy)
}

/**
 * Draws the capture onto a styled canvas: backdrop, then the window (with a
 * soft shadow and, for the browser frame, a chrome bar) on top. Plain frame
 * with no spacing is the identity: the source comes back untouched.
 * If the composed image would break the browser's canvas limits, the source
 * comes back untouched too — the capture is never lost to styling.
 */
export const composeStyledShot = <T extends TComposeSource>(
  src: T,
  style: TShotStyle,
  opts: { scale: number; host?: string }
): T | OffscreenCanvas => {
  const { width, height } = composedSize(
    src.width,
    src.height,
    style,
    opts.scale
  )
  if (
    (style.frame === "none" && style.spacing === "none") ||
    width > MAX_CANVAS_SIDE ||
    height > MAX_CANVAS_SIDE
  ) {
    return src
  }
  const out = new OffscreenCanvas(width, height)
  const ctx = out.getContext("2d")
  if (!ctx) return src
  paintBackdrop(ctx, BACKDROPS[style.backdrop], width, height)

  const m = shotMarginCss(style) * opts.scale
  const bar = style.frame === "browser" ? SHOT_CHROME.bar * opts.scale : 0
  const winX = m
  const winY = m
  const winW = src.width
  const winH = src.height + bar
  const r = Math.min(SHOT_CHROME.radius * opts.scale, winW / 2, winH / 2)

  ctx.save()
  ctx.shadowColor = SHADOW.color
  ctx.shadowBlur = SHADOW.blur * opts.scale
  ctx.shadowOffsetY = SHADOW.y * opts.scale
  roundRectPath(ctx, winX, winY, winW, winH, r)
  ctx.fillStyle = "#ffffff"
  ctx.fill()
  ctx.restore()

  ctx.save()
  roundRectPath(ctx, winX, winY, winW, winH, r)
  ctx.clip()
  if (bar > 0) paintChromeBar(ctx, opts.host, winX, winY, winW, opts.scale)
  ctx.drawImage(src, winX, winY + bar)
  ctx.restore()

  return out
}
