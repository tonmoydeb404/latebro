import type Konva from "konva"
import { memo, useEffect, useLayoutEffect, useRef, useState } from "react"
import { flushSync } from "react-dom"
import {
  Circle,
  Ellipse,
  Group,
  Image as KImage,
  Label,
  Layer,
  Line,
  Rect,
  Shape,
  Stage,
  Tag,
  Text,
  Transformer,
} from "react-konva"
import { Textarea } from "@workspace/ui/components/textarea"

import { useAssetsRev } from "./assets"
import { bounds, clamp, polyPatch, absPoints, textPad, union } from "./geometry"
import { previewPixelate } from "./render"
import { specOf, type Spec } from "./spec"
import {
  addNode,
  afterDraw,
  aspectValue,
  createNode,
  duplicate,
  getState,
  history,
  nodeById,
  patchMany,
  patchNodes,
  removeNodes,
  select,
  setCropDraft,
  setEditingText,
  setHover,
  stepNumber,
  subscribe,
  toggleSelect,
  useStore,
} from "./store"
import { FONT, type DrawKind, type Rect as RectT, type SceneNode } from "./types"
import {
  getView,
  setCursor,
  setView,
  subscribeView,
  toWorld,
  useView,
  zoomAt,
} from "./view"

const ACCENT = "#0d99ff"

const COMPONENTS = { Image: KImage, Rect, Ellipse, Shape, Line, Label, Tag, Text, Group } as const

function renderSpec(spec: Spec, key?: number): React.ReactNode {
  const C = COMPONENTS[spec.cls] as React.ElementType
  return (
    <C key={key} {...spec.attrs}>
      {spec.children?.map((c, i) => renderSpec(c, i))}
    </C>
  )
}

const NodeView = memo(function NodeView({
  node,
  number,
  hit,
}: {
  node: SceneNode
  number: number
  hit: number
}) {
  const editing = useStore((s) => s.editingTextId === node.id)
  useAssetsRev()
  return renderSpec(
    specOf(node, { hit, live: true, hideText: editing, stepNumber: number, pixelated: null })
  )
})

function PixelateView({ node, hit }: { node: SceneNode; hit: number }) {
  const nodes = useStore((s) => s.scene.nodes)
  const rev = useAssetsRev()
  const [img, setImg] = useState<HTMLCanvasElement | null>(null)
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        setImg(previewPixelate(nodes, node))
      } catch {
        setImg(null)
      }
    }, 160)
    return () => clearTimeout(t)
  }, [nodes, node, rev])
  return renderSpec(
    specOf(node, { hit, live: true, hideText: false, stepNumber: 0, pixelated: img })
  )
}

// ---- crop ---------------------------------------------------------------

const BIG = 1e5
function Dim({ r }: { r: RectT }) {
  const fill = "rgba(0,0,0,0.55)"
  const p = { fill, listening: false, name: "ui" }
  return (
    <>
      <Rect {...p} x={-BIG} y={-BIG} width={2 * BIG} height={r.y + BIG} />
      <Rect {...p} x={-BIG} y={r.y + r.h} width={2 * BIG} height={BIG} />
      <Rect {...p} x={-BIG} y={r.y} width={r.x + BIG} height={r.h} />
      <Rect {...p} x={r.x + r.w} y={r.y} width={BIG} height={r.h} />
    </>
  )
}

function CropEditor() {
  const draft = useStore((s) => s.cropDraft)
  const aspect = useStore((s) => s.cropAspect)
  const rectRef = useRef<Konva.Rect>(null)
  const trRef = useRef<Konva.Transformer>(null)
  const ratio = aspectValue(aspect)
  useLayoutEffect(() => {
    if (rectRef.current && trRef.current) {
      trRef.current.nodes([rectRef.current])
      trRef.current.getLayer()?.batchDraw()
    }
  }, [draft])
  if (!draft) return null
  const commit = () => {
    const k = rectRef.current
    if (!k) return
    const r = {
      x: k.x(),
      y: k.y(),
      w: Math.max(8, k.width() * k.scaleX()),
      h: Math.max(8, k.height() * k.scaleY()),
    }
    k.scale({ x: 1, y: 1 })
    setCropDraft(r)
  }
  return (
    <>
      <Dim r={draft} />
      <Rect
        ref={rectRef}
        name="ui crop"
        x={draft.x}
        y={draft.y}
        width={draft.w}
        height={draft.h}
        fill="rgba(255,255,255,0.001)"
        stroke="#ffffff"
        strokeWidth={1}
        strokeScaleEnabled={false}
        draggable
        onDragEnd={commit}
        onTransformEnd={commit}
      />
      {/* Rule-of-thirds guides */}
      <Shape
        listening={false}
        name="ui"
        sceneFunc={(ctx, shape) => {
          ctx.beginPath()
          for (let i = 1; i < 3; i++) {
            ctx.moveTo(draft.x + (draft.w * i) / 3, draft.y)
            ctx.lineTo(draft.x + (draft.w * i) / 3, draft.y + draft.h)
            ctx.moveTo(draft.x, draft.y + (draft.h * i) / 3)
            ctx.lineTo(draft.x + draft.w, draft.y + (draft.h * i) / 3)
          }
          ctx.strokeShape(shape)
        }}
        stroke="rgba(255,255,255,0.45)"
        strokeWidth={1}
        strokeScaleEnabled={false}
      />
      <Transformer
        ref={trRef}
        name="ui"
        rotateEnabled={false}
        flipEnabled={false}
        keepRatio={!!ratio}
        enabledAnchors={
          ratio
            ? ["top-left", "top-right", "bottom-left", "bottom-right"]
            : undefined
        }
        borderEnabled={false}
        anchorSize={11}
        anchorCornerRadius={2}
        anchorStroke={ACCENT}
        anchorFill="#ffffff"
        boundBoxFunc={(o, n) => (n.width < 12 || n.height < 12 ? o : n)}
      />
    </>
  )
}

function CropDim() {
  const crop = useStore((s) => s.scene.crop)
  const tool = useStore((s) => s.tool)
  if (!crop || tool === "crop") return null
  return (
    <>
      <Dim r={crop} />
      <Rect
        name="ui"
        listening={false}
        x={crop.x}
        y={crop.y}
        width={crop.w}
        height={crop.h}
        stroke="#ffffff"
        strokeWidth={1}
        strokeScaleEnabled={false}
      />
    </>
  )
}

// ---- line endpoint handles ----------------------------------------------

function LineHandles({ stage }: { stage: () => Konva.Stage | null }) {
  const node = useStore((s) => {
    if (s.tool !== "select" || s.selection.length !== 1) return null
    const n = s.scene.nodes.find((x) => x.id === s.selection[0])
    return n && (n.kind === "line" || n.kind === "arrow") && !n.locked && n.visible ? n : null
  })
  const scale = useView((v) => v.scale)
  if (!node) return null
  const abs = absPoints(node)
  const r = 6 / scale
  const drag = (idx: 0 | 1) => (e: Konva.KonvaEventObject<DragEvent>) => {
    const h = e.target
    const other = idx === 0 ? [abs[2]!, abs[3]!] : [abs[0]!, abs[1]!]
    let x = h.x()
    let y = h.y()
    if (e.evt.shiftKey) {
      const a = Math.atan2(y - other[1]!, x - other[0]!)
      const snap = Math.round(a / (Math.PI / 4)) * (Math.PI / 4)
      const d = Math.hypot(x - other[0]!, y - other[1]!)
      x = other[0]! + Math.cos(snap) * d
      y = other[1]! + Math.sin(snap) * d
      h.position({ x, y })
    }
    const k = stage()?.findOne("#" + node.id)
    if (k) {
      const p = idx === 0 ? [x, y, other[0]!, other[1]!] : [other[0]!, other[1]!, x, y]
      k.setAttr("pts", p.map((v, i) => v - (i % 2 === 0 ? node.x : node.y)))
      k.getLayer()?.batchDraw()
    }
  }
  const end = (idx: 0 | 1) => (e: Konva.KonvaEventObject<DragEvent>) => {
    const h = e.target
    const p = idx === 0 ? [h.x(), h.y(), abs[2]!, abs[3]!] : [abs[0]!, abs[1]!, h.x(), h.y()]
    patchNodes([node.id], polyPatch(p))
  }
  return (
    <>
      {([0, 1] as const).map((i) => (
        <Circle
          key={`${node.id}-${i}-${abs.join(",")}`}
          name="ui handle"
          x={abs[i * 2]}
          y={abs[i * 2 + 1]}
          radius={r}
          fill="#ffffff"
          stroke={ACCENT}
          strokeWidth={1.5}
          strokeScaleEnabled={false}
          hitStrokeWidth={8}
          draggable
          onDragMove={drag(i)}
          onDragEnd={end(i)}
        />
      ))}
    </>
  )
}

// ---- selection transformer ---------------------------------------------

function SelectionTransformer({ stage }: { stage: () => Konva.Stage | null }) {
  const trRef = useRef<Konva.Transformer>(null)
  const nodes = useStore((s) => s.scene.nodes)
  const selection = useStore((s) => s.selection)
  const tool = useStore((s) => s.tool)
  const editing = useStore((s) => s.editingTextId)
  const anchorRef = useRef<string>("")

  useLayoutEffect(() => {
    const tr = trRef.current
    const st = stage()
    if (!tr || !st) return
    const picked = nodes.filter(
      (n) => selection.includes(n.id) && !n.locked && n.visible
    )
    const single = picked.length === 1 ? picked[0]! : null
    const hidden =
      tool !== "select" ||
      !!editing ||
      (single && (single.kind === "line" || single.kind === "arrow"))
    const ks = hidden
      ? []
      : picked.map((n) => st.findOne("#" + n.id)).filter((k): k is Konva.Node => !!k)
    tr.nodes(ks)
    const kinds = new Set(picked.map((n) => n.kind))
    const onlyText = kinds.size === 1 && kinds.has("text")
    const onlyStep = kinds.size === 1 && kinds.has("step")
    const noRotate = picked.some(
      (n) => n.kind === "pen" || n.kind === "highlight" || n.kind === "pixelate" || n.kind === "line" || n.kind === "arrow"
    )
    tr.setAttrs({
      rotateEnabled: !noRotate,
      keepRatio: onlyStep,
      enabledAnchors: onlyStep
        ? ["top-left", "top-right", "bottom-left", "bottom-right"]
        : [
            "top-left",
            "top-center",
            "top-right",
            "middle-left",
            "middle-right",
            "bottom-left",
            "bottom-center",
            "bottom-right",
          ],
    })
    void onlyText
    tr.forceUpdate()
    tr.getLayer()?.batchDraw()
  }, [nodes, selection, tool, editing, stage])

  const onEnd = () => {
    const tr = trRef.current
    if (!tr) return
    const patches = new Map<string, Partial<SceneNode>>()
    const corner = /corner|top-left|top-right|bottom-left|bottom-right/.test(anchorRef.current)
    for (const k of tr.nodes()) {
      const n = nodeById(k.id())
      if (!n) continue
      const sx = Math.abs(k.scaleX())
      const sy = Math.abs(k.scaleY())
      const base: Partial<SceneNode> = { x: k.x(), y: k.y(), rotation: k.rotation() }
      k.scaleX(1)
      k.scaleY(1)
      let p: Partial<SceneNode>
      if (n.kind === "text") {
        p = {
          ...base,
          width: Math.max(30, n.width * sx),
          ...(corner ? { fontSize: Math.max(6, Math.round(n.fontSize * sx)) } : {}),
        }
      } else if (n.kind === "step") {
        const s = Math.max(10, n.width * Math.max(sx, sy))
        p = { ...base, width: s, height: s, fontSize: Math.round(s * 0.55) }
      } else if (n.points.length) {
        p = {
          ...base,
          width: n.width * sx,
          height: n.height * sy,
          points: n.points.map((v, i) => (i % 2 === 0 ? v * sx : v * sy)),
        }
      } else p = { ...base, width: Math.max(2, n.width * sx), height: Math.max(2, n.height * sy) }
      patches.set(n.id, p)
    }
    patchMany(patches)
  }

  return (
    <Transformer
      ref={trRef}
      name="ui"
      flipEnabled={false}
      keepRatio={false}
      rotationSnaps={[0, 45, 90, 135, 180, 225, 270, 315]}
      rotationSnapTolerance={4}
      borderStroke={ACCENT}
      anchorStroke={ACCENT}
      anchorFill="#ffffff"
      anchorSize={9}
      anchorCornerRadius={2}
      boundBoxFunc={(o, n) => (Math.abs(n.width) < 4 || Math.abs(n.height) < 4 ? o : n)}
      onTransformStart={() => {
        anchorRef.current = trRef.current?.getActiveAnchor() ?? ""
      }}
      onTransformEnd={onEnd}
    />
  )
}

function HoverOutline({ stage }: { stage: () => Konva.Stage | null }) {
  const ref = useRef<Konva.Rect>(null)
  const hover = useStore((s) => s.hoverId)
  const selected = useStore((s) => (hover ? s.selection.includes(hover) : false))
  const nodes = useStore((s) => s.scene.nodes)
  useLayoutEffect(() => {
    const r = ref.current
    const st = stage()
    if (!r || !st) return
    const n = hover && !selected ? nodes.find((x) => x.id === hover) : null
    if (!n || !n.visible) return void (r.visible(false), r.getLayer()?.batchDraw())
    const b = bounds(n)
    r.setAttrs({ x: b.x, y: b.y, width: b.w, height: b.h, visible: true })
    r.getLayer()?.batchDraw()
  }, [hover, selected, nodes, stage])
  return (
    <Rect
      ref={ref}
      name="ui"
      listening={false}
      visible={false}
      stroke={ACCENT}
      strokeWidth={1.5}
      strokeScaleEnabled={false}
    />
  )
}

// ---- text editing overlay ----------------------------------------------

function TextEditorInner({ node }: { node: SceneNode }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const [val, setVal] = useState(node.text)
  const valRef = useRef(val)
  const done = useRef(false)
  const v = useView((x) => x)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = "0px"
    el.style.height = el.scrollHeight + "px"
  }, [val, v.scale, node.width, node.fontSize])
  useEffect(() => {
    const el = ref.current
    el?.focus()
    el?.setSelectionRange(el.value.length, el.value.length)
  }, [])
  const commit = () => {
    if (done.current) return
    done.current = true
    const text = valRef.current
    const fresh = history.active()
    if (!text.trim()) {
      if (fresh) history.cancel()
      else removeNodes([node.id])
    } else {
      if (text !== node.text) patchNodes([node.id], { text })
      if (fresh) history.end()
    }
    setEditingText(null)
  }
  const s = v.scale
  const pad = textPad(node) * s
  return (
    <Textarea
      ref={ref}
      aria-label="Edit text"
      value={val}
      onChange={(e) => {
        valRef.current = e.target.value
        setVal(e.target.value)
      }}
      onBlur={commit}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === "Escape" || (e.key === "Enter" && (e.ctrlKey || e.metaKey))) {
          e.preventDefault()
          commit()
        }
      }}
      spellCheck={false}
      placeholder="Type…"
      className="absolute z-10 field-sizing-fixed min-h-0 resize-none overflow-hidden rounded-none border-0 shadow-none focus-visible:ring-0"
      style={{
        left: node.x * s + v.x,
        top: node.y * s + v.y,
        width: node.width * s,
        padding: pad,
        fontSize: node.fontSize * s,
        lineHeight: 1.25,
        fontFamily: FONT,
        fontWeight: node.bold ? 700 : 400,
        textAlign: node.align,
        color: node.fill ?? "#000",
        caretColor: node.fill ?? "#000",
        background: node.bg ?? "transparent",
        borderRadius: node.radius * s,
        transformOrigin: "0 0",
        transform: `rotate(${node.rotation}deg)`,
      }}
    />
  )
}

function TextEditor() {
  const node = useStore((s) =>
    s.editingTextId ? s.scene.nodes.find((n) => n.id === s.editingTextId) : undefined
  )
  if (!node) return null
  return <TextEditorInner key={node.id} node={node} />
}

// ---- canvas -------------------------------------------------------------

type Session =
  | { t: "pan"; sx: number; sy: number; vx: number; vy: number }
  | {
      t: "move"
      sx: number
      sy: number
      items: { id: string; k: Konva.Node; x: number; y: number }[]
      started: boolean
      dup: boolean
      moved: boolean
    }
  | { t: "marquee"; start: { x: number; y: number }; base: string[] }
  | { t: "draw"; kind: DrawKind; id: string; start: { x: number; y: number }; pts: number[] }
  | { t: "text"; start: { x: number; y: number } }
  | { t: "cropdraw"; start: { x: number; y: number }; prev: RectT | null }

const DRAW_TOOLS = new Set(["arrow", "rect", "ellipse", "line", "text", "step", "pen", "highlight", "pixelate"])

export function Canvas({ wrapRef }: { wrapRef: React.RefObject<HTMLDivElement | null> }) {
  const stageRef = useRef<Konva.Stage>(null)
  const contentRef = useRef<Konva.Layer>(null)
  const uiRef = useRef<Konva.Layer>(null)
  const marqueeRef = useRef<Konva.Rect>(null)
  const [size, setSize] = useState({ w: 800, h: 600 })
  const nodes = useStore((s) => s.scene.nodes)
  const hit = useView((v) => 2 ** (Math.round(Math.log2(1 / v.scale) * 2) / 2))
  const getStage = () => stageRef.current

  // Container size.
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth
      const h = el.clientHeight
      setSize({ w, h })
      setView({ w, h })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [wrapRef])

  // Mirror the view store onto the stage without re-rendering React nodes.
  useLayoutEffect(() => {
    const apply = () => {
      const st = stageRef.current
      if (!st) return
      const v = getView()
      st.scale({ x: v.scale, y: v.scale })
      st.position({ x: v.x, y: v.y })
      st.batchDraw()
    }
    apply()
    return subscribeView(apply)
  }, [])

  // Pointer, wheel, touch and key handling for the whole canvas.
  useEffect(() => {
    const stage = stageRef.current!
    const wrap = wrapRef.current!
    let session: Session | null = null
    let space = false
    let raf = 0

    const setCursorStyle = () => {
      const s = getState()
      wrap.style.cursor =
        session?.t === "pan"
          ? "grabbing"
          : space
            ? "grab"
            : s.tool === "select"
              ? "default"
              : s.tool === "text"
                ? "text"
                : "crosshair"
    }
    let lastTool = getState().tool
    const unsub = subscribe(() => {
      const t = getState().tool
      if (t !== lastTool) {
        lastTool = t
        setCursorStyle()
      }
    })
    setCursorStyle()

    const idOf = (t: Konva.Node | null): string | null => {
      let n: Konva.Node | null = t
      while (n && n !== (stage as Konva.Node)) {
        const id = n.id()
        if (id && nodeById(id)) return id
        n = n.getParent()
      }
      return null
    }
    const isUi = (t: Konva.Node) => t.getLayer() === uiRef.current
    const pointer = () => {
      const p = stage.getPointerPosition()
      return p ?? { x: 0, y: 0 }
    }

    const onDown = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      const evt = e.evt as MouseEvent
      if ("touches" in e.evt && (e.evt as TouchEvent).touches.length > 1) return
      const s = getState()
      if (s.editingTextId) return
      const p = pointer()
      if (evt.button === 2) return
      if (evt.button === 1 || space) {
        evt.preventDefault?.()
        session = { t: "pan", sx: p.x, sy: p.y, vx: getView().x, vy: getView().y }
        setCursorStyle()
        return
      }
      const w = toWorld(p.x, p.y)
      const target = e.target
      if (isUi(target) && s.tool !== "crop") return
      if (s.tool === "crop") {
        if (isUi(target)) return
        session = { t: "cropdraw", start: w, prev: s.cropDraft }
        return
      }
      if (s.tool === "select") {
        const id = idOf(target)
        if (!id) {
          session = { t: "marquee", start: w, base: evt.shiftKey ? s.selection : [] }
          if (!evt.shiftKey) select([])
          return
        }
        if (evt.shiftKey) {
          toggleSelect(id)
          if (!getState().selection.includes(id)) return
        } else if (!s.selection.includes(id)) select([id])
        const items = getState()
          .selection.map((sid) => ({ n: nodeById(sid), sid }))
          .filter((x) => x.n && !x.n.locked && x.n.visible)
          .map((x) => ({ id: x.sid, k: stage.findOne("#" + x.sid)!, x: x.n!.x, y: x.n!.y }))
          .filter((x) => x.k)
        session = { t: "move", sx: p.x, sy: p.y, items, started: false, dup: evt.altKey, moved: false }
        return
      }
      if (!DRAW_TOOLS.has(s.tool)) return
      if (s.tool === "text") {
        session = { t: "text", start: w }
        return
      }
      const kind = s.tool as DrawKind
      history.begin()
      const rectLike = kind === "rect" || kind === "ellipse" || kind === "pixelate"
      const node = createNode(
        kind,
        kind === "step"
          ? {}
          : { x: w.x, y: w.y, width: rectLike ? 1 : 0, height: rectLike ? 1 : 0 }
      )
      if (kind === "step") {
        addNode({ ...node, x: w.x - node.width / 2, y: w.y - node.height / 2 })
        history.end()
        afterDraw()
        return
      }
      addNode(node)
      session = { t: "draw", kind, id: node.id, start: w, pts: [w.x, w.y] }
    }

    const onMove = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      const evt = e.evt as MouseEvent
      const p = pointer()
      const w = toWorld(p.x, p.y)
      if (!raf) {
        raf = requestAnimationFrame(() => {
          raf = 0
          setCursor(w)
        })
      }
      if (!session) {
        if (getState().tool === "select" && !isUi(e.target)) setHover(idOf(e.target))
        else setHover(null)
        return
      }
      const ses = session
      if (ses.t === "pan") {
        setView({ x: ses.vx + p.x - ses.sx, y: ses.vy + p.y - ses.sy })
      } else if (ses.t === "move") {
        const dxs = p.x - ses.sx
        const dys = p.y - ses.sy
        if (!ses.started) {
          if (Math.hypot(dxs, dys) < 3) return
          ses.started = true
          history.begin()
          if (ses.dup) {
            const src = ses.items.map((i) => i.id)
            flushSync(() => duplicate(src, 0, 0))
            ses.items = getState()
              .selection.map((sid) => ({ n: nodeById(sid)!, sid }))
              .map((x) => ({ id: x.sid, k: stage.findOne("#" + x.sid)!, x: x.n.x, y: x.n.y }))
              .filter((x) => x.k)
          }
        }
        let dx = dxs / getView().scale
        let dy = dys / getView().scale
        if (evt.shiftKey) {
          if (Math.abs(dx) > Math.abs(dy)) dy = 0
          else dx = 0
        }
        ses.moved = true
        for (const it of ses.items) it.k.position({ x: it.x + dx, y: it.y + dy })
        contentRef.current?.batchDraw()
        uiRef.current?.batchDraw()
      } else if (ses.t === "marquee") {
        const x = Math.min(ses.start.x, w.x)
        const y = Math.min(ses.start.y, w.y)
        marqueeRef.current?.setAttrs({
          visible: true,
          x,
          y,
          width: Math.abs(w.x - ses.start.x),
          height: Math.abs(w.y - ses.start.y),
        })
        uiRef.current?.batchDraw()
      } else if (ses.t === "draw") {
        const st = ses.start
        const k = ses.kind
        if (k === "pen" || k === "highlight") {
          const last = ses.pts.length
          const dx = w.x - ses.pts[last - 2]!
          const dy = w.y - ses.pts[last - 1]!
          if (Math.hypot(dx, dy) * getView().scale < 2) return
          ses.pts.push(w.x, w.y)
          patchNodes([ses.id], polyPatch(ses.pts))
        } else if (k === "line" || k === "arrow") {
          let ex = w.x
          let ey = w.y
          if (evt.shiftKey) {
            const a = Math.atan2(ey - st.y, ex - st.x)
            const snap = Math.round(a / (Math.PI / 4)) * (Math.PI / 4)
            const d = Math.hypot(ex - st.x, ey - st.y)
            ex = st.x + Math.cos(snap) * d
            ey = st.y + Math.sin(snap) * d
          }
          patchNodes([ses.id], polyPatch([st.x, st.y, ex, ey]))
        } else {
          let dx = w.x - st.x
          let dy = w.y - st.y
          if (evt.shiftKey) {
            const m = Math.max(Math.abs(dx), Math.abs(dy))
            dx = Math.sign(dx || 1) * m
            dy = Math.sign(dy || 1) * m
          }
          let x0 = st.x
          let y0 = st.y
          let ww = dx
          let hh = dy
          if (evt.altKey) {
            x0 = st.x - dx
            y0 = st.y - dy
            ww = dx * 2
            hh = dy * 2
          }
          patchNodes([ses.id], {
            x: Math.min(x0, x0 + ww),
            y: Math.min(y0, y0 + hh),
            width: Math.max(1, Math.abs(ww)),
            height: Math.max(1, Math.abs(hh)),
          })
        }
      } else if (ses.t === "cropdraw") {
        const ratio = aspectValue(getState().cropAspect)
        let dx = w.x - ses.start.x
        let dy = w.y - ses.start.y
        if (ratio) {
          const m = Math.max(Math.abs(dx), Math.abs(dy) * ratio)
          dx = Math.sign(dx || 1) * m
          dy = Math.sign(dy || 1) * (m / ratio)
        }
        setCropDraft({
          x: Math.min(ses.start.x, ses.start.x + dx),
          y: Math.min(ses.start.y, ses.start.y + dy),
          w: Math.max(1, Math.abs(dx)),
          h: Math.max(1, Math.abs(dy)),
        })
      }
    }

    const onUp = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      const ses = session
      session = null
      setCursorStyle()
      if (!ses) return
      const evt = e.evt as MouseEvent
      const p = pointer()
      const w = toWorld(p.x, p.y)
      const scale = getView().scale
      if (ses.t === "move") {
        if (!ses.started) return
        if (ses.moved) {
          const m = new Map<string, Partial<SceneNode>>()
          for (const it of ses.items)
            m.set(it.id, { x: Math.round(it.k.x() * 100) / 100, y: Math.round(it.k.y() * 100) / 100 })
          patchMany(m)
        }
        history.end()
      } else if (ses.t === "marquee") {
        const mr = marqueeRef.current
        if (mr?.visible()) {
          const r = { x: mr.x(), y: mr.y(), w: mr.width(), h: mr.height() }
          mr.visible(false)
          uiRef.current?.batchDraw()
          const hits = getState()
            .scene.nodes.filter((n) => {
              if (!n.visible || n.locked) return false
              const b = bounds(n)
              return b.x < r.x + r.w && b.x + b.w > r.x && b.y < r.y + r.h && b.y + b.h > r.y
            })
            .map((n) => n.id)
          select([...new Set([...ses.base, ...hits])])
        }
      } else if (ses.t === "draw") {
        const n = nodeById(ses.id)
        if (!n) return history.cancel()
        const tiny = Math.max(n.width, n.height) * scale < 5
        if (ses.kind === "line" || ses.kind === "arrow") {
          if (tiny) return void (history.cancel(), select([]))
        } else if (ses.kind === "pen" || ses.kind === "highlight") {
          if (ses.pts.length < 4) return void (history.cancel(), select([]))
        } else if (tiny) {
          const u = 1 / scale
          const dw = ses.kind === "pixelate" ? 160 * u : 140 * u
          const dh = ses.kind === "pixelate" ? 60 * u : 90 * u
          patchNodes([ses.id], { x: ses.start.x, y: ses.start.y, width: dw, height: ses.kind === "ellipse" ? dw : dh })
        }
        history.end()
        afterDraw()
      } else if (ses.t === "text") {
        const dragW = Math.abs(w.x - ses.start.x)
        const node = createNode("text", {
          x: Math.min(ses.start.x, w.x),
          y: ses.start.y,
        })
        const width = dragW * scale > 40 ? dragW : node.fontSize * 12
        history.begin()
        addNode({ ...node, width })
        setEditingText(node.id)
        afterDraw()
        void evt
      } else if (ses.t === "cropdraw") {
        const d = getState().cropDraft
        if (!d || d.w * scale < 8 || d.h * scale < 8) setCropDraft(ses.prev)
      }
    }

    const onDbl = (e: Konva.KonvaEventObject<MouseEvent>) => {
      if (getState().tool !== "select") return
      const id = idOf(e.target)
      const n = id ? nodeById(id) : null
      if (n?.kind === "text") setEditingText(n.id)
    }
    const onCtx = (e: Konva.KonvaEventObject<MouseEvent>) => {
      const id = idOf(e.target)
      if (id && !getState().selection.includes(id)) select([id])
    }
    const onLeave = () => {
      setCursor(null)
      setHover(null)
    }

    stage.on("mousedown touchstart", onDown as never)
    stage.on("mousemove touchmove", onMove as never)
    window.addEventListener("mouseup", onWinUp)
    stage.on("mouseup touchend", onUp as never)
    stage.on("dblclick dbltap", onDbl as never)
    stage.on("contextmenu", onCtx as never)
    stage.on("mouseleave", onLeave)
    function onWinUp(ev: MouseEvent) {
      // Releasing outside the canvas still finishes the gesture.
      if (session && !stage.content?.contains(ev.target as Node)) {
        onUp({ evt: ev, target: stage } as unknown as Konva.KonvaEventObject<MouseEvent>)
      }
    }

    // Wheel: pan, or zoom with Ctrl/Cmd (which is also how pinch arrives).
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = wrap.getBoundingClientRect()
      const px = e.clientX - r.left
      const py = e.clientY - r.top
      let dx = e.deltaX
      let dy = e.deltaY
      if (e.deltaMode === 1) {
        dx *= 16
        dy *= 16
      }
      const v = getView()
      if (e.ctrlKey || e.metaKey) zoomAt(px, py, v.scale * Math.exp(-clamp(dy, -80, 80) * 0.01))
      else if (e.shiftKey && !dx) setView({ x: v.x - dy, y: v.y })
      else setView({ x: v.x - dx, y: v.y - dy })
    }
    wrap.addEventListener("wheel", onWheel, { passive: false })

    // Two-finger pinch on touch screens.
    let pinch: { d: number; s: number } | null = null
    const dist = (t: TouchList) => Math.hypot(t[0]!.clientX - t[1]!.clientX, t[0]!.clientY - t[1]!.clientY)
    const onTS = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        session = null
        pinch = { d: dist(e.touches), s: getView().scale }
      }
    }
    const onTM = (e: TouchEvent) => {
      if (pinch && e.touches.length === 2) {
        e.preventDefault()
        const r = wrap.getBoundingClientRect()
        const cx = (e.touches[0]!.clientX + e.touches[1]!.clientX) / 2 - r.left
        const cy = (e.touches[0]!.clientY + e.touches[1]!.clientY) / 2 - r.top
        zoomAt(cx, cy, (pinch.s * dist(e.touches)) / pinch.d)
      }
    }
    const onTE = () => (pinch = null)
    wrap.addEventListener("touchstart", onTS, { passive: true })
    wrap.addEventListener("touchmove", onTM, { passive: false })
    wrap.addEventListener("touchend", onTE)

    const kd = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.code === "Space" && !e.repeat) {
        if (t.closest("input, textarea, button, [role=menuitem], [role=combobox], [contenteditable=true]")) return
        e.preventDefault()
        space = true
        setCursorStyle()
      }
      if (e.key === "Escape" && session) {
        const ses = session
        session = null
        if (ses.t === "move" && ses.started) {
          for (const it of ses.items) it.k.position({ x: it.x, y: it.y })
          history.cancel()
          contentRef.current?.batchDraw()
        } else if (ses.t === "draw") {
          history.cancel()
        }
        marqueeRef.current?.visible(false)
      }
    }
    const ku = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        space = false
        setCursorStyle()
      }
    }
    window.addEventListener("keydown", kd)
    window.addEventListener("keyup", ku)
    return () => {
      unsub()
      stage.off("mousedown touchstart mousemove touchmove mouseup touchend dblclick dbltap contextmenu mouseleave")
      window.removeEventListener("mouseup", onWinUp)
      wrap.removeEventListener("wheel", onWheel)
      wrap.removeEventListener("touchstart", onTS)
      wrap.removeEventListener("touchmove", onTM)
      wrap.removeEventListener("touchend", onTE)
      window.removeEventListener("keydown", kd)
      window.removeEventListener("keyup", ku)
      cancelAnimationFrame(raf)
    }
  }, [wrapRef])

  return (
    <>
      <Stage
        ref={stageRef}
        width={size.w}
        height={size.h}
        preventDefault={false}
        className="absolute inset-0"
      >
        <Layer ref={contentRef}>
          {nodes.map((n) =>
            n.kind === "pixelate" ? (
              <PixelateView key={n.id} node={n} hit={hit} />
            ) : (
              <NodeView
                key={n.id}
                node={n}
                hit={hit}
                number={n.kind === "step" ? stepNumber(nodes, n) : 0}
              />
            )
          )}
        </Layer>
        <Layer ref={uiRef}>
          <CropDim />
          <HoverOutline stage={getStage} />
          <CropEditor />
          <SelectionTransformer stage={getStage} />
          <LineHandles stage={getStage} />
          <Rect
            ref={marqueeRef}
            name="ui"
            visible={false}
            listening={false}
            fill="rgba(13,153,255,0.12)"
            stroke={ACCENT}
            strokeWidth={1}
            strokeScaleEnabled={false}
          />
        </Layer>
      </Stage>
      <TextEditor />
    </>
  )
}

export { union }
