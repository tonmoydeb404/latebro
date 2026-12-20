import { useSyncExternalStore } from "react"

import { clamp } from "./geometry"
import type { Rect } from "./types"

export type View = { scale: number; x: number; y: number; w: number; h: number }

let view: View = { scale: 1, x: 0, y: 0, w: 800, h: 600 }
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())

export const getView = () => view
export const subscribeView = (f: () => void) => {
  subs.add(f)
  return () => {
    subs.delete(f)
  }
}
export function useView<T>(sel: (v: View) => T): T {
  return useSyncExternalStore(
    subscribeView,
    () => sel(view),
    () => sel(view)
  )
}

export const MIN_SCALE = 0.02
export const MAX_SCALE = 32

export function setView(patch: Partial<View>) {
  view = { ...view, ...patch }
  emit()
}

export const toWorld = (sx: number, sy: number) => ({
  x: (sx - view.x) / view.scale,
  y: (sy - view.y) / view.scale,
})
export const toScreen = (wx: number, wy: number) => ({
  x: wx * view.scale + view.x,
  y: wy * view.scale + view.y,
})

export function zoomAt(sx: number, sy: number, next: number) {
  const s = clamp(next, MIN_SCALE, MAX_SCALE)
  const wx = (sx - view.x) / view.scale
  const wy = (sy - view.y) / view.scale
  setView({ scale: s, x: sx - wx * s, y: sy - wy * s })
}

export const zoomBy = (f: number) => zoomAt(view.w / 2, view.h / 2, view.scale * f)
export const zoomTo = (s: number) => zoomAt(view.w / 2, view.h / 2, s)

export function fitRect(r: Rect | null, pad = 56, maxScale = 1) {
  if (!r || r.w <= 0 || r.h <= 0) return setView({ scale: 1, x: view.w / 2, y: view.h / 2 })
  const s = clamp(
    Math.min((view.w - pad * 2) / r.w, (view.h - pad * 2) / r.h),
    MIN_SCALE,
    maxScale
  )
  setView({
    scale: s,
    x: view.w / 2 - (r.x + r.w / 2) * s,
    y: view.h / 2 - (r.y + r.h / 2) * s,
  })
}

// Cursor position in scene coordinates, kept out of React state per move.
let cursor: { x: number; y: number } | null = null
const cSubs = new Set<() => void>()
export function setCursor(c: { x: number; y: number } | null) {
  cursor = c
  cSubs.forEach((f) => f())
}
export function useCursor() {
  return useSyncExternalStore(
    (f) => {
      cSubs.add(f)
      return () => cSubs.delete(f)
    },
    () => cursor,
    () => cursor
  )
}
