export type Kind =
  | "image"
  | "rect"
  | "ellipse"
  | "line"
  | "arrow"
  | "text"
  | "step"
  | "pen"
  | "highlight"
  | "pixelate"

export type ToolId = "select" | "crop" | Exclude<Kind, "image">
export type DrawKind = Exclude<Kind, "image">

export type Rect = { x: number; y: number; w: number; h: number }
export type Head = "none" | "end" | "both"
export type Dash = "solid" | "dashed" | "dotted"

/** One flat record per layer. Array order is paint order (last = on top). */
export interface SceneNode {
  id: string
  kind: Kind
  name: string
  visible: boolean
  locked: boolean
  opacity: number
  x: number
  y: number
  width: number
  height: number
  rotation: number
  /** Fill for shapes, text colour for text, badge colour for steps. */
  fill: string | null
  stroke: string
  strokeWidth: number
  dash: Dash
  radius: number
  /** Relative to x,y, always normalised so the bbox starts at 0,0. */
  points: number[]
  head: Head
  text: string
  fontSize: number
  bold: boolean
  align: "left" | "center" | "right"
  /** Text background colour, null for none. */
  bg: string | null
  assetId: string
  /** Pixelate block size in scene px. */
  amount: number
  /** Creation order of step markers; the shown number is its rank. */
  seq: number
}

export interface Scene {
  nodes: SceneNode[]
  /** Export bounds. Non-destructive: nothing is deleted outside it. */
  crop: Rect | null
}

export const PALETTE = [
  "#ef2b2d",
  "#f97316",
  "#facc15",
  "#22c55e",
  "#2563eb",
  "#9333ea",
  "#111111",
  "#ffffff",
]
export const RED = PALETTE[0]!

export type ToolStyle = { color: string; size: number }
/** Sizes are screen px at creation time; scaled to the image by the zoom. */
export type Defaults = Record<DrawKind, ToolStyle>

export const DEFAULT_STYLES: Defaults = {
  arrow: { color: RED, size: 4 },
  line: { color: RED, size: 4 },
  rect: { color: RED, size: 3 },
  ellipse: { color: RED, size: 3 },
  text: { color: RED, size: 20 },
  step: { color: RED, size: 30 },
  pen: { color: RED, size: 4 },
  highlight: { color: "#facc15", size: 20 },
  pixelate: { color: RED, size: 10 },
}

export const KIND_LABEL: Record<Kind, string> = {
  image: "Image",
  rect: "Rectangle",
  ellipse: "Ellipse",
  line: "Line",
  arrow: "Arrow",
  text: "Text",
  step: "Step",
  pen: "Pen",
  highlight: "Highlight",
  pixelate: "Blur",
}

export const FONT =
  'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

export const uid = () => Math.random().toString(36).slice(2, 10)

export function baseNode(kind: Kind, over: Partial<SceneNode> = {}): SceneNode {
  return {
    id: uid(),
    kind,
    name: KIND_LABEL[kind],
    visible: true,
    locked: false,
    opacity: 1,
    x: 0,
    y: 0,
    width: 100,
    height: 100,
    rotation: 0,
    fill: null,
    stroke: RED,
    strokeWidth: 4,
    dash: "solid",
    radius: 0,
    points: [],
    head: "none",
    text: "",
    fontSize: 24,
    bold: true,
    align: "left",
    bg: null,
    assetId: "",
    amount: 12,
    seq: 0,
    ...over,
  }
}

export const isPoly = (k: Kind) =>
  k === "line" || k === "arrow" || k === "pen" || k === "highlight"
