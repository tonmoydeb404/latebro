import {
  COLOR_FORMATS,
  PageColor,
  colorName,
  colorRamp,
  contrastWith,
  formatColor,
  mergePageColors,
  textOn,
} from "@workspace/tools/lib/color-picker-core"
import { usePageBridge } from "@workspace/tools/lib/page-bridge"
import { shortcutHint } from "@workspace/tools/lib/shortcut"
import { useCopy } from "@workspace/tools/lib/use-copy"
import type { TPickedColor } from "@workspace/tools/types/page-bridge"
import type { TToolProps } from "@workspace/tools/types/tool"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from "@workspace/ui/components/input-group"
import { Kbd } from "@workspace/ui/components/kbd"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { cn } from "@workspace/ui/lib/utils"
import { Check, Copy, Pipette, Trash2, X } from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"

type Swatch = { hex: string; hint: string }

const SwatchGrid = ({
  colors,
  selected,
  onSelect,
  label,
}: {
  colors: Swatch[]
  selected: string | null
  onSelect: (hex: string) => void
  label: string
}) => (
  <div className="grid grid-cols-8 gap-1.5" role="group" aria-label={label}>
    {colors.map((c, i) => (
      <Button
        key={`${c.hex}-${i}`}
        type="button"
        variant="outline"
        title={`${c.hex} · ${c.hint}`}
        aria-label={`${c.hex}, ${c.hint}`}
        aria-pressed={selected === c.hex}
        onClick={() => onSelect(c.hex)}
        className={cn(
          "h-9 w-full rounded-md p-0",
          selected === c.hex &&
            "ring-2 ring-ring ring-offset-2 ring-offset-background"
        )}
        style={{ background: c.hex }}
      >
        {selected === c.hex && (
          <Check className="size-4" style={{ color: textOn(c.hex) }} />
        )}
      </Button>
    ))}
  </div>
)

const ContrastChip = ({
  on,
  hex,
  bg,
}: {
  on: "white" | "black"
  hex: string
  bg: string
}) => {
  const c = contrastWith(hex, bg)
  const Icon = c.aa ? Check : X
  return (
    <Badge
      variant="outline"
      className="h-7 flex-1 justify-between gap-2 rounded-md px-2 font-normal"
    >
      <span
        className="rounded-sm px-1.5 text-sm font-semibold"
        style={{ background: bg, color: hex }}
      >
        Aa
      </span>
      <span className="text-muted-foreground">on {on}</span>
      <span className="font-mono tabular-nums">{c.ratio}:1</span>
      <span
        className={cn(
          "inline-flex items-center gap-0.5 font-medium",
          c.aa ? "text-foreground" : "text-destructive"
        )}
      >
        <Icon className="size-3" />
        {c.aa ? "AA" : "Fails AA"}
      </span>
    </Badge>
  )
}

/**
 * The selected color on the card surface, with a clickable tint→shade ramp.
 * The swatch keeps a token border so near-white picks stay visible, and the
 * empty state mirrors the filled one so the card never resizes.
 */
const ColorPreview = ({
  selected,
  onSelect,
}: {
  selected: string | null
  onSelect: (hex: string) => void
}) => {
  const ramp = selected ? colorRamp(selected) : null
  return (
    <div className="rounded-xl border bg-card p-3">
      <div className="flex items-center gap-3">
        {selected ? (
          <>
            <div
              className="size-14 shrink-0 rounded-lg border"
              style={{ background: selected }}
              aria-hidden
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight">
                {colorName(selected) ?? "Custom color"}
              </p>
              <p className="font-mono text-xs text-muted-foreground">
                {selected.toUpperCase()}
              </p>
            </div>
          </>
        ) : (
          <>
            <div className="grid size-14 shrink-0 place-items-center rounded-lg border border-dashed bg-muted">
              <Pipette className="size-5 text-muted-foreground" aria-hidden />
            </div>
            <p className="text-sm text-muted-foreground">
              Pick a color from the page, or choose one below.
            </p>
          </>
        )}
      </div>

      <div
        className="mt-3 grid grid-cols-7 gap-1"
        role="group"
        aria-label="Tints and shades"
      >
        {Array.from({ length: 7 }, (_, i) => ramp?.[i]).map((step, i) =>
          step ? (
            <Button
              key={step.hex}
              type="button"
              variant="outline"
              title={`${step.hex.toUpperCase()} · ${step.label}`}
              aria-label={`${step.hex}, ${step.label}`}
              aria-pressed={selected === step.hex}
              onClick={() => onSelect(step.hex)}
              className={cn(
                "h-7 w-full rounded-md p-0",
                selected === step.hex &&
                  "ring-2 ring-ring ring-offset-2 ring-offset-card"
              )}
              style={{ background: step.hex }}
            >
              {selected === step.hex && (
                <Check
                  className="size-3.5"
                  style={{ color: textOn(step.hex) }}
                />
              )}
            </Button>
          ) : (
            <div
              key={i}
              className="h-7 rounded-md border bg-muted"
              aria-hidden
            />
          )
        )}
      </div>
    </div>
  )
}

export const ColorPicker = ({ mode = "popup" }: TToolProps) => {
  const bridge = usePageBridge()
  const { copied, copy } = useCopy()
  const [history, setHistory] = useState<TPickedColor[] | null>(null)
  const [palette, setPalette] = useState<PageColor[] | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const scanInFlight = useRef<Promise<void> | null>(null)

  const loadHistory = useCallback(async () => {
    if (!bridge) return
    const h = await bridge.getColorHistory()
    setHistory(h)
    setSelected((s) => s ?? h[0]?.hex ?? null)
  }, [bridge])

  const scan = useCallback(async () => {
    if (!bridge) return
    // StrictMode runs effects twice; two concurrent scans would race on the
    // page-side handoff variable, so a second call joins the first.
    if (scanInFlight.current) return scanInFlight.current
    const run = (async () => {
      try {
        setPalette(mergePageColors(await bridge.getPageColors()).slice(0, 48))
      } catch (e) {
        setPalette([])
        setError(
          (prev) =>
            prev ??
            (e instanceof Error ? e.message : "Could not read the page.")
        )
      }
    })()
    scanInFlight.current = run
    try {
      await run
    } finally {
      scanInFlight.current = null
    }
  }, [bridge])

  useEffect(() => {
    if (!bridge) return
    void loadHistory()
    void scan()
  }, [bridge, loadHistory, scan])

  const pick = async () => {
    if (!bridge) return
    setError(null)
    try {
      await bridge.startColorPicker()
      // Popup: close so the eyedropper sees the page, and the in-page window
      // takes over after the pick. In the page the launch already stopped the
      // window (and the picker reopens it with the picked color).
      if (mode === "popup") window.close()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start the picker.")
    }
  }

  if (!bridge) {
    return (
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Pipette />
          </EmptyMedia>
          <EmptyTitle>Needs the Latebro extension</EmptyTitle>
          <EmptyDescription>
            The color picker samples pixels from the page you are viewing.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  // Colors picked in this session, so "Clear" only forgets the selection when
  // it was one of them.
  const pickedSet = new Set((history ?? []).map((h) => h.hex))

  return (
    <div className="flex min-h-full flex-col">
      <div className="flex-1 space-y-4">
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        {/* Hero: the selected color, with its tints and shades */}
        <section aria-label="Selected color" className="space-y-3">
          <ColorPreview selected={selected} onSelect={setSelected} />

          <div className="space-y-1.5">
            {COLOR_FORMATS.map((f) => {
              const v = selected ? formatColor(selected, f) : ""
              return (
                <InputGroup key={f}>
                  <InputGroupAddon>
                    <InputGroupText className="w-8 font-mono text-xs uppercase">
                      {f}
                    </InputGroupText>
                  </InputGroupAddon>
                  <InputGroupInput
                    readOnly
                    value={v}
                    placeholder="-"
                    aria-label={`${f.toUpperCase()} value`}
                    className="font-mono text-sm"
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupButton
                      size="xs"
                      disabled={!selected}
                      onClick={() => copy(v)}
                      aria-label={`Copy ${f.toUpperCase()}`}
                    >
                      {copied === v ? <Check /> : <Copy />}
                      {copied === v ? "Copied" : "Copy"}
                    </InputGroupButton>
                  </InputGroupAddon>
                </InputGroup>
              )
            })}
          </div>

          <div className="flex gap-1.5">
            {selected ? (
              <>
                <ContrastChip on="white" hex={selected} bg="#ffffff" />
                <ContrastChip on="black" hex={selected} bg="#000000" />
              </>
            ) : (
              <>
                <Skeleton className="h-7 flex-1" />
                <Skeleton className="h-7 flex-1" />
              </>
            )}
          </div>
        </section>

        {/* Recently picked, kept separate from what the page itself uses */}
        <section aria-label="Recently picked" className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">Recently picked</h2>
            {history && history.length > 0 && (
              <Button
                size="sm"
                variant="ghost"
                onClick={async () => {
                  await bridge.clearColorHistory()
                  setHistory([])
                  setSelected((s) => (s && pickedSet.has(s) ? null : s))
                }}
              >
                <Trash2 />
                Clear
              </Button>
            )}
          </div>
          {history === null ? (
            <Skeleton className="h-9 w-full" />
          ) : history.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Colors you pick are saved here, newest first.
            </p>
          ) : (
            <SwatchGrid
              label="Recently picked colors"
              selected={selected}
              onSelect={setSelected}
              colors={history.map((h) => ({
                hex: h.hex,
                hint: new Date(h.at).toLocaleDateString(),
              }))}
            />
          )}
        </section>

        {/* The colors the page itself paints with */}
        <section aria-label="Site colors" className="space-y-2">
          <h2 className="text-sm font-semibold">Site colors</h2>
          {palette === null ? (
            <Skeleton className="h-9 w-full" />
          ) : palette.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No colors found on this page.
            </p>
          ) : (
            <SwatchGrid
              label="Colors on this page"
              selected={selected}
              onSelect={setSelected}
              colors={palette.map((c) => ({
                hex: c.hex,
                hint: `${c.count}× ${Object.keys(c.uses).join(", ")}`,
              }))}
            />
          )}
          {(palette?.length ?? 0) > 0 && (
            <p className="truncate text-xs text-muted-foreground">
              {palette!.length} colors, most used first
            </p>
          )}
        </section>
      </div>

      {/* Fixed footer: picking is always one click away. */}
      <footer className="sticky bottom-0 -mx-4 mt-4 -mb-4 border-t bg-card px-4 py-3">
        <Button size="lg" className="h-10 w-full" onClick={pick}>
          <Pipette className="size-4" />
          Pick from page
          <Kbd className="ml-1 bg-primary-foreground/20 text-primary-foreground">
            {shortcutHint("Alt+Shift+C")}
          </Kbd>
        </Button>
      </footer>
    </div>
  )
}
