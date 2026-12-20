import Konva from "konva"
import { zipSync } from "fflate"

import { bounds, intRect, union } from "./geometry"
import { buildKonva, specOf } from "./spec"
import { stepNumber } from "./store"
import type { Rect, Scene, SceneNode } from "./types"

type PixMap = Map<string, HTMLCanvasElement>

function envFor(nodes: SceneNode[], n: SceneNode, pix: PixMap) {
  return {
    hit: 1,
    live: false,
    hideText: false,
    stepNumber: n.kind === "step" ? stepNumber(nodes, n) : 0,
    pixelated: pix.get(n.id) ?? null,
  }
}

/** Draw the given nodes into the scene-space rectangle `rect`. */
export function renderRegion(
  nodes: SceneNode[],
  rect: Rect,
  ratio: number,
  include: (n: SceneNode, i: number) => boolean,
  pix: PixMap,
  background?: string
): HTMLCanvasElement {
  const stage = new Konva.Stage({
    container: document.createElement("div"),
    width: rect.w,
    height: rect.h,
  })
  const layer = new Konva.Layer({ x: -rect.x, y: -rect.y })
  stage.add(layer)
  if (background)
    layer.add(
      new Konva.Rect({ x: rect.x, y: rect.y, width: rect.w, height: rect.h, fill: background })
    )
  nodes.forEach((n, i) => {
    if (!n.visible || !include(n, i)) return
    layer.add(buildKonva(specOf(n, envFor(nodes, n, pix))) as Konva.Shape)
  })
  layer.draw()
  const canvas = stage.toCanvas({ pixelRatio: ratio }) as HTMLCanvasElement
  stage.destroy()
  return canvas
}

/** Real pixel redaction: render everything under the node, then block it. */
export function pixelateFor(
  nodes: SceneNode[],
  node: SceneNode,
  ratio: number,
  pix: PixMap
): HTMLCanvasElement {
  const rect = { x: node.x, y: node.y, w: Math.max(1, node.width), h: Math.max(1, node.height) }
  const idx = nodes.findIndex((n) => n.id === node.id)
  const src = renderRegion(nodes, rect, ratio, (_n, i) => i < idx, pix)
  const block = Math.max(2, node.amount * ratio)
  const sw = Math.max(1, Math.ceil(src.width / block))
  const sh = Math.max(1, Math.ceil(src.height / block))
  const small = document.createElement("canvas")
  small.width = sw
  small.height = sh
  const sctx = small.getContext("2d")!
  sctx.imageSmoothingQuality = "high"
  sctx.drawImage(src, 0, 0, sw, sh)
  const out = document.createElement("canvas")
  out.width = src.width
  out.height = src.height
  const octx = out.getContext("2d")!
  octx.imageSmoothingEnabled = false
  octx.drawImage(small, 0, 0, sw, sh, 0, 0, src.width, src.height)
  return out
}

export function previewPixelate(nodes: SceneNode[], node: SceneNode) {
  const ratio = Math.min(1, 1600 / Math.max(node.width, node.height, 1))
  return pixelateFor(nodes, node, ratio, new Map())
}

// ---- export -------------------------------------------------------------

export type Format = "png" | "jpg"
export interface Target {
  name: string
  rect: Rect
}

const MAX_SIDE = 16384
const MAX_AREA = 100_000_000

export function safeRatio(rect: Rect, scale: number) {
  const byArea = Math.sqrt(MAX_AREA / (rect.w * rect.h))
  const bySide = MAX_SIDE / Math.max(rect.w, rect.h)
  return Math.min(scale, byArea, bySide)
}

export function canvasTarget(scene: Scene): Target | null {
  const rect =
    scene.crop ?? union(scene.nodes.filter((n) => n.visible).map(bounds))
  return rect ? { name: "annotation", rect: intRect(rect) } : null
}

export function layerTargets(nodes: SceneNode[]): Target[] {
  const names = new Map<string, number>()
  return nodes
    .filter((n) => n.visible)
    .map((n) => {
      const base = (n.name || n.kind).replace(/[^\w.\- ]+/g, "_").trim() || n.kind
      const c = (names.get(base) ?? 0) + 1
      names.set(base, c)
      return { name: c > 1 ? `${base}-${c}` : base, rect: intRect(bounds(n)) }
    })
}

export function selectionTarget(nodes: SceneNode[]): Target | null {
  const r = union(nodes.filter((n) => n.visible).map(bounds))
  return r ? { name: "selection", rect: intRect(r) } : null
}

export async function renderTarget(
  scene: Scene,
  target: Target,
  scale: number,
  format: Format
): Promise<{ blob: Blob; width: number; height: number; clamped: boolean }> {
  const ratio = safeRatio(target.rect, scale)
  const pix: PixMap = new Map()
  scene.nodes.forEach((n) => {
    if (n.kind === "pixelate" && n.visible)
      pix.set(n.id, pixelateFor(scene.nodes, n, ratio, pix))
  })
  const canvas = renderRegion(
    scene.nodes,
    target.rect,
    ratio,
    () => true,
    pix,
    format === "jpg" ? "#ffffff" : undefined
  )
  const blob = await new Promise<Blob>((res, rej) =>
    canvas.toBlob(
      (b) => (b ? res(b) : rej(new Error("The browser could not encode this image."))),
      format === "jpg" ? "image/jpeg" : "image/png",
      0.92
    )
  )
  return { blob, width: canvas.width, height: canvas.height, clamped: ratio < scale }
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export async function zipFiles(files: { name: string; blob: Blob }[]) {
  const data: Record<string, Uint8Array> = {}
  for (const f of files) data[f.name] = new Uint8Array(await f.blob.arrayBuffer())
  const zipped = zipSync(data, { level: 0 })
  return new Blob([zipped as BlobPart], { type: "application/zip" })
}

export async function copyPng(scene: Scene, target: Target, scale: number) {
  const item = new ClipboardItem({
    "image/png": renderTarget(scene, target, scale, "png").then((r) => r.blob),
  })
  await navigator.clipboard.write([item])
}
