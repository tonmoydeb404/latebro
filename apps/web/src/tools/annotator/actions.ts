import { useSyncExternalStore } from "react"
import { toast } from "sonner"

import {
  canvasTarget,
  copyPng,
  download,
  layerTargets,
  renderTarget,
  selectionTarget,
  zipFiles,
  type Format,
} from "./render"
import { getState, selectedNodes } from "./store"
import { fitRect, setView, getView, zoomTo } from "./view"
import { bounds, union } from "./geometry"

// ---- export settings (persisted, readable outside React) ---------------

export type ExportSettings = { scale: 1 | 2; format: Format }
const KEY = "latebro:annotator:export"
let settings: ExportSettings = { scale: 2, format: "png" }
try {
  const raw = localStorage.getItem(KEY)
  if (raw) settings = { ...settings, ...JSON.parse(raw) }
} catch {
  // ignore
}
const subs = new Set<() => void>()
export const getExport = () => settings
export function setExport(p: Partial<ExportSettings>) {
  settings = { ...settings, ...p }
  try {
    localStorage.setItem(KEY, JSON.stringify(settings))
  } catch {
    // ignore
  }
  subs.forEach((f) => f())
}
export function useExportSettings() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    () => settings,
    () => settings
  )
}

const ext = (f: Format) => (f === "jpg" ? "jpg" : "png")

// ---- file name ----------------------------------------------------------
// The user can type a name; otherwise files get a readable, dated default.

let exportName = ""
const nameSubs = new Set<() => void>()
export const getExportName = () => exportName
export function setExportName(v: string) {
  exportName = v
  nameSubs.forEach((f) => f())
}
export function useExportName() {
  return useSyncExternalStore(
    (f) => {
      nameSubs.add(f)
      return () => nameSubs.delete(f)
    },
    () => exportName,
    () => exportName
  )
}

/** Strip characters files can't have and any extension the user typed. */
const cleanName = (raw: string) =>
  Array.from(raw)
    .filter((c) => c.charCodeAt(0) >= 32)
    .join("")
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\.(png|jpe?g|zip)$/i, "")
    .trim()
    .slice(0, 80)

/** e.g. latebro-annotated-2026-12-19-1632 */
export function defaultFileBase(now = new Date()) {
  const p = (n: number) => String(n).padStart(2, "0")
  const date = `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`
  return `latebro-annotated-${date}-${p(now.getHours())}${p(now.getMinutes())}`
}

/** The name to save under: what the user typed, else the dated default. */
const fileBase = () => cleanName(exportName) || defaultFileBase()

function busy<T>(label: string, fn: () => Promise<T>) {
  return toast.promise(fn(), {
    loading: label,
    success: (v) => (typeof v === "string" ? v : "Done"),
    error: (e) => (e instanceof Error ? e.message : "Export failed"),
  })
}

export function downloadCanvas() {
  const { scene } = getState()
  const t = canvasTarget(scene)
  if (!t) return void toast.info("Nothing to export yet. Add an image first.")
  void busy("Rendering…", async () => {
    const r = await renderTarget(scene, t, settings.scale, settings.format)
    download(r.blob, `${fileBase()}.${ext(settings.format)}`)
    return `Saved ${r.width} × ${r.height}px${r.clamped ? " (scaled down to fit browser limits)" : ""}`
  })
}

export function copyCanvas() {
  const { scene } = getState()
  const t = canvasTarget(scene)
  if (!t) return void toast.info("Nothing to copy yet. Add an image first.")
  void busy("Copying…", async () => {
    await copyPng(scene, t, settings.scale)
    return "Copied as PNG"
  })
}

export function downloadSelection() {
  const { scene } = getState()
  const t = selectionTarget(selectedNodes())
  if (!t) return downloadCanvas()
  void busy("Rendering…", async () => {
    const r = await renderTarget(scene, t, settings.scale, settings.format)
    download(r.blob, `${fileBase()}.${ext(settings.format)}`)
    return `Saved ${r.width} × ${r.height}px`
  })
}

export function copySelection() {
  const { scene } = getState()
  const t = selectionTarget(selectedNodes())
  if (!t) return copyCanvas()
  void busy("Copying…", async () => {
    await copyPng(scene, t, settings.scale)
    return "Copied selection as PNG"
  })
}

export function downloadEach() {
  const { scene } = getState()
  const sel = selectedNodes()
  if (!sel.length) return void toast.info("Select one or more layers first.")
  const targets = layerTargets(sel)
  void busy(`Rendering ${targets.length} files…`, async () => {
    const files: { name: string; blob: Blob }[] = []
    for (const t of targets) {
      const r = await renderTarget(scene, t, settings.scale, settings.format)
      files.push({ name: `${t.name}.${ext(settings.format)}`, blob: r.blob })
    }
    const base = fileBase()
    if (files.length === 1) {
      download(files[0]!.blob, `${base}.${ext(settings.format)}`)
      return "Saved 1 file"
    }
    download(await zipFiles(files), `${base}.zip`)
    return `Saved ${files.length} files as ${base}.zip`
  })
}

// ---- view helpers --------------------------------------------------------

export function fitAll() {
  const { scene } = getState()
  fitRect(
    scene.crop ?? union(scene.nodes.filter((n) => n.visible).map(bounds)),
    56,
    1
  )
}
export function zoomToSelection() {
  const sel = selectedNodes()
  const r = union(sel.map(bounds))
  if (r) fitRect(r, 96, 4)
  else fitAll()
}
export const zoom100 = () => zoomTo(1)
export const zoomPercent = () => Math.round(getView().scale * 100)
export { setView }

// ---- UI hooks registered by the editor ----------------------------------

export const ui = {
  openImage: () => {},
  openShortcuts: () => {},
  focusExport: () => {},
}
