import { useSyncExternalStore } from "react"

import { addAsset } from "./assets"
import { bounds, nodeH, polyPatch, union } from "./geometry"
import {
  baseNode,
  DEFAULT_STYLES,
  KIND_LABEL,
  type Defaults,
  type DrawKind,
  type Kind,
  type Rect,
  type Scene,
  type SceneNode,
  type ToolId,
  type ToolStyle,
  uid,
} from "./types"
import { fitRect, getView, toWorld } from "./view"

export type CropAspect = "free" | "1:1" | "16:9" | "4:3" | "original"

export interface State {
  scene: Scene
  past: Scene[]
  future: Scene[]
  selection: string[]
  tool: ToolId
  toolLock: boolean
  hoverId: string | null
  editingTextId: string | null
  renamingId: string | null
  sidebarOpen: boolean
  sheetOpen: boolean
  defaults: Defaults
  started: boolean
  tipDismissed: boolean
  cropDraft: Rect | null
  cropAspect: CropAspect
  ready: boolean
}

const LS = "latebro:annotator:"
function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(LS + key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}
function write(key: string, v: unknown) {
  try {
    localStorage.setItem(LS + key, JSON.stringify(v))
  } catch {
    // ignore
  }
}

const EMPTY: Scene = { nodes: [], crop: null }

let state: State = {
  scene: EMPTY,
  past: [],
  future: [],
  selection: [],
  tool: "select",
  toolLock: false,
  hoverId: null,
  editingTextId: null,
  renamingId: null,
  sidebarOpen: read("sidebar", true),
  sheetOpen: false,
  defaults: { ...DEFAULT_STYLES, ...read<Partial<Defaults>>("defaults", {}) },
  started: false,
  tipDismissed: read("tip", false),
  cropDraft: null,
  cropAspect: "free",
  ready: false,
}

const subs = new Set<() => void>()
function set(patch: Partial<State>) {
  state = { ...state, ...patch }
  subs.forEach((f) => f())
}
export const getState = () => state
export const subscribe = (f: () => void) => {
  subs.add(f)
  return () => subs.delete(f)
}
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => sel(state),
    () => sel(state)
  )
}

// ---- history ------------------------------------------------------------

const MAX_HISTORY = 100
let gestureBase: Scene | null = null
let lastKey: string | null = null
let lastTime = 0

function setScene(next: Scene, coalesce?: string) {
  if (next === state.scene) return
  const sel = state.selection.filter((id) => next.nodes.some((n) => n.id === id))
  const selection = sel.length === state.selection.length ? state.selection : sel
  if (gestureBase) return set({ scene: next, selection })
  const now = Date.now()
  if (coalesce && coalesce === lastKey && now - lastTime < 1200) {
    lastTime = now
    return set({ scene: next, selection })
  }
  lastKey = coalesce ?? null
  lastTime = now
  set({
    scene: next,
    selection,
    past: [...state.past, state.scene].slice(-MAX_HISTORY),
    future: [],
  })
}

const mapNodes = (f: (n: SceneNode) => SceneNode) => state.scene.nodes.map(f)

export const history = {
  begin() {
    gestureBase ??= state.scene
  },
  end() {
    if (!gestureBase) return
    const base = gestureBase
    gestureBase = null
    lastKey = null
    if (base !== state.scene)
      set({ past: [...state.past, base].slice(-MAX_HISTORY), future: [] })
  },
  active: () => gestureBase !== null,
  cancel() {
    if (!gestureBase) return
    const base = gestureBase
    gestureBase = null
    set({
      scene: base,
      selection: state.selection.filter((id) =>
        base.nodes.some((n) => n.id === id)
      ),
    })
  },
}

export const undo = () => {
  if (gestureBase || !state.past.length) return
  const prev = state.past[state.past.length - 1]!
  lastKey = null
  set({
    scene: prev,
    past: state.past.slice(0, -1),
    future: [state.scene, ...state.future],
    selection: state.selection.filter((id) => prev.nodes.some((n) => n.id === id)),
    editingTextId: null,
  })
}
export const redo = () => {
  if (gestureBase || !state.future.length) return
  const next = state.future[0]!
  lastKey = null
  set({
    scene: next,
    past: [...state.past, state.scene],
    future: state.future.slice(1),
    selection: state.selection.filter((id) => next.nodes.some((n) => n.id === id)),
    editingTextId: null,
  })
}

// ---- helpers ------------------------------------------------------------

export const nodeById = (id: string) =>
  state.scene.nodes.find((n) => n.id === id)
export const selectedNodes = () =>
  state.scene.nodes.filter((n) => state.selection.includes(n.id))

export function stepNumber(nodes: SceneNode[], n: SceneNode) {
  let rank = 1
  for (const o of nodes) if (o.kind === "step" && o.seq < n.seq) rank++
  return rank
}

export function contentBounds(nodes = state.scene.nodes): Rect | null {
  return union(nodes.filter((n) => n.visible).map(bounds))
}

// ---- actions ------------------------------------------------------------

export function setTool(tool: ToolId, opts: { lock?: boolean } = {}) {
  if (state.editingTextId) return
  const patch: Partial<State> = {
    tool,
    toolLock: opts.lock ?? (tool === state.tool ? state.toolLock : false),
  }
  if (tool === "crop") {
    const r = state.scene.crop ?? contentBounds()
    if (!r) return
    patch.cropDraft = { ...r }
    patch.cropAspect = "free"
    patch.selection = []
  } else patch.cropDraft = null
  set(patch)
}
export const toggleToolLock = () => set({ toolLock: !state.toolLock })
export const afterDraw = () => {
  if (!state.toolLock) set({ tool: "select" })
}

export const select = (ids: string[]) => {
  if (
    ids.length === state.selection.length &&
    ids.every((v, i) => v === state.selection[i])
  )
    return
  set({ selection: ids })
}
export function toggleSelect(id: string) {
  select(
    state.selection.includes(id)
      ? state.selection.filter((s) => s !== id)
      : [...state.selection, id]
  )
}
export const selectAll = () =>
  select(state.scene.nodes.filter((n) => !n.locked && n.visible).map((n) => n.id))
export function cycleSelection(dir: 1 | -1) {
  const list = state.scene.nodes.filter((n) => n.visible && !n.locked)
  if (!list.length) return
  const cur = list.findIndex((n) => n.id === state.selection[state.selection.length - 1])
  const next = list[(cur + dir + list.length) % list.length]!
  select([next.id])
}
export const setHover = (id: string | null) => {
  if (state.hoverId !== id) set({ hoverId: id })
}
export const setEditingText = (id: string | null) => set({ editingTextId: id })
export const setRenaming = (id: string | null) => set({ renamingId: id })
export const setSidebar = (open: boolean) => {
  write("sidebar", open)
  set({ sidebarOpen: open })
}
export const isNarrow = () =>
  typeof window !== "undefined" && window.matchMedia("(max-width: 899px)").matches
export const setSheet = (open: boolean) => set({ sheetOpen: open })
export const toggleSidebar = () =>
  isNarrow() ? set({ sheetOpen: !state.sheetOpen }) : setSidebar(!state.sidebarOpen)
export const dismissTip = () => {
  write("tip", true)
  set({ tipDismissed: true })
}
export const startBlank = () => set({ started: true })
export const setReady = () => set({ ready: true })

export function rememberStyle(kind: DrawKind, p: Partial<ToolStyle>) {
  const cur = state.defaults[kind]
  const next: ToolStyle = { ...cur, ...p }
  const defaults = { ...state.defaults, [kind]: next }
  write("defaults", defaults)
  set({ defaults })
}

export function nextName(kind: Kind) {
  let max = 0
  for (const n of state.scene.nodes)
    if (n.kind === kind) {
      const m = /(\d+)$/.exec(n.name)
      max = Math.max(max, m ? Number(m[1]) : 1)
    }
  return `${KIND_LABEL[kind]} ${max + 1}`
}

/** World px per screen px at the moment of drawing, never below 1. */
export const unit = () => Math.max(1, 1 / getView().scale)

export function createNode(kind: DrawKind, over: Partial<SceneNode> = {}) {
  const d = state.defaults[kind]
  const u = 1 / getView().scale
  const size = Math.max(1, Math.round(d.size * Math.max(u, 1)))
  const base: Partial<SceneNode> = { name: nextName(kind) }
  switch (kind) {
    case "rect":
    case "ellipse":
      Object.assign(base, { stroke: d.color, strokeWidth: size, radius: kind === "rect" ? Math.round(size * 1.5) : 0 })
      break
    case "arrow":
      Object.assign(base, { stroke: d.color, strokeWidth: size, head: "end" })
      break
    case "line":
    case "pen":
      Object.assign(base, { stroke: d.color, strokeWidth: size })
      break
    case "highlight":
      Object.assign(base, { stroke: d.color, strokeWidth: size * 1.6, opacity: 0.45 })
      break
    case "text":
      Object.assign(base, {
        fill: "#ffffff",
        bg: d.color,
        fontSize: size,
        radius: Math.round(size * 0.25),
        width: size * 12,
        text: "",
        stroke: d.color,
      })
      break
    case "step": {
      const seq = Math.max(0, ...state.scene.nodes.map((n) => (n.kind === "step" ? n.seq : 0))) + 1
      Object.assign(base, { fill: d.color, stroke: "#ffffff", width: size, height: size, seq, fontSize: Math.round(size * 0.55) })
      break
    }
    case "pixelate":
      Object.assign(base, { amount: size })
      break
  }
  return baseNode(kind, { ...base, ...over })
}

export function addNode(node: SceneNode, opts: { select?: boolean } = {}) {
  setScene({ ...state.scene, nodes: [...state.scene.nodes, node] })
  set({ started: true, ...(opts.select === false ? {} : { selection: [node.id] }) })
}

export function patchNodes(
  ids: string[],
  patch: Partial<SceneNode> | ((n: SceneNode) => Partial<SceneNode>),
  coalesce?: string
) {
  const hit = new Set(ids)
  let changed = false
  const nodes = mapNodes((n) => {
    if (!hit.has(n.id)) return n
    const p = typeof patch === "function" ? patch(n) : patch
    const keys = Object.keys(p) as (keyof SceneNode)[]
    if (keys.every((k) => Object.is(n[k], p[k]))) return n
    changed = true
    return { ...n, ...p }
  })
  if (changed) setScene({ ...state.scene, nodes }, coalesce)
}

export function patchMany(patches: Map<string, Partial<SceneNode>>, coalesce?: string) {
  setScene(
    {
      ...state.scene,
      nodes: mapNodes((n) => {
        const p = patches.get(n.id)
        return p ? { ...n, ...p } : n
      }),
    },
    coalesce
  )
}

export function removeNodes(ids: string[]) {
  const hit = new Set(ids)
  setScene({ ...state.scene, nodes: state.scene.nodes.filter((n) => !hit.has(n.id)) })
}
export function deleteSelection() {
  const ids = state.selection.filter((id) => !nodeById(id)?.locked)
  if (ids.length) removeNodes(ids)
}

function cloneNodes(src: SceneNode[], dx: number, dy: number): SceneNode[] {
  let seq = Math.max(0, ...state.scene.nodes.map((n) => (n.kind === "step" ? n.seq : 0)))
  return src.map((n) => ({
    ...n,
    id: uid(),
    x: n.x + dx,
    y: n.y + dy,
    seq: n.kind === "step" ? ++seq : n.seq,
    name: n.name,
  }))
}

export function duplicate(ids = state.selection, dx = 20, dy = 20) {
  const src = state.scene.nodes.filter((n) => ids.includes(n.id))
  if (!src.length) return []
  const copies = cloneNodes(src, dx, dy)
  setScene({ ...state.scene, nodes: [...state.scene.nodes, ...copies] })
  set({ selection: copies.map((c) => c.id) })
  return copies.map((c) => c.id)
}

let clip: SceneNode[] = []
let pasteCount = 0
export const hasClip = () => clip.length > 0
export function copySelection() {
  clip = selectedNodes()
  pasteCount = 0
  return clip.length
}
export function cutSelection() {
  if (copySelection()) deleteSelection()
}
export function pasteClip() {
  if (!clip.length) return false
  pasteCount++
  const copies = cloneNodes(clip, 24 * pasteCount, 24 * pasteCount)
  setScene({ ...state.scene, nodes: [...state.scene.nodes, ...copies] })
  set({ selection: copies.map((c) => c.id) })
  return true
}

export function reorder(op: "forward" | "backward" | "front" | "back") {
  const sel = new Set(state.selection)
  if (!sel.size) return
  const all = state.scene.nodes
  const moving = all.filter((n) => sel.has(n.id))
  const rest = all.filter((n) => !sel.has(n.id))
  let a = [...all]
  if (op === "front") a = [...rest, ...moving]
  else if (op === "back") a = [...moving, ...rest]
  else if (op === "forward") {
    for (let i = a.length - 2; i >= 0; i--)
      if (sel.has(a[i]!.id) && !sel.has(a[i + 1]!.id))
        [a[i], a[i + 1]] = [a[i + 1]!, a[i]!]
  } else {
    for (let i = 1; i < a.length; i++)
      if (sel.has(a[i]!.id) && !sel.has(a[i - 1]!.id))
        [a[i], a[i - 1]] = [a[i - 1]!, a[i]!]
  }
  setScene({ ...state.scene, nodes: a })
}

/** Layers drag and drop: put ids directly above or below the target. */
export function moveLayers(ids: string[], targetId: string, where: "above" | "below") {
  if (ids.includes(targetId)) return
  const moving = state.scene.nodes.filter((n) => ids.includes(n.id))
  const rest = state.scene.nodes.filter((n) => !ids.includes(n.id))
  const i = rest.findIndex((n) => n.id === targetId)
  if (i < 0) return
  rest.splice(where === "above" ? i + 1 : i, 0, ...moving)
  setScene({ ...state.scene, nodes: rest })
}

export type AlignMode = "left" | "hcenter" | "right" | "top" | "vcenter" | "bottom"
export function align(mode: AlignMode) {
  const nodes = selectedNodes().filter((n) => !n.locked)
  if (nodes.length < 2) return
  const bs = nodes.map(bounds)
  const u = union(bs)!
  const m = new Map<string, Partial<SceneNode>>()
  nodes.forEach((n, i) => {
    const b = bs[i]!
    let dx = 0
    let dy = 0
    if (mode === "left") dx = u.x - b.x
    if (mode === "right") dx = u.x + u.w - (b.x + b.w)
    if (mode === "hcenter") dx = u.x + u.w / 2 - (b.x + b.w / 2)
    if (mode === "top") dy = u.y - b.y
    if (mode === "bottom") dy = u.y + u.h - (b.y + b.h)
    if (mode === "vcenter") dy = u.y + u.h / 2 - (b.y + b.h / 2)
    m.set(n.id, { x: n.x + dx, y: n.y + dy })
  })
  patchMany(m)
}
export function distribute(axis: "h" | "v") {
  const nodes = selectedNodes().filter((n) => !n.locked)
  if (nodes.length < 3) return
  const items = nodes
    .map((n) => ({ n, b: bounds(n) }))
    .sort((p, q) => (axis === "h" ? p.b.x - q.b.x : p.b.y - q.b.y))
  const first = items[0]!.b
  const last = items[items.length - 1]!.b
  const total = items.reduce((s, i) => s + (axis === "h" ? i.b.w : i.b.h), 0)
  const span = axis === "h" ? last.x + last.w - first.x : last.y + last.h - first.y
  const gap = (span - total) / (items.length - 1)
  let pos = axis === "h" ? first.x : first.y
  const m = new Map<string, Partial<SceneNode>>()
  for (const { n, b } of items) {
    const d = pos - (axis === "h" ? b.x : b.y)
    m.set(n.id, axis === "h" ? { x: n.x + d } : { y: n.y + d })
    pos += (axis === "h" ? b.w : b.h) + gap
  }
  patchMany(m)
}

export function nudge(dx: number, dy: number) {
  const ids = state.selection.filter((id) => !nodeById(id)?.locked)
  if (!ids.length) return
  patchNodes(ids, (n) => ({ x: n.x + dx, y: n.y + dy }), "nudge")
}

export function resizeNode(n: SceneNode, w: number, h: number): Partial<SceneNode> {
  w = Math.max(1, w)
  h = Math.max(1, h)
  if (n.kind === "text") return { width: w }
  if (n.kind === "step") return { width: w, height: w }
  if (n.points.length) {
    const sx = n.width ? w / n.width : 1
    const sy = n.height ? h / n.height : 1
    return {
      width: w,
      height: h,
      points: n.points.map((v, i) => (i % 2 === 0 ? v * sx : v * sy)),
    }
  }
  return { width: w, height: h }
}

export function setCropDraft(r: Rect | null) {
  set({ cropDraft: r })
}
export function setCropAspect(a: CropAspect) {
  const r = state.cropDraft
  let next = r
  if (r && a !== "free") {
    const ratio = aspectValue(a)
    if (ratio) {
      let w = r.w
      let h = w / ratio
      if (h > r.h) {
        h = r.h
        w = h * ratio
      }
      next = { x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) / 2, w, h }
    }
  }
  set({ cropAspect: a, cropDraft: next })
}
export function aspectValue(a: CropAspect): number | null {
  if (a === "free") return null
  if (a === "1:1") return 1
  if (a === "16:9") return 16 / 9
  if (a === "4:3") return 4 / 3
  const first = state.scene.nodes.find((n) => n.kind === "image")
  return first ? first.width / first.height : null
}
export function applyCrop() {
  const r = state.cropDraft
  if (!r) return
  const x = Math.round(r.x)
  const y = Math.round(r.y)
  const crop = {
    x,
    y,
    w: Math.max(1, Math.round(r.x + r.w) - x),
    h: Math.max(1, Math.round(r.y + r.h) - y),
  }
  setScene({ ...state.scene, crop })
  set({ tool: "select", cropDraft: null })
}
export function cancelCrop() {
  set({ tool: "select", cropDraft: null })
}
export function resetCrop() {
  setScene({ ...state.scene, crop: null })
  set({ tool: "select", cropDraft: null })
}

export function loadScene(scene: Scene) {
  gestureBase = null
  set({
    scene,
    past: [],
    future: [],
    selection: [],
    started: scene.nodes.length > 0,
  })
}
export function clearCanvas() {
  setScene({ nodes: [], crop: null })
  set({ selection: [], started: false, tool: "select" })
}

/** Add images (files, clipboard, drops). Each lands as its own node. */
export async function addImages(
  files: Blob[],
  opts: { at?: { x: number; y: number } } = {}
) {
  const imgs = files.filter((f) => f.type.startsWith("image/"))
  if (!imgs.length) throw new Error("No image found.")
  const wasEmpty = state.scene.nodes.length === 0
  const view = getView()
  const centre = opts.at ?? toWorld(view.w / 2, view.h / 2)
  const nodes: SceneNode[] = []
  const loaded = await Promise.all(
    imgs.map((f, i) =>
      addAsset(f, (f as File).name || `Pasted image ${i + 1}`)
    )
  )
  const total = loaded.reduce((s, a) => s + a.width, 0) + 40 * (loaded.length - 1)
  let cx = wasEmpty ? 0 : centre.x - total / 2
  for (const a of loaded) {
    const cy = wasEmpty ? 0 : centre.y - a.height / 2
    nodes.push(
      baseNode("image", {
        name: a.name.replace(/\.[a-z0-9]+$/i, "") || "Image",
        assetId: a.id,
        x: Math.round(cx),
        y: Math.round(cy),
        width: a.width,
        height: a.height,
      })
    )
    cx += a.width + 40
  }
  // Images go under every annotation.
  const firstMark = state.scene.nodes.findIndex((n) => n.kind !== "image")
  const cur = state.scene.nodes
  const merged =
    firstMark < 0
      ? [...cur, ...nodes]
      : [...cur.slice(0, firstMark), ...nodes, ...cur.slice(firstMark)]
  setScene({ ...state.scene, nodes: merged })
  set({ selection: nodes.map((n) => n.id), started: true, tool: "select" })
  if (wasEmpty) requestAnimationFrame(() => fitRect(contentBounds(), 56, 1))
}

export { nodeH, polyPatch }
