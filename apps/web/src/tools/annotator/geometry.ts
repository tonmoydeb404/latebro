import Konva from "konva"

import { FONT, type Rect, type SceneNode } from "./types"

export const textPad = (n: Pick<SceneNode, "fontSize" | "bg">) =>
  n.bg ? Math.round(n.fontSize * 0.4) : 4

export const textAttrs = (n: SceneNode) => ({
  text: n.text || " ",
  fontSize: n.fontSize,
  fontFamily: FONT,
  fontStyle: n.bold ? "bold" : "normal",
  align: n.align,
  lineHeight: 1.25,
  width: n.width,
  padding: textPad(n),
})

const heightCache = new Map<string, number>()
let probe: Konva.Text | null = null

/** Rendered height of a text node (width is fixed, height follows content). */
export function textHeight(n: SceneNode): number {
  const a = textAttrs(n)
  const key = JSON.stringify(a)
  const hit = heightCache.get(key)
  if (hit !== undefined) return hit
  probe ??= new Konva.Text()
  probe.setAttrs(a)
  const h = probe.height()
  if (heightCache.size > 500) heightCache.clear()
  heightCache.set(key, h)
  return h
}

export const nodeH = (n: SceneNode) =>
  n.kind === "text" ? textHeight(n) : n.height

/** Axis-aligned world bounds, including rotation and stroke. */
export function bounds(n: SceneNode): Rect {
  const w = n.width
  const h = nodeH(n)
  const r = (n.rotation * Math.PI) / 180
  const c = Math.cos(r)
  const s = Math.sin(r)
  const pts = [
    [0, 0],
    [w, 0],
    [w, h],
    [0, h],
  ].map(([px, py]) => [n.x + px! * c - py! * s, n.y + px! * s + py! * c])
  const xs = pts.map((p) => p[0]!)
  const ys = pts.map((p) => p[1]!)
  let pad = 0
  if (n.kind === "line" || n.kind === "arrow")
    pad = n.strokeWidth * (n.head === "none" ? 0.6 : 2.6)
  else if (n.kind === "pen" || n.kind === "highlight") pad = n.strokeWidth / 2
  else if (n.kind === "rect" || n.kind === "ellipse")
    pad = n.stroke && n.strokeWidth ? n.strokeWidth / 2 : 0
  const x0 = Math.min(...xs) - pad
  const y0 = Math.min(...ys) - pad
  return {
    x: x0,
    y: y0,
    w: Math.max(...xs) + pad - x0,
    h: Math.max(...ys) + pad - y0,
  }
}

export function union(rs: Rect[]): Rect | null {
  if (!rs.length) return null
  const x0 = Math.min(...rs.map((r) => r.x))
  const y0 = Math.min(...rs.map((r) => r.y))
  const x1 = Math.max(...rs.map((r) => r.x + r.w))
  const y1 = Math.max(...rs.map((r) => r.y + r.h))
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
}

export const intersects = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y

export const intRect = (r: Rect): Rect => {
  const x = Math.floor(r.x)
  const y = Math.floor(r.y)
  return {
    x,
    y,
    w: Math.max(1, Math.ceil(r.x + r.w) - x),
    h: Math.max(1, Math.ceil(r.y + r.h) - y),
  }
}

/** Patch that re-anchors a polyline given absolute points. */
export function polyPatch(abs: number[]): Partial<SceneNode> {
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  for (let i = 0; i < abs.length; i += 2) {
    x0 = Math.min(x0, abs[i]!)
    x1 = Math.max(x1, abs[i]!)
    y0 = Math.min(y0, abs[i + 1]!)
    y1 = Math.max(y1, abs[i + 1]!)
  }
  const pts = abs.map((v, i) => v - (i % 2 === 0 ? x0 : y0))
  return { x: x0, y: y0, points: pts, width: x1 - x0, height: y1 - y0 }
}

export const absPoints = (n: SceneNode) =>
  n.points.map((v, i) => v + (i % 2 === 0 ? n.x : n.y))

export const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v))
