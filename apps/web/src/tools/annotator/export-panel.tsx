import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { Kbd } from "@workspace/ui/components/kbd"
import { Label } from "@workspace/ui/components/label"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/collapsible"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@workspace/ui/components/input-group"
import { ChevronDown, Clipboard, Download, Files, Layers } from "lucide-react"
import { useMemo } from "react"

import { usePersisted } from "~/lib/use-persisted"

import {
  copyCanvas,
  defaultFileBase,
  downloadCanvas,
  downloadEach,
  downloadSelection,
  setExport,
  setExportName,
  useExportName,
  useExportSettings,
} from "./actions"
import { canvasTarget, safeRatio } from "./render"
import { keyParts } from "./shortcuts"
import { useStore } from "./store"

function Tip({
  label,
  combo,
  children,
}: {
  label: string
  combo: string
  children: React.ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent className="flex items-center gap-2">
        {label}
        <Kbd>{keyParts(combo).join(" ")}</Kbd>
      </TooltipContent>
    </Tooltip>
  )
}

export function ExportPanel() {
  const ex = useExportSettings()
  const name = useExportName()
  // Closed by default: export is not needed every minute. The choice is remembered.
  const [open, setOpen] = usePersisted("latebro:annotator:export-open", false)
  const scene = useStore((s) => s.scene)
  const selection = useStore((s) => s.selection)
  const count = useMemo(
    () => scene.nodes.filter((n) => selection.includes(n.id)).length,
    [scene, selection]
  )
  const target = canvasTarget(scene)
  const dims = target
    ? (() => {
        const r = safeRatio(target.rect, ex.scale)
        return `${Math.ceil(target.rect.w * r)} × ${Math.ceil(target.rect.h * r)} px`
      })()
    : null
  const fmt = ex.format.toUpperCase()
  return (
    <Collapsible open={open} onOpenChange={setOpen} asChild>
      <section aria-label="Export" className="shrink-0 border-t">
        <CollapsibleTrigger asChild>
          <Button
            variant="ghost"
            className="h-11 w-full justify-between rounded-none px-4 text-sm font-semibold"
          >
            Export
            <ChevronDown
              className={`transition-transform ${open ? "rotate-180" : ""}`}
            />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-2.5 px-4 pt-1 pb-3">
          <div className="space-y-1.5">
            <Label htmlFor="export-name" className="text-sm font-normal">
              File name
            </Label>
            <InputGroup>
              <InputGroupInput
                id="export-name"
                value={name}
                onChange={(e) => setExportName(e.target.value)}
                placeholder={defaultFileBase()}
                maxLength={80}
                spellCheck={false}
                autoComplete="off"
              />
              <InputGroupAddon align="inline-end">
                <InputGroupText>.{ex.format}</InputGroupText>
              </InputGroupAddon>
            </InputGroup>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Label id="export-size" className="text-sm font-normal">
                Size
              </Label>
              <ToggleGroup
                type="single"
                variant="outline"
                value={String(ex.scale)}
                onValueChange={(v) =>
                  v && setExport({ scale: Number(v) as 1 | 2 })
                }
                aria-labelledby="export-size"
              >
                <ToggleGroupItem value="1" className="h-8 px-3 text-sm">
                  1x
                </ToggleGroupItem>
                <ToggleGroupItem value="2" className="h-8 px-3 text-sm">
                  2x
                </ToggleGroupItem>
              </ToggleGroup>
            </div>
            <div className="flex items-center gap-2">
              <Label id="export-format" className="text-sm font-normal">
                Format
              </Label>
              <ToggleGroup
                type="single"
                variant="outline"
                value={ex.format}
                onValueChange={(v) =>
                  v && setExport({ format: v as "png" | "jpg" })
                }
                aria-labelledby="export-format"
              >
                <ToggleGroupItem value="png" className="h-8 px-2.5 text-sm">
                  PNG
                </ToggleGroupItem>
                <ToggleGroupItem value="jpg" className="h-8 px-2.5 text-sm">
                  JPG
                </ToggleGroupItem>
              </ToggleGroup>
            </div>
          </div>
          <p className="min-h-5 text-xs leading-5 text-muted-foreground">
            {dims ? `Your image will be ${dims}.` : "Add an image to export."}
          </p>
          <Tip label="Download" combo="mod+s">
            <Button
              className="h-9 w-full"
              disabled={!target}
              onClick={downloadCanvas}
            >
              <Download /> Download {fmt}
            </Button>
          </Tip>
          <div className="flex gap-2">
            <Tip label="Copy image" combo="mod+shift+c">
              <Button
                variant="outline"
                className="flex-1"
                disabled={!target}
                onClick={copyCanvas}
              >
                <Clipboard /> Copy image
              </Button>
            </Tip>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" aria-label="More export options">
                  More <ChevronDown />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-72">
                <DropdownMenuItem
                  disabled={!count}
                  onSelect={downloadSelection}
                  className="items-start gap-3 py-2"
                >
                  <Layers className="mt-0.5" />
                  <span className="flex flex-col">
                    <span>Download selected layer only</span>
                    <span className="text-xs text-muted-foreground">
                      Just the area the selection covers.
                    </span>
                  </span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={!count}
                  onSelect={downloadEach}
                  className="items-start gap-3 py-2"
                >
                  <Files className="mt-0.5" />
                  <span className="flex flex-col">
                    <span>Download each layer as a ZIP</span>
                    <span className="text-xs text-muted-foreground">
                      One file per selected layer, bundled together.
                    </span>
                  </span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CollapsibleContent>
      </section>
    </Collapsible>
  )
}
