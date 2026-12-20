import {
  contrastWith,
  formatColor,
} from "@workspace/tools/lib/color-picker-core"
import { ColorPicker } from "@workspace/tools/tools/color-picker"
import type {
  TPickedColor,
  TRawPageColor,
} from "@workspace/tools/types/page-bridge"
import { Kbd } from "@workspace/ui/components/kbd"
import { cn } from "@workspace/ui/lib/utils"
import { useEffect, useMemo, useState, type PointerEvent } from "react"

import { RelatedTools } from "~/components/related-tools"
import { createMockBridge } from "~/tools/landing/mock-bridge"
import {
  FRAME,
  Headline,
  InstallActions,
  PopupFrame,
  PrivacyNote,
  SAMPLE_NOTE,
  useKeepWindowOpen,
} from "~/tools/landing/shared"

// Sample data: the colors of the made-up shop below. They are the content.
const TEAL = "#0f4c5c"
const ORANGE = "#e36414"
const CRIMSON = "#9a031e"
const PLUM = "#5f0f40"
const AMBER = "#fb8b24"
const PAPER = "#f5f3ef"
const WHITE = "#ffffff"
const INK = "#1b2b34"

const PAGE_COLORS: TRawPageColor[] = [
  { css: WHITE, use: "text", count: 212 },
  { css: INK, use: "text", count: 180 },
  { css: TEAL, use: "background", count: 64 },
  { css: PAPER, use: "background", count: 58 },
  { css: ORANGE, use: "background", count: 31 },
  { css: WHITE, use: "background", count: 22 },
  { css: CRIMSON, use: "background", count: 18 },
  { css: PLUM, use: "background", count: 16 },
  { css: AMBER, use: "background", count: 14 },
  { css: "#d9d4cb", use: "border", count: 12 },
  { css: "#5a6a72", use: "text", count: 9 },
]

const px = (c: string) => ({ style: { background: c }, "data-color": c })

const PAIRS = [
  { name: "Headline on teal", bg: TEAL, fg: WHITE },
  { name: "Button label on orange", bg: ORANGE, fg: WHITE },
  { name: "Body text on paper", bg: PAPER, fg: INK },
]

const BAGS = [
  { name: "Harbour", c: CRIMSON },
  { name: "Ember", c: ORANGE },
  { name: "Slack tide", c: PLUM },
]

const NOW = Date.now()
const INITIAL_HISTORY: TPickedColor[] = [ORANGE, TEAL, CRIMSON, AMBER, INK].map(
  (hex, i) => ({ hex, at: NOW - i * 3_600_000 })
)

const readColor = (target: EventTarget | null) =>
  (target as Element | null)
    ?.closest?.("[data-color]")
    ?.getAttribute("data-color") ?? null

export function ColorPickerLanding() {
  useKeepWindowOpen()
  const [picking, setPicking] = useState(false)
  const [cursor, setCursor] = useState<{
    x: number
    y: number
    color: string
  } | null>(null)
  const [popupKey, setPopupKey] = useState(0)
  const [history, setHistory] = useState(INITIAL_HISTORY)

  const bridge = useMemo(
    () =>
      createMockBridge(
        {
          tabId: 1,
          url: "https://tidewater.example/",
          title: "Tidewater Roasters",
        },
        {
          getColorHistory: async () => history,
          clearColorHistory: async () => {
            setHistory([])
          },
          getPageColors: async () => PAGE_COLORS,
          startColorPicker: async () => setPicking(true),
        }
      ),
    [history]
  )

  useEffect(() => {
    if (!picking) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPicking(false)
        setCursor(null)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [picking])

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!picking) return
    const color = readColor(e.target)
    const r = e.currentTarget.getBoundingClientRect()
    setCursor(
      color ? { x: e.clientX - r.left, y: e.clientY - r.top, color } : null
    )
  }

  const onPick = () => {
    if (!picking || !cursor) return
    setHistory((h) =>
      [
        { hex: cursor.color, at: Date.now() },
        ...h.filter((x) => x.hex !== cursor.color),
      ].slice(0, 40)
    )
    setPicking(false)
    setCursor(null)
    setPopupKey((k) => k + 1)
  }

  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <header className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between md:gap-12">
          <Headline
            title="Pick any color on a page."
            lead="Click a pixel for its HEX, RGB and HSL, checked for contrast against white and black. Or list every color the page uses."
          />
          <InstallActions toolKey="color-picker" className="shrink-0" />
        </header>

        <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_500px] lg:items-start">
          <div className="min-w-0">
            <div className={FRAME}>
              <div
                onPointerMove={onMove}
                onPointerLeave={() => setCursor(null)}
                onClick={onPick}
                className={cn(
                  "relative text-sm select-none",
                  picking && "cursor-crosshair"
                )}
                {...px(PAPER)}
              >
                <div
                  className="flex items-center justify-between px-4 py-3"
                  {...px(WHITE)}
                >
                  <span
                    className="font-bold tracking-tight"
                    style={{ color: INK }}
                  >
                    Tidewater
                  </span>
                  <span className="text-xs" style={{ color: "#5a6a72" }}>
                    Coffee &middot; Visit
                  </span>
                </div>
                <div className="px-6 py-12" {...px(TEAL)}>
                  <h3 className="max-w-sm text-3xl leading-tight font-bold tracking-tight text-balance text-white">
                    Roasted on Tuesday. At your door by Friday.
                  </h3>
                  <span
                    className="mt-6 inline-block rounded-md px-4 py-2 text-sm font-semibold text-white"
                    {...px(ORANGE)}
                  >
                    Start a subscription
                  </span>
                </div>
                <div className="p-6">
                  <p className="font-bold" style={{ color: INK }}>
                    This week
                  </p>
                  <ul className="mt-3 grid grid-cols-3 gap-4">
                    {BAGS.map((b) => (
                      <li
                        key={b.name}
                        className="overflow-hidden rounded-md border"
                        style={{ background: WHITE, borderColor: "#d9d4cb" }}
                        data-color={WHITE}
                      >
                        <div className="h-24" {...px(b.c)} />
                        <p
                          className="truncate px-2 py-2 text-xs"
                          style={{ color: INK }}
                        >
                          {b.name}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>

                {picking && (
                  <p className="pointer-events-none absolute bottom-4 left-4 flex items-center gap-2 rounded-md bg-foreground px-3 py-1 text-xs text-background">
                    Click a color. <Kbd>Esc</Kbd> cancels.
                  </p>
                )}
                {picking && cursor && (
                  <div
                    className="pointer-events-none absolute"
                    style={{ left: cursor.x, top: cursor.y }}
                  >
                    <span
                      className="absolute -top-7 -left-7 grid size-14 place-items-center rounded-full border-4 border-white shadow-md ring-1 ring-black/30"
                      style={{ background: cursor.color }}
                    >
                      <span className="size-2 border border-white mix-blend-difference" />
                    </span>
                    <span className="absolute top-9 -left-7 rounded-md border bg-popover px-2 py-1 font-mono text-xs whitespace-nowrap text-popover-foreground shadow-sm">
                      {cursor.color.toUpperCase()}
                    </span>
                  </div>
                )}
              </div>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">{SAMPLE_NOTE}</p>
          </div>
          <PopupFrame toolKey="color-picker" bridge={bridge}>
            <ColorPicker key={popupKey} />
          </PopupFrame>
        </div>

        <section aria-labelledby="cp-pairs" className="mt-16">
          <h2 id="cp-pairs" className="text-lg font-semibold tracking-tight">
            Contrast, checked where it matters
          </h2>
          <p className="mt-1 max-w-prose text-sm text-muted-foreground">
            The popup checks a pick against white and black. These are the text
            and background pairs on the sample page, measured the same way.
          </p>
          <ul className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-3">
            {PAIRS.map((x) => {
              const c = contrastWith(x.bg, x.fg)
              return (
                <li
                  key={x.name}
                  className="flex items-center gap-4 rounded-lg border p-4"
                >
                  <span
                    className="grid size-16 shrink-0 place-items-center rounded-md border text-2xl font-bold"
                    style={{ background: x.bg, color: x.fg }}
                  >
                    Aa
                  </span>
                  <p className="min-w-0 text-sm">
                    <span className="block font-medium">{x.name}</span>
                    <span className="font-mono text-xs tabular-nums">
                      {c.ratio.toFixed(2)}:1
                    </span>{" "}
                    <span
                      className={
                        c.aa ? "text-muted-foreground" : "text-destructive"
                      }
                    >
                      {c.aa ? "passes AA" : "fails AA"}
                    </span>
                    <span className="mt-1 block font-mono text-xs text-muted-foreground">
                      {formatColor(x.fg, "hex")} on {formatColor(x.bg, "hex")}
                    </span>
                  </p>
                </li>
              )
            })}
          </ul>
          <p className="mt-6 max-w-prose text-sm leading-relaxed text-muted-foreground">
            <Kbd>Alt+Shift+C</Kbd> starts the picker on any page. Arrow keys
            nudge one pixel, Esc cancels. Your picks stay on your device.
          </p>
        </section>

        <PrivacyNote className="mt-16" />
        <div className="mt-16">
          <RelatedTools
            keys={["font-inspector", "page-screenshot", "seo-meta-checker"]}
          />
        </div>
      </div>
    </div>
  )
}
