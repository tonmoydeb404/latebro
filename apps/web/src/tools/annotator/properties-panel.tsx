import { Button } from "@workspace/ui/components/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/collapsible"
import { Input } from "@workspace/ui/components/input"
import { Kbd } from "@workspace/ui/components/kbd"
import { Label } from "@workspace/ui/components/label"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover"
import { Slider } from "@workspace/ui/components/slider"
import { Switch } from "@workspace/ui/components/switch"
import { ToggleGroup, ToggleGroupItem } from "@workspace/ui/components/toggle-group"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import { cn } from "@workspace/ui/lib/utils"
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalSpaceBetween,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalSpaceBetween,
  ArrowDown,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  Bold,
  BringToFront,
  ChevronRight,
  Copy,
  Crop,
  Minus,
  SendToBack,
  Slash,
  Trash2,
} from "lucide-react"
import { useMemo, useState } from "react"

import { nodeH } from "./geometry"
import { KIND_ICON, TOOL_META } from "./icons"
import {
  align,
  applyCrop,
  aspectValue,
  cancelCrop,
  createNode,
  deleteSelection,
  distribute,
  duplicate,
  patchNodes,
  rememberStyle,
  reorder,
  resetCrop,
  resizeNode,
  setCropAspect,
  useStore,
  type AlignMode,
  type CropAspect,
} from "./store"
import { PALETTE, type DrawKind, type Kind, type SceneNode } from "./types"
import { getView, useView } from "./view"

const MIXED = Symbol("mixed")
type V<T> = T | typeof MIXED

function common<K extends keyof SceneNode>(nodes: SceneNode[], key: K): V<SceneNode[K]> {
  const first = nodes[0]![key]
  return nodes.every((n) => Object.is(n[key], first)) ? first : MIXED
}

// ---- building blocks ------------------------------------------------------

function Field({ label, value, children }: { label: string; value?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">{label}</Label>
        {value !== undefined && (
          <span className="text-xs text-muted-foreground tabular-nums">{value}</span>
        )}
      </div>
      {children}
    </div>
  )
}

function Heading({ children }: { children: React.ReactNode }) {
  return <h3 className="text-sm font-semibold">{children}</h3>
}

function ColorRow({
  label,
  value,
  onChange,
  none,
}: {
  label: string
  value: V<string | null>
  onChange: (c: string | null) => void
  none?: boolean
}) {
  const current = value === MIXED ? "" : (value ?? "")
  const [hex, setHex] = useState(current)
  const [seen, setSeen] = useState(current)
  if (seen !== current) {
    setSeen(current)
    setHex(current)
  }
  const apply = (v: string) => {
    const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v.trim())
    if (m) onChange("#" + m[1]!.toLowerCase())
    else setHex(current)
  }
  const swatch = "aspect-square w-full rounded-full p-0"
  const ring = "ring-2 ring-ring ring-offset-2 ring-offset-background"
  const isCustom = typeof value === "string" && value !== "" && !PALETTE.includes(value)
  return (
    <Field label={label} value={value === MIXED ? "Mixed" : undefined}>
      <div className="grid grid-cols-10 gap-1.5 px-0.5">
        {none && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                aria-label="No color"
                aria-pressed={value === null}
                onClick={() => onChange(null)}
                className={cn(swatch, "size-auto", value === null && ring)}
              >
                <Slash className="size-3 text-destructive" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>None</TooltipContent>
          </Tooltip>
        )}
        {PALETTE.map((c) => (
          <Button
            key={c}
            variant="outline"
            size="icon"
            aria-label={`Color ${c}`}
            aria-pressed={value === c}
            onClick={() => onChange(c)}
            className={cn(swatch, "size-auto", value === c && ring)}
            style={{ background: c }}
          />
        ))}
        <Popover>
          <Tooltip>
            <TooltipTrigger asChild>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Custom color"
                  className={cn(swatch, "size-auto", isCustom && ring)}
                  style={{
                    background: isCustom
                      ? (value as string)
                      : "conic-gradient(#ef2b2d, #facc15, #22c55e, #2563eb, #9333ea, #ef2b2d)",
                  }}
                />
              </PopoverTrigger>
            </TooltipTrigger>
            <TooltipContent>Custom color</TooltipContent>
          </Tooltip>
          <PopoverContent align="end" className="w-60 space-y-2 p-3">
            <Label htmlFor={`hex-${label}`} className="text-sm font-medium">
              Hex color
            </Label>
            <div className="flex items-center gap-2">
              <span className="size-8 shrink-0 rounded-md border" style={{ background: current || "transparent" }} />
              <Input
                id={`hex-${label}`}
                value={hex}
                placeholder="#ef2b2d"
                onChange={(e) => setHex(e.target.value)}
                onBlur={(e) => e.target.value && apply(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && apply(hex)}
              />
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </Field>
  )
}

function SliderField({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  fmt = (v: number) => String(Math.round(v)),
}: {
  label: string
  value: V<number>
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
  fmt?: (v: number) => string
}) {
  return (
    <Field label={label} value={value === MIXED ? "Mixed" : fmt(value)}>
      <Slider
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={[value === MIXED ? min : Math.min(max, Math.max(min, value))]}
        onValueChange={([v]) => onChange(v!)}
      />
    </Field>
  )
}

function Segmented<T extends string>({
  label,
  value,
  onChange,
  items,
}: {
  label: string
  value: V<T>
  onChange: (v: T) => void
  items: { value: T; label: string; icon: React.ReactNode }[]
}) {
  return (
    <Field label={label}>
      <ToggleGroup
        type="single"
        variant="outline"
        value={value === MIXED ? "" : value}
        onValueChange={(v) => v && onChange(v as T)}
        className="w-full"
        aria-label={label}
      >
        {items.map((i) => (
          <Tooltip key={i.value}>
            <TooltipTrigger asChild>
              <ToggleGroupItem value={i.value} aria-label={i.label} className="h-9 flex-1">
                {i.icon}
              </ToggleGroupItem>
            </TooltipTrigger>
            <TooltipContent>{i.label}</TooltipContent>
          </Tooltip>
        ))}
      </ToggleGroup>
    </Field>
  )
}

const LinePreview = ({ dash }: { dash: string }) => (
  <svg viewBox="0 0 32 8" style={{ width: 40, height: 10 }} aria-hidden>
    <line x1="2" y1="4" x2="30" y2="4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeDasharray={dash} />
  </svg>
)

function NumField({
  label,
  value,
  onCommit,
  min,
  disabled,
}: {
  label: string
  value: V<number>
  onCommit: (v: number) => void
  min?: number
  disabled?: boolean
}) {
  const shown = value === MIXED ? "" : String(Math.round(value * 100) / 100)
  const [text, setText] = useState(shown)
  const [seen, setSeen] = useState(shown)
  if (seen !== shown) {
    setSeen(shown)
    setText(shown)
  }
  const commit = (raw: string) => {
    const v = parseFloat(raw)
    if (Number.isFinite(v)) onCommit(min !== undefined ? Math.max(min, v) : v)
    else setText(shown)
  }
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-normal text-muted-foreground">{label}</Label>
      <Input
        aria-label={label}
        inputMode="decimal"
        disabled={disabled}
        value={text}
        placeholder={value === MIXED ? "Mixed" : ""}
        onChange={(e) => setText(e.target.value)}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit(text)
          if (e.key === "Escape") setText(shown)
          if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault()
            const base = value === MIXED ? 0 : value
            commit(String(base + (e.key === "ArrowUp" ? 1 : -1) * (e.shiftKey ? 10 : 1)))
          }
        }}
        className="h-9 tabular-nums"
      />
    </div>
  )
}

function IconAction({
  label,
  combo,
  onClick,
  disabled,
  children,
}: {
  label: string
  combo?: string
  onClick: () => void
  disabled?: boolean
  children: React.ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="outline" size="icon" className="size-9" aria-label={label} disabled={disabled} onClick={onClick}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent className="flex items-center gap-2">
        {label}
        {combo && <Kbd>{combo}</Kbd>}
      </TooltipContent>
    </Tooltip>
  )
}

// ---- crop -----------------------------------------------------------------

const ASPECTS: { v: CropAspect; label: string }[] = [
  { v: "free", label: "Free" },
  { v: "1:1", label: "1:1" },
  { v: "16:9", label: "16:9" },
  { v: "4:3", label: "4:3" },
  { v: "original", label: "Original" },
]

function CropPanel() {
  const draft = useStore((s) => s.cropDraft)
  const aspect = useStore((s) => s.cropAspect)
  const hasCrop = useStore((s) => !!s.scene.crop)
  return (
    <div className="space-y-4 p-4">
      <Field label="Shape" value={draft ? `${Math.round(draft.w)} × ${Math.round(draft.h)} px` : ""}>
        <ToggleGroup
          type="single"
          variant="outline"
          value={aspect}
          onValueChange={(v) => v && setCropAspect(v as CropAspect)}
          className="w-full"
          aria-label="Crop shape"
        >
          {ASPECTS.map((a) => (
            <ToggleGroupItem
              key={a.v}
              value={a.v}
              className="h-9 flex-1 px-1 text-xs"
              disabled={a.v === "original" && !aspectValue("original")}
            >
              {a.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Field>
      <div className="flex gap-2">
        <Button className="flex-1" onClick={applyCrop}>
          Apply <Kbd className="ml-1">Enter</Kbd>
        </Button>
        <Button variant="outline" className="flex-1" onClick={cancelCrop}>
          Cancel <Kbd className="ml-1">Esc</Kbd>
        </Button>
      </div>
      {hasCrop && (
        <Button variant="ghost" size="sm" className="w-full" onClick={resetCrop}>
          Remove crop
        </Button>
      )}
      <p className="text-sm text-muted-foreground">
        Drag on the canvas to draw a new area, or pull the handles. Nothing is deleted. The crop only decides what gets exported, and you can undo it.
      </p>
    </div>
  )
}

// ---- properties -------------------------------------------------------------

const COLOR_KEY: Partial<Record<Kind, "stroke" | "fill" | "bg">> = {
  rect: "stroke",
  ellipse: "stroke",
  line: "stroke",
  arrow: "stroke",
  pen: "stroke",
  highlight: "stroke",
  step: "fill",
  text: "bg",
}
const COLOR_LABEL: Partial<Record<Kind, string>> = {
  rect: "Outline color",
  ellipse: "Outline color",
  text: "Background color",
}
const STROKE_KINDS: Kind[] = ["rect", "ellipse", "line", "arrow", "pen", "highlight"]

/** Maps an edit on the sample node onto the remembered tool style. */
function toolStylePatch(kind: DrawKind, patch: Partial<SceneNode>, scale: number) {
  const out: { color?: string; size?: number } = {}
  const ck = COLOR_KEY[kind]
  const c = ck ? patch[ck] : undefined
  if (typeof c === "string") out.color = c
  const unit = Math.max(1 / scale, 1)
  const raw =
    patch.strokeWidth !== undefined
      ? patch.strokeWidth / (kind === "highlight" ? 1.6 : 1)
      : patch.fontSize !== undefined
        ? patch.fontSize
        : patch.width !== undefined && kind === "step"
          ? patch.width
          : patch.amount
  if (raw !== undefined) out.size = raw / unit
  return out
}

function Properties({
  nodes,
  apply,
  tool,
}: {
  nodes: SceneNode[]
  apply: (patch: Partial<SceneNode> | ((n: SceneNode) => Partial<SceneNode>), key: string) => void
  tool: boolean
}) {
  const ids = nodes.map((n) => n.id)
  const kinds = new Set(nodes.map((n) => n.kind))
  const has = (...k: Kind[]) => k.some((x) => kinds.has(x))
  const only = (k: Kind) => kinds.size === 1 && kinds.has(k)
  const kind = nodes[0]!.kind
  const ck = kinds.size === 1 ? COLOR_KEY[kind] : undefined
  const [open, setOpen] = useState(false)
  const [lock, setLock] = useState(true)
  const n0 = nodes[0]!

  const setBox = (key: "width" | "height", v: number) =>
    patchNodes(
      ids,
      (n) => {
        const h = nodeH(n)
        const ratio = n.width / (h || 1)
        if (key === "width") return resizeNode(n, v, lock && n.kind !== "text" ? v / ratio : h)
        return resizeNode(n, lock ? v * ratio : n.width, v)
      },
      "box"
    )

  return (
    <div className="space-y-5 p-4">
      {ck && (
        <ColorRow
          label={COLOR_LABEL[kind] ?? "Color"}
          none={only("text")}
          value={common(nodes, ck) as V<string | null>}
          onChange={(c) => {
            if (!c && !only("text")) return
            apply(only("text") ? { bg: c } : ({ [ck]: c } as Partial<SceneNode>), "color")
          }}
        />
      )}
      {only("text") && !tool && (
        <ColorRow label="Text color" value={common(nodes, "fill")} onChange={(c) => c && apply({ fill: c }, "fill")} />
      )}
      {(only("rect") || only("ellipse")) && !tool && (
        <ColorRow label="Fill color" none value={common(nodes, "fill")} onChange={(c) => apply({ fill: c }, "fill")} />
      )}
      {has(...STROKE_KINDS) && (
        <SliderField
          label="Thickness"
          min={1}
          max={Math.max(40, ...nodes.map((n) => n.strokeWidth))}
          value={common(nodes, "strokeWidth")}
          onChange={(v) => apply({ strokeWidth: v }, "sw")}
          fmt={(v) => `${Math.round(v)} px`}
        />
      )}
      {only("text") && (
        <SliderField
          label="Text size"
          min={8}
          max={Math.max(160, ...nodes.map((n) => n.fontSize))}
          value={common(nodes, "fontSize")}
          onChange={(v) => apply({ fontSize: v }, "fs")}
          fmt={(v) => `${Math.round(v)} px`}
        />
      )}
      {only("step") && (
        <SliderField
          label="Badge size"
          min={12}
          max={Math.max(120, ...nodes.map((n) => n.width))}
          value={common(nodes, "width")}
          onChange={(v) => apply({ width: v, height: v, fontSize: Math.round(v * 0.55) }, "size")}
          fmt={(v) => `${Math.round(v)} px`}
        />
      )}
      {only("pixelate") && (
        <SliderField
          label="Blur strength"
          min={3}
          max={80}
          value={common(nodes, "amount")}
          onChange={(v) => apply({ amount: v }, "amount")}
          fmt={(v) => `${Math.round(v)} px`}
        />
      )}
      {!tool && (
        <>
          {only("text") && (
            <div className="grid grid-cols-[auto_1fr] items-end gap-3">
              <Field label="Style">
                <ToggleGroup
                  type="single"
                  variant="outline"
                  value={common(nodes, "bold") === true ? "bold" : ""}
                  onValueChange={(v) => apply({ bold: v === "bold" }, "bold")}
                  aria-label="Text style"
                >
                  <ToggleGroupItem value="bold" aria-label="Bold" className="size-9"><Bold /></ToggleGroupItem>
                </ToggleGroup>
              </Field>
              <Segmented
                label="Alignment"
                value={common(nodes, "align") as V<SceneNode["align"]>}
                onChange={(v) => apply({ align: v }, "align")}
                items={[
                  { value: "left", label: "Align left", icon: <AlignLeft /> },
                  { value: "center", label: "Align center", icon: <AlignCenter /> },
                  { value: "right", label: "Align right", icon: <AlignRight /> },
                ]}
              />
            </div>
          )}
          {only("rect") && (
            <SliderField
              label="Corner roundness"
              min={0}
              max={Math.max(60, ...nodes.map((n) => n.radius))}
              value={common(nodes, "radius")}
              onChange={(v) => apply({ radius: v }, "radius")}
            />
          )}
          {has("rect", "ellipse", "line", "arrow") && (
            <Segmented
              label="Line style"
              value={common(nodes, "dash") as V<SceneNode["dash"]>}
              onChange={(v) => apply({ dash: v }, "dash")}
              items={[
                { value: "solid", label: "Solid", icon: <LinePreview dash="" /> },
                { value: "dashed", label: "Dashed", icon: <LinePreview dash="6 4" /> },
                { value: "dotted", label: "Dotted", icon: <LinePreview dash="0.1 5" /> },
              ]}
            />
          )}
          {has("line", "arrow") && (
            <Segmented
              label="Arrowheads"
              value={common(nodes, "head") as V<SceneNode["head"]>}
              onChange={(v) => apply({ head: v }, "head")}
              items={[
                { value: "none", label: "No arrowhead", icon: <Minus /> },
                { value: "end", label: "Arrowhead at the end", icon: <ArrowRight /> },
                { value: "both", label: "Arrowheads at both ends", icon: <ArrowLeftRight /> },
              ]}
            />
          )}
          <SliderField
            label="Transparency"
            min={0}
            max={90}
            value={common(nodes, "opacity") === MIXED ? MIXED : Math.round((1 - (common(nodes, "opacity") as number)) * 100)}
            onChange={(v) => apply({ opacity: 1 - v / 100 }, "opacity")}
            fmt={(v) => `${v}%`}
          />

          <div className="space-y-3 border-t pt-4">
            <Heading>Arrange</Heading>
            <Field label="Align">
              <div className="flex flex-wrap gap-1.5">
                <IconAction label="Align left" disabled={nodes.length < 2} onClick={() => align("left" as AlignMode)}><AlignStartVertical /></IconAction>
                <IconAction label="Align centers" disabled={nodes.length < 2} onClick={() => align("hcenter")}><AlignCenterVertical /></IconAction>
                <IconAction label="Align right" disabled={nodes.length < 2} onClick={() => align("right")}><AlignEndVertical /></IconAction>
                <IconAction label="Align top" disabled={nodes.length < 2} onClick={() => align("top")}><AlignStartHorizontal /></IconAction>
                <IconAction label="Align middles" disabled={nodes.length < 2} onClick={() => align("vcenter")}><AlignCenterHorizontal /></IconAction>
                <IconAction label="Align bottom" disabled={nodes.length < 2} onClick={() => align("bottom")}><AlignEndHorizontal /></IconAction>
              </div>
            </Field>
            <Field label="Space evenly">
              <div className="flex gap-1.5">
                <IconAction label="Space evenly across" disabled={nodes.length < 3} onClick={() => distribute("h")}><AlignHorizontalSpaceBetween /></IconAction>
                <IconAction label="Space evenly down" disabled={nodes.length < 3} onClick={() => distribute("v")}><AlignVerticalSpaceBetween /></IconAction>
                {nodes.length < 3 && (
                  <span className="self-center pl-1 text-xs text-muted-foreground">Select 3 or more layers</span>
                )}
              </div>
            </Field>
            <Field label="Stacking order">
              <div className="flex gap-1.5">
                <IconAction label="Bring to front" combo="Ctrl Shift ]" onClick={() => reorder("front")}><BringToFront /></IconAction>
                <IconAction label="Bring forward" combo="Ctrl ]" onClick={() => reorder("forward")}><ArrowUp /></IconAction>
                <IconAction label="Send backward" combo="Ctrl [" onClick={() => reorder("backward")}><ArrowDown /></IconAction>
                <IconAction label="Send to back" combo="Ctrl Shift [" onClick={() => reorder("back")}><SendToBack /></IconAction>
              </div>
            </Field>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => duplicate()}>
                <Copy /> Duplicate
              </Button>
              <Button variant="outline" className="flex-1 text-destructive hover:text-destructive" onClick={deleteSelection}>
                <Trash2 /> Delete
              </Button>
            </div>
          </div>

          <Collapsible open={open} onOpenChange={setOpen} className="border-t pt-3">
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="-ml-2 h-8 gap-1 px-2 text-sm font-semibold">
                <ChevronRight className={cn("transition-transform", open && "rotate-90")} />
                Position and size
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-3 pt-3">
              <div className="grid grid-cols-2 gap-3">
                <NumField label="X" value={nodes.length === 1 ? n0.x : common(nodes, "x")} onCommit={(v) => patchNodes(ids, nodes.length === 1 ? { x: v } : (n) => ({ x: n.x + (v - n0.x) }), "x")} />
                <NumField label="Y" value={nodes.length === 1 ? n0.y : common(nodes, "y")} onCommit={(v) => patchNodes(ids, nodes.length === 1 ? { y: v } : (n) => ({ y: n.y + (v - n0.y) }), "y")} />
                <NumField label="Width" min={1} value={common(nodes, "width")} onCommit={(v) => setBox("width", v)} />
                <NumField label="Height" min={1} disabled={only("text")} value={only("text") ? Math.round(nodeH(n0)) : common(nodes, "height")} onCommit={(v) => setBox("height", v)} />
                <NumField label="Rotation (°)" value={common(nodes, "rotation")} disabled={has("line", "arrow", "pen", "highlight", "pixelate")} onCommit={(v) => apply({ rotation: v }, "rot")} />
                <div className="flex items-end gap-2 pb-2">
                  <Switch id="lock-aspect" checked={lock} onCheckedChange={setLock} />
                  <Label htmlFor="lock-aspect" className="text-sm font-normal">Keep proportions</Label>
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>
        </>
      )}
      {tool && <p className="text-xs text-muted-foreground">Used for the next one you draw.</p>}
    </div>
  )
}

function ToolSettings({ tool }: { tool: DrawKind }) {
  const defaults = useStore((s) => s.defaults)
  const scale = useView((v) => v.scale)
  // A sample layer built from the remembered style; edits write back to it.
  const sample = useMemo(() => createNode(tool, { id: "sample" }), [tool, defaults, scale]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Properties
      nodes={[sample]}
      tool
      apply={(patch) => {
        const p = typeof patch === "function" ? patch(sample) : patch
        const s = toolStylePatch(tool, p, scale)
        if (s.color || s.size) rememberStyle(tool, s)
      }}
    />
  )
}

export function DesignPanel() {
  const tool = useStore((s) => s.tool)
  const nodes = useStore((s) => s.scene.nodes)
  const selection = useStore((s) => s.selection)
  const picked = nodes.filter((n) => selection.includes(n.id))
  const meta = TOOL_META[tool]
  const draw = tool !== "select" && tool !== "crop"

  let title = "Nothing selected"
  let TitleIcon: React.ElementType | null = null
  if (tool === "crop") {
    title = "Crop"
    TitleIcon = Crop
  } else if (picked.length === 1) {
    title = picked[0]!.name
    TitleIcon = KIND_ICON[picked[0]!.kind]
  } else if (picked.length > 1) title = `${picked.length} layers selected`
  else if (draw) {
    title = `${meta.label} settings`
    TitleIcon = meta.icon
  }

  return (
    <section aria-label="Design" className="flex h-full min-h-0 flex-col">
      <div className="flex h-11 shrink-0 items-center gap-2 border-b px-4">
        {TitleIcon && <TitleIcon className="size-4 shrink-0 text-muted-foreground" />}
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{title}</h2>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {tool === "crop" ? (
          <CropPanel />
        ) : picked.length ? (
          <Properties nodes={picked} tool={false} apply={(p, key) => {
            patchNodes(picked.map((n) => n.id), p, "prop:" + key)
            for (const k of new Set(picked.map((n) => n.kind)))
              if (k !== "image") {
                const n = picked.find((x) => x.kind === k)!
                const pp = typeof p === "function" ? p(n) : p
                const s = toolStylePatch(k as DrawKind, pp, getView().scale)
                if (s.color || s.size) rememberStyle(k as DrawKind, s)
              }
          }} />
        ) : draw ? (
          <>
            <p className="px-4 pt-4 text-sm text-muted-foreground">{meta.hint}</p>
            <ToolSettings tool={tool as DrawKind} />
          </>
        ) : (
          <p className="px-4 pt-4 text-sm text-muted-foreground">
            Click a layer on the canvas or in the list to edit it. Pick a tool on the left to draw. Press <Kbd>?</Kbd> to see every shortcut.
          </p>
        )}
      </div>
    </section>
  )
}
