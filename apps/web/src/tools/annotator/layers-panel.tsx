import { Button } from "@workspace/ui/components/button"
import { ContextMenu, ContextMenuTrigger } from "@workspace/ui/components/context-menu"
import { Input } from "@workspace/ui/components/input"
import { cn } from "@workspace/ui/lib/utils"
import { Eye, EyeOff, GripVertical, Lock, LockOpen } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { getAsset } from "./assets"
import { KIND_ICON } from "./icons"
import { NodeMenuContent } from "./menu"
import {
  getState,
  moveLayers,
  patchNodes,
  select,
  setHover,
  setRenaming,
  toggleSelect,
  useStore,
} from "./store"
import type { SceneNode } from "./types"

const drag = { ids: [] as string[] }

function Thumb({ node }: { node: SceneNode }) {
  const Icon = KIND_ICON[node.kind]
  const asset = node.kind === "image" ? getAsset(node.assetId) : null
  return (
    <span className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-md border bg-muted text-foreground/80">
      {asset ? (
        <img src={asset.el.src} alt="" className="size-full object-cover" draggable={false} />
      ) : (
        <Icon className="size-4" />
      )}
    </span>
  )
}

function Row({
  node,
  selected,
  hovered,
  onPick,
  drop,
  setDrop,
}: {
  node: SceneNode
  selected: boolean
  hovered: boolean
  onPick: (e: React.MouseEvent) => void
  drop: "above" | "below" | null
  setDrop: (d: "above" | "below" | null) => void
}) {
  const renaming = useStore((s) => s.renamingId === node.id)
  const [name, setName] = useState(node.name)
  const [seen, setSeen] = useState(node.name)
  if (seen !== node.name) {
    setSeen(node.name)
    setName(node.name)
  }
  const finish = (save: boolean) => {
    const v = name.trim()
    if (save && v && v !== node.name) patchNodes([node.id], { name: v })
    setRenaming(null)
  }
  const show = selected || hovered
  return (
    <div
      id={`layer-${node.id}`}
      role="option"
      aria-selected={selected}
      draggable={!renaming}
      onDragStart={(e) => {
        if (!selected) select([node.id])
        drag.ids = getState().selection
        e.dataTransfer.effectAllowed = "move"
        e.dataTransfer.setData("text/plain", node.name)
      }}
      onDragOver={(e) => {
        if (!drag.ids.length) return
        e.preventDefault()
        const r = e.currentTarget.getBoundingClientRect()
        setDrop(e.clientY < r.top + r.height / 2 ? "above" : "below")
      }}
      onDragLeave={() => setDrop(null)}
      onDrop={(e) => {
        e.preventDefault()
        if (drop) moveLayers(drag.ids, node.id, drop)
        drag.ids = []
        setDrop(null)
      }}
      onDragEnd={() => {
        drag.ids = []
        setDrop(null)
      }}
      onClick={onPick}
      onDoubleClick={() => setRenaming(node.id)}
      onMouseEnter={() => setHover(node.id)}
      onMouseLeave={() => setHover(null)}
      className={cn(
        "group relative flex h-10 shrink-0 cursor-default items-center gap-1.5 rounded-lg pr-1.5 pl-0.5 text-sm select-none",
        selected
          ? "bg-primary/12 text-foreground ring-1 ring-primary/60 ring-inset"
          : hovered && "bg-muted",
        !node.visible && "text-muted-foreground",
        drop === "above" && "before:absolute before:inset-x-1 before:-top-px before:h-0.5 before:rounded before:bg-primary",
        drop === "below" && "after:absolute after:inset-x-1 after:-bottom-px after:h-0.5 after:rounded after:bg-primary"
      )}
    >
      <GripVertical
        aria-hidden
        className={cn("size-4 shrink-0 cursor-grab text-muted-foreground", show ? "opacity-70" : "opacity-0")}
      />
      <Thumb node={node} />
      {renaming ? (
        <Input
          autoFocus
          value={name}
          aria-label="Layer name"
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => finish(true)}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            e.stopPropagation()
            if (e.key === "Enter") finish(true)
            if (e.key === "Escape") finish(false)
          }}
          className="h-7 min-w-0 flex-1 px-2 py-0 text-sm md:text-sm"
        />
      ) : (
        <span className={cn("min-w-0 flex-1 truncate", selected && "font-medium", !node.visible && "line-through decoration-muted-foreground/50")}>
          {node.name}
        </span>
      )}
      <Button
        variant="ghost"
        size="icon"
        aria-label={node.visible ? "Hide layer" : "Show layer"}
        className={cn("size-7 shrink-0", !(show || !node.visible) && "opacity-0 focus-visible:opacity-100")}
        onClick={(e) => {
          e.stopPropagation()
          patchNodes([node.id], { visible: !node.visible })
        }}
      >
        {node.visible ? <Eye /> : <EyeOff />}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={node.locked ? "Unlock layer" : "Lock layer"}
        className={cn("size-7 shrink-0", !(show || node.locked) && "opacity-0 focus-visible:opacity-100")}
        onClick={(e) => {
          e.stopPropagation()
          patchNodes([node.id], { locked: !node.locked })
        }}
      >
        {node.locked ? <Lock /> : <LockOpen />}
      </Button>
    </div>
  )
}

export function LayersPanel() {
  const nodes = useStore((s) => s.scene.nodes)
  const selection = useStore((s) => s.selection)
  const hover = useStore((s) => s.hoverId)
  const anchor = useRef<string | null>(null)
  const [dropId, setDropId] = useState<{ id: string; where: "above" | "below" } | null>(null)
  const list = [...nodes].reverse()

  useEffect(() => {
    const id = selection[selection.length - 1]
    if (id) document.getElementById(`layer-${id}`)?.scrollIntoView({ block: "nearest" })
  }, [selection])

  const pick = (n: SceneNode) => (e: React.MouseEvent) => {
    if (e.shiftKey && anchor.current) {
      const a = list.findIndex((x) => x.id === anchor.current)
      const b = list.findIndex((x) => x.id === n.id)
      if (a >= 0 && b >= 0)
        return select(list.slice(Math.min(a, b), Math.max(a, b) + 1).map((x) => x.id))
    }
    if (e.metaKey || e.ctrlKey || e.shiftKey) toggleSelect(n.id)
    else select([n.id])
    anchor.current = n.id
  }

  return (
    <section aria-label="Layers" className="flex h-full min-h-0 flex-col">
      <div className="flex h-11 shrink-0 items-center justify-between px-4">
        <h2 className="text-sm font-semibold">Layers</h2>
        <span className="text-xs text-muted-foreground tabular-nums">{nodes.length}</span>
      </div>
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <div role="listbox" aria-multiselectable aria-label="Layers" className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
            {list.length === 0 && (
              <p className="px-2 py-8 text-center text-sm text-muted-foreground">
                Your marks will appear here.
              </p>
            )}
            {list.map((n) => (
              <Row
                key={n.id}
                node={n}
                selected={selection.includes(n.id)}
                hovered={hover === n.id}
                onPick={pick(n)}
                drop={dropId?.id === n.id ? dropId.where : null}
                setDrop={(d) => setDropId(d ? { id: n.id, where: d } : null)}
              />
            ))}
          </div>
        </ContextMenuTrigger>
        <NodeMenuContent />
      </ContextMenu>
    </section>
  )
}
