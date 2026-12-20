import { Button } from "@workspace/ui/components/button"
import { Kbd } from "@workspace/ui/components/kbd"
import { Separator } from "@workspace/ui/components/separator"
import { Toggle } from "@workspace/ui/components/toggle"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import { cn } from "@workspace/ui/lib/utils"
import { ImagePlus, Keyboard, Pin } from "lucide-react"

import { ui } from "./actions"
import { TOOL_META } from "./icons"
import { setTool, toggleToolLock, useStore } from "./store"
import type { ToolId } from "./types"

const ORDER: (ToolId | "sep")[] = [
  "select",
  "crop",
  "sep",
  "arrow",
  "rect",
  "ellipse",
  "line",
  "text",
  "step",
  "pen",
  "highlight",
  "pixelate",
]

function Tip({ label, k, children }: { label: string; k?: string; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="right" className="flex items-center gap-2">
        {label}
        {k && <Kbd>{k}</Kbd>}
      </TooltipContent>
    </Tooltip>
  )
}

export function ToolRail() {
  const tool = useStore((s) => s.tool)
  const lock = useStore((s) => s.toolLock)
  return (
    <nav aria-label="Tools" className="flex w-12 shrink-0 flex-col items-center gap-1 border-r bg-background py-2">
      {ORDER.map((t, i) => {
        if (t === "sep") return <Separator key={i} className="my-1 w-6" />
        const m = TOOL_META[t]
        return (
          <Tip key={t} label={m.tip ?? m.label} k={m.key}>
            <Button
              variant="ghost"
              size="icon"
              aria-label={m.label}
              aria-pressed={tool === t}
              onClick={() => setTool(t)}
              className={cn(tool === t && "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground")}
            >
              <m.icon />
            </Button>
          </Tip>
        )
      })}
      <Separator className="my-1 w-6" />
      <Tip label="Add image" k="I">
        <Button variant="ghost" size="icon" aria-label="Add image" onClick={() => ui.openImage()}>
          <ImagePlus />
        </Button>
      </Tip>
      <div className="mt-auto flex flex-col items-center gap-1">
        <Tip label={lock ? "Tool stays active" : "Keep tool active (or press its key twice)"}>
          <Toggle aria-label="Keep tool active" pressed={lock} onPressedChange={() => toggleToolLock()}>
            <Pin />
          </Toggle>
        </Tip>
        <Tip label="Keyboard shortcuts" k="?">
          <Button variant="ghost" size="icon" aria-label="Keyboard shortcuts" onClick={() => ui.openShortcuts()}>
            <Keyboard />
          </Button>
        </Tip>
      </div>
    </nav>
  )
}
