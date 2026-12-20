import Konva from "konva"

import { getAsset } from "./assets"
import { textAttrs, textPad } from "./geometry"
import { type SceneNode } from "./types"

export type Spec = {
  cls: "Image" | "Rect" | "Ellipse" | "Shape" | "Line" | "Label" | "Tag" | "Text" | "Group"
  attrs: Record<string, unknown>
  children?: Spec[]
}

export interface Env {
  /** World px per 1 screen px, for hit padding. */
  hit: number
  live: boolean
  hideText: boolean
  stepNumber: number
  pixelated: CanvasImageSource | null
}

const dashOf = (n: SceneNode) =>
  n.dash === "dashed"
    ? [n.strokeWidth * 2.5, n.strokeWidth * 1.8]
    : n.dash === "dotted"
      ? [0.01, n.strokeWidth * 2]
      : undefined

type Ctx = { _context: CanvasRenderingContext2D } & Konva.Context

function sceneFunc(ctx: Konva.Context, shape: Konva.Shape) {
  const pts = shape.getAttr("pts") as number[]
  const head = shape.getAttr("head") as string
  const sw = shape.strokeWidth()
  const color = shape.stroke() as string
  const dash = shape.dash()
  const c = (ctx as Ctx)._context
  const [x1, y1, x2, y2] = pts as [number, number, number, number]
  const len = Math.hypot(x2 - x1, y2 - y1)
  const hl = Math.min(Math.max(sw * 3.6, 14), len * 0.6)
  const ang = Math.atan2(y2 - y1, x2 - x1)
  const hw = hl * 0.42
  const inset = head === "none" ? 0 : hl * 0.7
  const ux = Math.cos(ang)
  const uy = Math.sin(ang)
  const sx = head === "both" ? x1 + ux * inset : x1
  const sy = head === "both" ? y1 + uy * inset : y1
  const ex = head !== "none" ? x2 - ux * inset : x2
  const ey = head !== "none" ? y2 - uy * inset : y2
  c.save()
  c.strokeStyle = color
  c.fillStyle = color
  c.lineWidth = sw
  c.lineCap = "round"
  c.lineJoin = "round"
  c.setLineDash(dash ?? [])
  c.beginPath()
  c.moveTo(sx, sy)
  c.lineTo(ex, ey)
  c.stroke()
  c.setLineDash([])
  const tri = (tx: number, ty: number, a: number) => {
    const bx = tx - Math.cos(a) * hl
    const by = ty - Math.sin(a) * hl
    c.beginPath()
    c.moveTo(tx, ty)
    c.lineTo(bx + Math.sin(a) * hw, by - Math.cos(a) * hw)
    c.lineTo(bx - Math.sin(a) * hw, by + Math.cos(a) * hw)
    c.closePath()
    c.fill()
    c.stroke()
  }
  c.lineWidth = Math.max(1, sw * 0.3)
  if (head !== "none") tri(x2, y2, ang)
  if (head === "both") tri(x1, y1, ang + Math.PI)
  c.restore()
}

function hitFunc(ctx: Konva.Context, shape: Konva.Shape) {
  const [x1, y1, x2, y2] = shape.getAttr("pts") as number[] as [number, number, number, number]
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.strokeShape(shape)
}

export function specOf(n: SceneNode, env: Env): Spec {
  const common = {
    id: n.id,
    x: n.x,
    y: n.y,
    rotation: n.rotation,
    opacity: n.opacity,
    visible: n.visible,
    listening: env.live ? !n.locked && n.visible : false,
  }
  switch (n.kind) {
    case "image": {
      const a = getAsset(n.assetId)
      return a
        ? { cls: "Image", attrs: { ...common, image: a.el, width: n.width, height: n.height } }
        : { cls: "Rect", attrs: { ...common, width: n.width, height: n.height, fill: "#888" } }
    }
    case "rect":
      return {
        cls: "Rect",
        attrs: {
          ...common,
          width: n.width,
          height: n.height,
          fill: n.fill ?? undefined,
          stroke: n.strokeWidth ? n.stroke : undefined,
          strokeWidth: n.strokeWidth,
          cornerRadius: Math.min(n.radius, Math.min(n.width, n.height) / 2),
          dash: dashOf(n),
          fillAfterStrokeEnabled: false,
          // Unfilled shapes are picked by their outline, with a forgiving margin.
          hitStrokeWidth: n.fill ? undefined : Math.max(n.strokeWidth, 12 * env.hit),
        },
      }
    case "ellipse":
      return {
        cls: "Ellipse",
        attrs: {
          ...common,
          radiusX: n.width / 2,
          radiusY: n.height / 2,
          offsetX: -n.width / 2,
          offsetY: -n.height / 2,
          fill: n.fill ?? undefined,
          stroke: n.strokeWidth ? n.stroke : undefined,
          strokeWidth: n.strokeWidth,
          dash: dashOf(n),
          hitStrokeWidth: n.fill ? undefined : Math.max(n.strokeWidth, 12 * env.hit),
        },
      }
    case "line":
    case "arrow": {
      const p = n.points
      return {
        cls: "Shape",
        attrs: {
          ...common,
          width: n.width,
          height: n.height,
          stroke: n.stroke,
          strokeWidth: n.strokeWidth,
          dash: dashOf(n),
          pts: p,
          head: n.head,
          sceneFunc,
          hitFunc,
          hitStrokeWidth: Math.max(n.strokeWidth, 14 * env.hit),
        },
      }
    }
    case "pen":
    case "highlight":
      return {
        cls: "Line",
        attrs: {
          ...common,
          points: n.points,
          stroke: n.stroke,
          strokeWidth: n.strokeWidth,
          lineCap: n.kind === "pen" ? "round" : "butt",
          lineJoin: "round",
          tension: 0.35,
          hitStrokeWidth: Math.max(n.strokeWidth, 12 * env.hit),
        },
      }
    case "text": {
      const pad = textPad(n)
      const halo = !n.bg
      return {
        cls: "Label",
        attrs: { ...common, visible: n.visible && !env.hideText },
        children: [
          {
            cls: "Tag",
            attrs: { fill: n.bg ?? undefined, cornerRadius: n.radius },
          },
          {
            cls: "Text",
            attrs: {
              ...textAttrs(n),
              padding: pad,
              fill: n.fill ?? "#000",
              ...(halo
                ? {
                    stroke: "#ffffff",
                    strokeWidth: Math.max(2, n.fontSize * 0.14),
                    fillAfterStrokeEnabled: true,
                    lineJoin: "round",
                  }
                : {}),
            },
          },
        ],
      }
    }
    case "step": {
      const s = n.width
      return {
        cls: "Group",
        attrs: { ...common, width: s, height: s },
        children: [
          {
            cls: "Rect",
            attrs: {
              width: s,
              height: s,
              cornerRadius: s / 2,
              fill: n.fill ?? "#ef2b2d",
              stroke: n.stroke,
              strokeWidth: Math.max(1, s * 0.07),
            },
          },
          {
            cls: "Text",
            attrs: {
              width: s,
              height: s,
              text: String(env.stepNumber),
              align: "center",
              verticalAlign: "middle",
              fontSize: n.fontSize,
              fontStyle: "bold",
              fontFamily: "ui-sans-serif, system-ui, sans-serif",
              fill: "#ffffff",
              listening: false,
            },
          },
        ],
      }
    }
    case "pixelate":
      return env.pixelated
        ? {
            cls: "Image",
            attrs: { ...common, image: env.pixelated, width: n.width, height: n.height },
          }
        : {
            cls: "Rect",
            attrs: {
              ...common,
              width: n.width,
              height: n.height,
              fill: "rgba(120,120,120,0.55)",
            },
          }
  }
}

/** Build the same tree imperatively for offscreen rendering. */
export function buildKonva(spec: Spec): Konva.Node {
  const Cls = (Konva as unknown as Record<string, new (a: object) => Konva.Node>)[spec.cls]!
  const node = new Cls(spec.attrs)
  for (const c of spec.children ?? [])
    (node as unknown as Konva.Container).add(buildKonva(c) as never)
  return node
}
