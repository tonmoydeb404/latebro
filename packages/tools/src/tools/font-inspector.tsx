import {
  FontGroup,
  WEIGHT_NAMES,
  analyzeFonts,
  fileName,
  googleFamilies,
  groupToCss,
} from "@workspace/tools/lib/font-inspector-core"
import { detectRendered, parseStack } from "@workspace/tools/lib/font-detect-dom"
import { usePageBridge } from "@workspace/tools/lib/page-bridge"
import { useCopy } from "@workspace/tools/lib/use-copy"
import type { TFontScan } from "@workspace/tools/types/page-bridge"
import type { TToolProps } from "@workspace/tools/types/tool"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/accordion"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/collapsible"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Progress } from "@workspace/ui/components/progress"
import { Spinner } from "@workspace/ui/components/spinner"
import {
  Check,
  ChevronDown,
  Copy,
  FileType,
  MousePointer2,
  RefreshCw,
  Type,
} from "lucide-react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"

const KIND_LABEL = {
  web: "Web font",
  system: "System font",
  generic: "Generic fallback",
} as const

const quote = (f: string) => (/\s/.test(f) ? `"${f}"` : f)

/** True when a family is installed locally, so the sample really shows it. */
const canShow = (() => {
  const cache = new Map<string, boolean>()
  return (family: string) => {
    const hit = cache.get(family)
    if (hit !== undefined) return hit
    let ok = false
    try {
      const ctx = document.createElement("canvas").getContext("2d")
      if (ctx) {
        const text = "mwilIWM0123 abcdefg"
        const width = (stack: string) => {
          ctx.font = `32px ${stack}`
          return ctx.measureText(text).width
        }
        ok =
          width(`${quote(family)}, monospace`) !== width("monospace") ||
          width(`${quote(family)}, serif`) !== width("serif")
      }
    } catch {
      ok = false
    }
    cache.set(family, ok)
    return ok
  }
})()

type Tip = {
  x: number
  y: number
  rendered: string
  kind: string
  size: string
  lineHeight: string
  weight: string
  style: string
  stack: string[]
}

/** One expandable family: the face on the trigger, its details below. */
const FamilyCard = ({
  g,
  share,
  onHover,
}: {
  g: FontGroup
  share: number
  onHover: (family: string | null) => void
}) => {
  const main = g.weights[0]?.weight ?? "400"
  const italic = g.styles.includes("italic")
  return (
    <AccordionItem
      value={g.family}
      className="overflow-hidden rounded-lg border bg-card"
    >
      <AccordionTrigger
        title={`See ${g.family} details`}
        className="gap-3 rounded-none border-0 px-3 py-2.5 hover:no-underline"
        onMouseEnter={() => onHover(g.family)}
        onMouseLeave={() => onHover(null)}
      >
        <span className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <span className="min-w-0 space-y-1">
            <span
              className="block truncate text-lg leading-tight"
              style={{
                fontFamily: `${quote(g.family)}, sans-serif`,
                fontWeight: Number(main) || 400,
                fontStyle: italic ? "italic" : "normal",
              }}
            >
              {g.family}
            </span>
            <span className="block text-xs text-muted-foreground">
              {KIND_LABEL[g.kind]}
              {g.weights.length > 1 ? ` · ${g.weights.length} weights` : ""}
            </span>
          </span>
          <span className="ml-auto shrink-0 text-xs text-muted-foreground tabular-nums">
            {share}%
          </span>
        </span>
      </AccordionTrigger>
      <AccordionContent className="space-y-4 px-3 pb-3">
        <FamilyDetails g={g} share={share} />
      </AccordionContent>
    </AccordionItem>
  )
}

/** What a family is made of: sample, share, metrics, files, CSS. */
const FamilyDetails = ({
  g,
  share,
}: {
  g: FontGroup
  share: number
}) => {
  const { copied, copy } = useCopy()
  const css = groupToCss(g)
  const main = g.weights[0]?.weight ?? "400"
  const italic = g.styles.includes("italic")
  const shown = canShow(g.family)
  return (
    <div className="space-y-4">
      <p
        className="rounded-xl border bg-background p-3 text-2xl leading-tight break-words"
        style={{
          fontFamily: `${quote(g.family)}, sans-serif`,
          fontWeight: Number(main) || 400,
          fontStyle: italic ? "italic" : "normal",
        }}
      >
        {g.sample || "The quick brown fox jumps over the lazy dog"}
      </p>
      {!shown && (
        <p className="-mt-2 text-xs text-muted-foreground">
          Shown in a default font. {g.family} is not installed here, and page
          fonts are not loaded.
        </p>
      )}

      <div className="flex items-center gap-3">
        <Progress
          value={share}
          aria-label={`${share}% of text`}
          className="h-1.5 flex-1"
        />
        <span className="w-24 text-right text-xs text-muted-foreground tabular-nums">
          {share}% of text
        </span>
      </div>

      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-1">
          <span className="w-14 text-xs text-muted-foreground">Weights</span>
          {g.weights.map((w) => (
            <Badge key={w.weight} variant="secondary">
              {w.weight}
              {WEIGHT_NAMES[w.weight] ? ` ${WEIGHT_NAMES[w.weight]}` : ""}
            </Badge>
          ))}
          {italic && <Badge variant="secondary">Italic</Badge>}
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <span className="w-14 text-xs text-muted-foreground">Sizes</span>
          {g.sizes.map((s) => (
            <Badge key={s.px} variant="outline" className="font-mono">
              {s.px}px
            </Badge>
          ))}
        </div>
        {g.lineHeights.length > 0 && (
          <div className="flex flex-wrap items-center gap-1">
            <span className="w-14 text-xs text-muted-foreground">Leading</span>
            {g.lineHeights.slice(0, 6).map((l) => (
              <Badge key={l} variant="outline" className="font-mono">
                {l}
              </Badge>
            ))}
          </div>
        )}
        {g.files.length > 0 && (
          <div className="flex flex-wrap items-center gap-1">
            <span className="w-14 text-xs text-muted-foreground">Files</span>
            {g.files.map((f) => (
              <Badge
                key={f.url}
                variant="outline"
                className="max-w-full gap-1 font-mono"
                title={f.url}
              >
                <FileType className="size-3 shrink-0" />
                <span className="truncate">{fileName(f.url)}</span>
              </Badge>
            ))}
          </div>
        )}
      </div>

      {/* CSS is here when needed, not in the way by default. */}
      <Collapsible>
        <CollapsibleTrigger className="group flex w-full items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium hover:bg-accent">
          <ChevronDown className="size-4 transition-transform group-data-[state=open]:rotate-180" />
          CSS for this font
          {copied === css && (
            <span className="ml-auto inline-flex items-center gap-1 text-xs font-normal text-success">
              <Check className="size-3" />
              Copied
            </span>
          )}
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="mt-1.5 flex items-center gap-2 rounded-md border bg-background px-3 py-2">
            <code className="min-w-0 flex-1 font-mono text-xs break-all text-muted-foreground">
              {css}
            </code>
            <Button size="sm" variant="outline" onClick={() => copy(css)}>
              {copied === css ? <Check /> : <Copy />}
              {copied === css ? "Copied" : "Copy"}
            </Button>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  )
}

const Tooltip = ({ tip }: { tip: Tip }) => {
  const kind =
    tip.kind === "web"
      ? "Web font"
      : tip.kind === "system"
        ? "Installed font"
        : "Generic fallback"
  const maxW = 288
  const maxH = 96
  const left = tip.x + 16 + maxW > window.innerWidth ? tip.x - maxW - 16 : tip.x + 16
  const top = tip.y + 16 + maxH > window.innerHeight ? tip.y - maxH - 16 : tip.y + 16
  return (
    <div
      role="status"
      className="pointer-events-none fixed max-w-72 rounded-md bg-foreground px-3 py-2 text-xs text-background shadow-lg"
      style={{ left: Math.max(4, left), top: Math.max(4, top) }}
    >
      <div className="text-sm font-semibold">{tip.rendered}</div>
      <div className="opacity-75">
        {kind} · {tip.size} / {tip.lineHeight} · weight {tip.weight}
        {tip.style !== "normal" ? ` ${tip.style}` : ""}
      </div>
      <div className="truncate font-mono opacity-75">
        {tip.stack.slice(0, 3).join(", ")}
      </div>
    </div>
  )
}

export const FontInspector = ({
  mode = "popup",
  initialInspect = false,
}: TToolProps & { initialInspect?: boolean }) => {
  const bridge = usePageBridge()
  const [scan, setScan] = useState<TFontScan | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [openFamily, setOpenFamily] = useState<string | null>(null)
  const [inspecting, setInspecting] = useState(initialInspect)
  const [tip, setTip] = useState<Tip | null>(null)
  const inFlight = useRef<Promise<void> | null>(null)
  const [box, setBox] = useState<{
    x: number
    y: number
    w: number
    h: number
  } | null>(null)

  const load = useCallback(async () => {
    if (!bridge) return
    // StrictMode runs effects twice; two concurrent scans would race on the
    // page-side handoff variable, so a second call joins the first.
    if (inFlight.current) return inFlight.current
    const run = (async () => {
      setLoading(true)
      setError(null)
      try {
        let result = await bridge.scanFonts()
        // A page that is still painting can come back empty on the very first
        // read; give it one quick second chance before concluding "no fonts".
        if (!result || analyzeFonts(result).groups.length === 0) {
          await new Promise((resolve) => setTimeout(resolve, 500))
          result = await bridge.scanFonts()
        }
        setScan(result)
      } catch (e) {
        setScan(null)
        setError(e instanceof Error ? e.message : "Could not read the page.")
      } finally {
        setLoading(false)
      }
    })()
    inFlight.current = run
    try {
      await run
    } finally {
      inFlight.current = null
    }
  }, [bridge])

  // The list is the point of this tool: analyze right away, on every surface.
  useEffect(() => {
    void load()
  }, [load])

  // Leaving the tool (or closing its window) must not leave the page outlined.
  useEffect(() => {
    const clear = () => void bridge?.highlightFont?.(null)
    window.addEventListener("pagehide", clear)
    return () => {
      window.removeEventListener("pagehide", clear)
      clear()
    }
  }, [bridge])

  const report = useMemo(() => (scan ? analyzeFonts(scan) : null), [scan])

  // In the page window: hovering outlines the element and says what it is set
  // in; clicking selects that family in the list. The window itself is
  // skipped, so its controls keep working while inspecting.
  useEffect(() => {
    if (mode !== "page" || !inspecting) return
    const overOwnWindow = (el: Element | null) =>
      !!(el as HTMLElement | null)?.hasAttribute?.("data-latebro-panel")

    const read = (e: MouseEvent) => {
      const el = document.elementFromPoint(e.clientX, e.clientY)
      if (!el || overOwnWindow(el)) {
        setTip(null)
        setBox(null)
        return null
      }
      const cs = getComputedStyle(el)
      const stack = parseStack(cs.fontFamily)
      const r = detectRendered(stack)
      const rect = el.getBoundingClientRect()
      setTip({
        x: e.clientX,
        y: e.clientY,
        rendered: r.rendered,
        kind: r.kind,
        size: cs.fontSize,
        lineHeight: cs.lineHeight,
        weight: cs.fontWeight,
        style: cs.fontStyle,
        stack,
      })
      setBox({ x: rect.x, y: rect.y, w: rect.width, h: rect.height })
      return r.rendered
    }
    const onMove = (e: MouseEvent) => {
      read(e)
    }
    const onClick = (e: MouseEvent) => {
      const rendered = read(e)
      if (!rendered) return
      e.preventDefault()
      e.stopPropagation()
      const g = report?.groups.find(
        (x) => x.family.toLowerCase() === rendered.toLowerCase()
      )
      if (g) setOpenFamily(g.family)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInspecting(false)
    }
    window.addEventListener("mousemove", onMove, true)
    window.addEventListener("click", onClick, true)
    window.addEventListener("keydown", onKey, true)
    return () => {
      window.removeEventListener("mousemove", onMove, true)
      window.removeEventListener("click", onClick, true)
      window.removeEventListener("keydown", onKey, true)
      setTip(null)
      setBox(null)
    }
  }, [mode, inspecting, report])

  if (!bridge) {
    return (
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Type />
          </EmptyMedia>
          <EmptyTitle>Needs the Latebro extension</EmptyTitle>
          <EmptyDescription>
            The font inspector reads the fonts used on the page you are viewing.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  const launchPanel = async () => {
    setError(null)
    try {
      // Straight into inspecting: the window opens with hover mode active.
      await bridge.startFontPanel({ inspect: true })
      // The window lives in the page; the popup has served its purpose.
      if (mode === "popup") window.close()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not open the window.")
    }
  }

  const shareOf = (g: FontGroup) =>
    Math.max(
      1,
      Math.round((g.chars / Math.max(report?.totalChars ?? 1, 1)) * 100)
    )
  const web = report?.groups.filter((g) => g.kind === "web").length ?? 0

  return (
    <div className="flex min-h-full flex-col">
      <div className="flex-1 space-y-4">
        <div className="flex items-center gap-2">
          <p className="min-w-0 flex-1 text-sm text-muted-foreground">
            {loading && !report ? (
              "Reading the page…"
            ) : report ? (
              <>
                <span className="font-medium text-foreground">
                  {report.groups.length}{" "}
                  {report.groups.length === 1 ? "family" : "families"}
                </span>
                , {web} from the web. Most used first.
              </>
            ) : (
              ""
            )}
          </p>
          <Button
            size="icon"
            variant="ghost"
            className="size-8 shrink-0"
            onClick={() => void load()}
            disabled={loading}
            aria-label="Scan the page again"
          >
            {loading ? <Spinner /> : <RefreshCw />}
          </Button>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        {loading && !report ? (
          <div className="flex min-h-48 items-center justify-center">
            <Spinner className="size-6 text-muted-foreground" />
          </div>
        ) : report && report.groups.length === 0 ? (
          <Empty className="border border-dashed">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Type />
              </EmptyMedia>
              <EmptyTitle>No visible text found</EmptyTitle>
              <EmptyDescription>
                Open a page with text on it, then scan again.
              </EmptyDescription>
            </EmptyHeader>
            <Button size="sm" variant="outline" onClick={() => void load()}>
              Analyze again
            </Button>
          </Empty>
        ) : report ? (
          <>
            <Accordion
              type="single"
              collapsible
              value={openFamily ?? ""}
              onValueChange={(v) => setOpenFamily(v || null)}
            >
              {report.groups.map((g) => (
                <FamilyCard
                  key={g.family}
                  g={g}
                  share={shareOf(g)}
                  onHover={(family) => void bridge.highlightFont?.(family)}
                />
              ))}
            </Accordion>
            <p className="text-xs text-muted-foreground">
              Click a family to unfold its details. Hover one to outline where
              the page uses it.
            </p>

            {(report.providers.length > 0 ||
              report.unmatchedFiles.length > 0) && (
              <section className="space-y-2 rounded-xl border border-dashed p-3">
                <h3 className="text-xs font-semibold text-muted-foreground">
                  Where fonts come from
                </h3>
                {report.providers.map((p) => (
                  <div
                    key={p.href}
                    className="flex flex-wrap items-center gap-1.5 text-xs"
                  >
                    <Badge variant="secondary">{p.name}</Badge>
                    {googleFamilies(p.href).map((f) => (
                      <Badge key={f} variant="outline">
                        {f}
                      </Badge>
                    ))}
                  </div>
                ))}
                {report.unmatchedFiles.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {report.unmatchedFiles.map((f) => (
                      <Badge
                        key={f.url}
                        variant="outline"
                        className="max-w-full gap-1 font-mono"
                        title={f.url}
                      >
                        <FileType className="size-3 shrink-0" />
                        <span className="truncate">{fileName(f.url)}</span>
                      </Badge>
                    ))}
                  </div>
                )}
              </section>
            )}
            <p className="text-xs text-muted-foreground">
              The rendered font is an estimate: each family in the CSS stack is
              checked against what the browser actually renders.
            </p>
          </>
        ) : null}
      </div>

      {/* Fixed footer: the inspect action is always reachable. */}
      <footer className="sticky bottom-0 -mx-4 -mb-4 mt-4 border-t bg-card px-4 py-3">
        {mode === "popup" ? (
          <Button className="h-10 w-full" onClick={() => void launchPanel()}>
            <MousePointer2 className="size-4" />
            Inspect on the page
          </Button>
        ) : (
          <Button
            className="h-10 w-full"
            variant={inspecting ? "default" : "outline"}
            onClick={() => setInspecting((v) => !v)}
          >
            <MousePointer2 className="size-4" />
            {inspecting ? "Stop inspecting" : "Inspect elements"}
          </Button>
        )}
      </footer>

      {box && (
        <div
          aria-hidden
          className="pointer-events-none fixed z-10 rounded-sm border-2 border-primary bg-primary/15"
          style={{
            left: box.x,
            top: box.y,
            width: box.w,
            height: box.h,
          }}
        />
      )}
      {tip && <Tooltip tip={tip} />}
    </div>
  )
}
