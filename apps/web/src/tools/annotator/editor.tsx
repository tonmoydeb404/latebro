import { Button } from "@workspace/ui/components/button"
import {
  ContextMenu,
  ContextMenuTrigger,
} from "@workspace/ui/components/context-menu"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Kbd } from "@workspace/ui/components/kbd"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@workspace/ui/components/resizable"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import {
  ChevronDown,
  Download,
  ImagePlus,
  Lightbulb,
  PanelRight,
  Redo2,
  Undo2,
  X,
} from "lucide-react"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { toast } from "sonner"

import { HeaderActions } from "~/components/header-actions"

import {
  downloadCanvas,
  fitAll,
  ui,
  zoom100,
  zoomToSelection,
} from "./actions"
import { loadSession, saveSession } from "./assets"
import { Canvas } from "./canvas"
import { DesignPanel } from "./properties-panel"
import { ExportPanel } from "./export-panel"
import { LayersPanel } from "./layers-panel"
import { NodeMenuContent } from "./menu"
import { handleKey, isTyping, keyParts } from "./shortcuts"
import { ShortcutsDialog } from "./shortcuts-dialog"
import { StatusBar } from "./status-bar"
import {
  addImages,
  dismissTip,
  getState,
  isNarrow,
  loadScene,
  pasteClip,
  redo,
  setReady,
  setSheet,
  toggleSidebar,
  startBlank,
  subscribe,
  undo,
  useStore,
} from "./store"
import { ToolRail } from "./tool-rail"
import { getView, setView, toWorld, useView, zoomBy, zoomTo } from "./view"

function useNarrow() {
  return useSyncExternalStore(
    (f) => {
      const m = window.matchMedia("(max-width: 899px)")
      m.addEventListener("change", f)
      return () => m.removeEventListener("change", f)
    },
    () => window.matchMedia("(max-width: 899px)").matches,
    () => false
  )
}

function Inspector() {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <ResizablePanelGroup orientation="vertical" className="min-h-0 flex-1">
        <ResizablePanel defaultSize={50} minSize={20}>
          <LayersPanel />
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={50} minSize={25}>
          <DesignPanel />
        </ResizablePanel>
      </ResizablePanelGroup>
      <ExportPanel />
    </div>
  )
}

const fail = (e: unknown) =>
  toast.error(e instanceof Error ? e.message : "Could not add that image")

function Tip({ label, combo, children }: { label: string; combo?: string; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent className="flex items-center gap-2">
        {label}
        {combo && <Kbd>{keyParts(combo).join(" ")}</Kbd>}
      </TooltipContent>
    </Tooltip>
  )
}

function Header() {
  const canUndo = useStore((s) => s.past.length > 0)
  const canRedo = useStore((s) => s.future.length > 0)
  const open = useStore((s) => (isNarrow() ? s.sheetOpen : s.sidebarOpen))
  const empty = useStore((s) => s.scene.nodes.length === 0)
  const zoom = useView((v) => Math.round(v.scale * 100))
  return (
    <HeaderActions>
      <Button variant="outline" size="sm" onClick={() => ui.openImage()}>
        <ImagePlus /> <span className="hidden md:inline">Open image</span>
      </Button>
      <Tip label="Undo" combo="mod+z">
        <Button variant="ghost" size="icon" aria-label="Undo" disabled={!canUndo} onClick={undo}>
          <Undo2 />
        </Button>
      </Tip>
      <Tip label="Redo" combo="mod+shift+z">
        <Button variant="ghost" size="icon" aria-label="Redo" disabled={!canRedo} onClick={redo}>
          <Redo2 />
        </Button>
      </Tip>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="w-[4.5rem] justify-between tabular-nums" aria-label="Zoom">
            {zoom}% <ChevronDown />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem onSelect={() => zoomBy(1.25)}>Zoom in <DropdownMenuShortcut>{keyParts("mod+=").join(" ")}</DropdownMenuShortcut></DropdownMenuItem>
          <DropdownMenuItem onSelect={() => zoomBy(0.8)}>Zoom out <DropdownMenuShortcut>{keyParts("mod+-").join(" ")}</DropdownMenuShortcut></DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={fitAll}>Zoom to fit <DropdownMenuShortcut>{keyParts("shift+1").join(" ")}</DropdownMenuShortcut></DropdownMenuItem>
          <DropdownMenuItem onSelect={zoomToSelection}>Zoom to selection <DropdownMenuShortcut>{keyParts("shift+2").join(" ")}</DropdownMenuShortcut></DropdownMenuItem>
          <DropdownMenuItem onSelect={zoom100}>100% <DropdownMenuShortcut>{keyParts("mod+0").join(" ")}</DropdownMenuShortcut></DropdownMenuItem>
          <DropdownMenuItem onSelect={() => zoomTo(2)}>200%</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => zoomTo(0.5)}>50%</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Tip label="Toggle sidebar" combo="mod+\">
        <Button variant="ghost" size="icon" aria-label="Toggle sidebar" aria-pressed={open} onClick={toggleSidebar}>
          <PanelRight />
        </Button>
      </Tip>
      <Button size="sm" disabled={empty} onClick={downloadCanvas}>
        <Download /> <span className="hidden md:inline">Download</span>
      </Button>
    </HeaderActions>
  )
}

function EmptyState() {
  return (
    <div className="pointer-events-none absolute inset-0 z-[5] grid place-items-center p-6">
      <Empty className="pointer-events-auto max-w-sm border border-dashed bg-background/80">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ImagePlus />
          </EmptyMedia>
          <EmptyTitle>Paste, drop or open a screenshot</EmptyTitle>
          <EmptyDescription>
            Press <Kbd>{keyParts("mod+v").join(" ")}</Kbd> to paste from your clipboard. Nothing leaves your browser.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent className="flex-row justify-center">
          <Button onClick={() => ui.openImage()}>Open image</Button>
          <Button variant="outline" onClick={startBlank}>Blank canvas</Button>
        </EmptyContent>
      </Empty>
    </div>
  )
}

function TipPill() {
  const dismissed = useStore((s) => s.tipDismissed)
  if (dismissed) return null
  return (
    <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-lg border bg-popover py-1.5 pr-1.5 pl-3 text-xs text-popover-foreground shadow-md">
      <Lightbulb className="size-3.5 text-muted-foreground" />
      <span>
        Paste an image (<Kbd>{keyParts("mod+v").join(" ")}</Kbd>), then press <Kbd>A</Kbd> for arrows, <Kbd>C</Kbd> to crop.
      </span>
      <Button variant="ghost" size="icon" className="size-6" aria-label="Dismiss tip" onClick={dismissTip}>
        <X />
      </Button>
    </div>
  )
}

export function AnnotatorEditor() {
  const wrapRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [help, setHelp] = useState(false)
  const [dragging, setDragging] = useState(false)
  const dragDepth = useRef(0)
  const sidebar = useStore((s) => s.sidebarOpen)
  const sheet = useStore((s) => s.sheetOpen)
  const narrow = useNarrow()
  const nodes = useStore((s) => s.scene.nodes.length)
  const started = useStore((s) => s.started)
  const ready = useStore((s) => s.ready)

  useEffect(() => {
    ui.openImage = () => fileRef.current?.click()
    ui.openShortcuts = () => setHelp(true)
    return () => {
      ui.openImage = () => {}
      ui.openShortcuts = () => {}
    }
  }, [])

  // Restore the last session, then start autosaving.
  useEffect(() => {
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let unsub = () => {}
    void loadSession<{
      nodes: never[]
      crop: null
      view?: { scale: number; x: number; y: number }
    }>().then((data) => {
      if (cancelled) return
      if (data?.nodes?.length) {
        loadScene({ nodes: data.nodes, crop: data.crop ?? null })
        if (data.view) setView(data.view)
      }
      setReady()
      let last = getState().scene
      unsub = subscribe(() => {
        const sc = getState().scene
        if (sc === last) return
        last = sc
        clearTimeout(timer)
        timer = setTimeout(() => {
          const { x, y, scale } = getView()
          void saveSession(
            { nodes: sc.nodes, crop: sc.crop, view: { x, y, scale } },
            sc.nodes.filter((n) => n.kind === "image").map((n) => n.assetId)
          )
        }, 800)
      })
    })
    return () => {
      cancelled = true
      clearTimeout(timer)
      unsub()
    }
  }, [])

  // Global keys and paste.
  useEffect(() => {
    const kd = (e: KeyboardEvent) => void handleKey(e)
    const paste = (e: ClipboardEvent) => {
      if (isTyping(e.target)) return
      const files = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith("image/"))
      if (files.length) {
        e.preventDefault()
        addImages(files).catch(fail)
      } else if (pasteClip()) e.preventDefault()
    }
    window.addEventListener("keydown", kd)
    window.addEventListener("paste", paste)
    return () => {
      window.removeEventListener("keydown", kd)
      window.removeEventListener("paste", paste)
    }
  }, [])

  return (
    <div className="flex h-full min-h-0 flex-col">
      <Header />
      <div className="flex min-h-0 flex-1">
        <ToolRail />
        <ContextMenu>
          <ContextMenuTrigger asChild>
            <div
              ref={wrapRef}
              tabIndex={-1}
              data-annotator-canvas
              className="relative min-w-0 flex-1 touch-none overflow-hidden bg-muted/60 outline-none select-none"
              onDragEnter={(e) => {
                if (!e.dataTransfer.types.includes("Files")) return
                dragDepth.current++
                setDragging(true)
              }}
              onDragLeave={() => {
                dragDepth.current = Math.max(0, dragDepth.current - 1)
                if (!dragDepth.current) setDragging(false)
              }}
              onDragOver={(e) => {
                if (e.dataTransfer.types.includes("Files")) e.preventDefault()
              }}
              onDrop={(e) => {
                e.preventDefault()
                dragDepth.current = 0
                setDragging(false)
                const r = e.currentTarget.getBoundingClientRect()
                const at = toWorld(e.clientX - r.left, e.clientY - r.top)
                addImages([...e.dataTransfer.files], { at }).catch(fail)
              }}
            >
              <Canvas wrapRef={wrapRef} />
              {ready && nodes === 0 && !started && <EmptyState />}
              <TipPill />
              {dragging && (
                <div className="pointer-events-none absolute inset-2 z-20 grid place-items-center rounded-lg border-2 border-dashed border-primary bg-primary/5 text-sm font-medium text-primary">
                  Drop to add image
                </div>
              )}
            </div>
          </ContextMenuTrigger>
          <NodeMenuContent />
        </ContextMenu>
        {!narrow && sidebar && (
          <aside aria-label="Inspector" className="w-[320px] shrink-0 border-l bg-background">
            <Inspector />
          </aside>
        )}
      </div>
      <StatusBar />
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])]
          e.target.value = ""
          if (files.length) addImages(files).catch(fail)
        }}
      />
      <Sheet open={narrow && sheet} onOpenChange={setSheet}>
        <SheetContent className="w-[340px] max-w-[92vw] gap-0 p-0 sm:max-w-[340px]">
          <SheetHeader className="h-12 justify-center border-b px-4 py-0">
            <SheetTitle className="text-sm">Layers and settings</SheetTitle>
            <SheetDescription className="sr-only">Edit layers, appearance and export.</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1">
            <Inspector />
          </div>
        </SheetContent>
      </Sheet>
      <ShortcutsDialog open={help} onOpenChange={setHelp} />
    </div>
  )
}
