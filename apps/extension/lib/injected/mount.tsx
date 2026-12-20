import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { X } from "lucide-react"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { createRoot } from "react-dom/client"
import { Logo } from "../../entrypoints/popup/logo"
import panelCss from "./panel.css?inline"

/**
 * The in-page tool window: a small floating panel rendered in a closed shadow
 * root with the real theme CSS inlined, so tools look exactly like they do in
 * the popup. Draggable from its header, defaults to the top-right corner, and
 * remembers where the person put it for the rest of the tab session. One
 * window at a time (it registers the shared tool-stop handler).
 */

const WIDTH = 360
const MARGIN = 12
const HEADER_HEIGHT = 48

type Pos = { x: number; y: number }

const posKey = (id: string) => `latebro:panel-pos:${id}`

const windowWidth = () => Math.min(WIDTH, window.innerWidth - 2 * MARGIN)

const clampPos = (p: Pos): Pos => ({
  x: Math.min(
    Math.max(p.x, MARGIN),
    Math.max(MARGIN, window.innerWidth - windowWidth() - MARGIN)
  ),
  y: Math.min(
    Math.max(p.y, MARGIN),
    Math.max(MARGIN, window.innerHeight - HEADER_HEIGHT - MARGIN)
  ),
})

const readPos = (id: string): Pos => {
  try {
    const raw = sessionStorage.getItem(posKey(id))
    if (raw) return clampPos(JSON.parse(raw) as Pos)
  } catch {
    /* no session storage: default position */
  }
  return {
    x: Math.max(MARGIN, window.innerWidth - windowWidth() - MARGIN),
    y: MARGIN,
  }
}

const readTheme = async (): Promise<boolean> => {
  try {
    const got = await browser.storage.local.get("latebro:popup-theme")
    return got["latebro:popup-theme"] === "dark"
  } catch {
    return false
  }
}

const PanelChrome = ({
  id,
  title,
  onClose,
  children,
}: {
  id: string
  title: string
  onClose: () => void
  children: ReactNode
}) => {
  const [dark, setDark] = useState(false)
  const [pos, setPosState] = useState<Pos>(() => readPos(id))
  const drag = useRef<{
    pointerX: number
    pointerY: number
    origin: Pos
  } | null>(null)

  useEffect(() => {
    void readTheme().then(setDark)
  }, [])

  // Keep the window on screen when the viewport changes.
  useEffect(() => {
    const onResize = () => setPosState((p) => clampPos(p))
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [])

  // The position survives within the tab session, not forever.
  useEffect(() => {
    try {
      sessionStorage.setItem(posKey(id), JSON.stringify(pos))
    } catch {
      /* no session storage: the position just resets on reload */
    }
  }, [id, pos])

  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    // The close button stays a button; everything else in the header drags.
    if ((e.target as HTMLElement).closest("button")) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { pointerX: e.clientX, pointerY: e.clientY, origin: pos }
  }
  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const d = drag.current
    if (!d) return
    setPosState(
      clampPos({
        x: d.origin.x + e.clientX - d.pointerX,
        y: d.origin.y + e.clientY - d.pointerY,
      })
    )
  }
  const onPointerUp = () => {
    drag.current = null
  }

  return (
    <div
      dir="ltr"
      className={cn(
        "pointer-events-auto fixed flex max-h-[calc(100vh-2rem)] flex-col overflow-hidden rounded-xl border bg-background font-sans text-base leading-normal shadow-2xl",
        dark && "dark"
      )}
      style={{
        left: pos.x,
        top: pos.y,
        width: `${windowWidth()}px`,
        // Never grow past the viewport below the window's own position.
        maxHeight: `calc(100vh - ${pos.y + 24}px)`,
      }}
    >
      <header
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        className="flex h-12 shrink-0 cursor-grab touch-none select-none items-center gap-2 border-b bg-background pr-1.5 pl-2 active:cursor-grabbing"
      >
        <span
          aria-hidden
          className="text-signal grid size-7 shrink-0 place-items-center rounded-md bg-foreground"
        >
          <Logo className="w-4" />
        </span>
        <h1 className="min-w-0 flex-1 truncate text-sm font-semibold">
          {title}
        </h1>
        <Button variant="ghost" size="icon" onClick={onClose} title="Close">
          <X />
          <span className="sr-only">Close</span>
        </Button>
      </header>
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto bg-card p-4">
        {children}
      </div>
    </div>
  )
}

export type MountedPanel = { close: () => void }

/**
 * Mounts a tool window into the page. Returns a close handle; the shared
 * `__latebroToolStop` mechanism can close it remotely (a new launch always
 * stops the open window first).
 */
export function mountToolPanel(opts: {
  id: string
  title: string
  children: ReactNode
}): MountedPanel {
  const w = window as unknown as {
    __latebroPanel?: string
    __latebroToolStop?: () => void
  }
  if (w.__latebroPanel === opts.id) return { close: () => {} }
  w.__latebroPanel = opts.id

  const host = document.createElement("div")
  // A transparent full-viewport layer; only the window itself takes clicks.
  host.style.cssText =
    "display:block;position:fixed;inset:0;z-index:2147483647;pointer-events:none;margin:0;padding:0;border:0"
  host.setAttribute("data-latebro-panel", opts.id)

  const shadow = host.attachShadow({ mode: "closed" })
  const style = document.createElement("style")
  style.textContent = panelCss
  shadow.append(style)
  const mountPoint = document.createElement("div")
  shadow.append(mountPoint)

  const root = createRoot(mountPoint)

  const close = () => {
    root.unmount()
    host.remove()
    if (w.__latebroPanel === opts.id) delete w.__latebroPanel
    if (w.__latebroToolStop === stop) delete w.__latebroToolStop
  }
  const stop = close

  root.render(
    <PanelChrome id={opts.id} title={opts.title} onClose={close}>
      {opts.children}
    </PanelChrome>
  )

  w.__latebroToolStop = stop
  document.documentElement.append(host)
  return { close }
}
