import { FontInspector } from "@workspace/tools/tools/font-inspector"
import type { TFontScan, TFontUse } from "@workspace/tools/types/page-bridge"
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

// Sample data. The sample article only uses fonts that ship with the
// operating system, so what the popup reports is what the page draws.
const SERIF = ["Georgia", "Times New Roman", "serif"]
const SANS = ["Helvetica Neue", "Helvetica", "Arial", "sans-serif"]
const MONO = ["Menlo", "Consolas", "monospace"]

const fontUse = (
  stack: string[],
  size: number,
  weight: string,
  lineHeight: string,
  chars: number,
  sample: string,
  style = "normal"
): TFontUse => ({
  stack,
  rendered: stack[0]!,
  kind: "system",
  size,
  weight,
  style,
  lineHeight,
  letterSpacing: "normal",
  chars,
  sample,
})

const SCAN: TFontScan = {
  url: "https://coastline.example/essays/last-lighthouse-keeper",
  uses: [
    fontUse(SERIF, 48, "700", "52px", 27, "The Last Lighthouse Keeper"),
    fontUse(
      SERIF,
      20,
      "400",
      "32px",
      1420,
      "For thirty-one years Maren climbed the same ninety-two steps each dusk."
    ),
    fontUse(
      SERIF,
      24,
      "400",
      "32px",
      96,
      "The sea keeps better records than we do.",
      "italic"
    ),
    fontUse(SANS, 12, "600", "16px", 64, "THE COASTLINE REVIEW"),
    fontUse(SANS, 12, "400", "16px", 190, "Photograph: the lamp room, 1962"),
    fontUse(
      SANS,
      20,
      "400",
      "28px",
      120,
      "A quiet coast loses its last beacon."
    ),
    fontUse(
      MONO,
      14,
      "400",
      "20px",
      150,
      "14 Oct  lamp lit 18:42  wind NNE 22kn"
    ),
  ],
  faces: [],
  files: [],
  providers: [],
}

const css = (stack: string[]) =>
  `font-family: ${stack.map((f) => (/\s/.test(f) ? `"${f}"` : f)).join(", ")};`

const SPECS = {
  masthead: { stack: SANS, size: 12, weight: "600", lh: "16px" },
  title: { stack: SERIF, size: 48, weight: "700", lh: "52px" },
  dek: { stack: SANS, size: 20, weight: "400", lh: "28px" },
  body: { stack: SERIF, size: 20, weight: "400", lh: "32px" },
  quote: { stack: SERIF, size: 24, weight: "400", lh: "32px" },
  log: { stack: MONO, size: 14, weight: "400", lh: "20px" },
  caption: { stack: SANS, size: 12, weight: "400", lh: "16px" },
}
type SpecKey = keyof typeof SPECS

const style = (k: SpecKey) => ({
  fontFamily: SPECS[k].stack
    .map((f) => (/\s/.test(f) ? `'${f}'` : f))
    .join(", "),
  fontSize: SPECS[k].size,
  fontWeight: Number(SPECS[k].weight),
  lineHeight: SPECS[k].lh,
})

export function FontInspectorLanding() {
  useKeepWindowOpen()
  const [inspecting, setInspecting] = useState(false)
  // Resting state outlines the most used family, so the link between the
  // popup and the page shows before anyone touches it.
  const [focus, setFocus] = useState<string | null>("Georgia")
  const [tag, setTag] = useState<{
    x: number
    y: number
    w: number
    key: SpecKey
  } | null>(null)
  const [copied, setCopied] = useState(false)

  const bridge = useMemo(
    () =>
      createMockBridge(
        { tabId: 1, url: SCAN.url, title: "The Last Lighthouse Keeper" },
        {
          scanFonts: async () => SCAN,
          startFontPanel: async () => setInspecting(true),
          // Hovering a family in the real tool outlines the sample text here,
          // exactly what the extension does on a real page.
          highlightFont: async (family) => setFocus(family),
        }
      ),
    []
  )

  useEffect(() => {
    if (!inspecting) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setInspecting(false)
        setTag(null)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [inspecting])

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!inspecting) return
    const el = (e.target as Element).closest("[data-spec]")
    const r = e.currentTarget.getBoundingClientRect()
    setCopied(false)
    setTag(
      el
        ? {
            x: e.clientX - r.left,
            y: e.clientY - r.top,
            w: r.width,
            key: el.getAttribute("data-spec") as SpecKey,
          }
        : null
    )
  }

  const onClick = () => {
    if (!inspecting || !tag) return
    void navigator.clipboard
      ?.writeText(css(SPECS[tag.key].stack))
      .catch(() => {})
    setCopied(true)
  }

  // Outlines the text on the page that a popup card is about.
  const hl = (key: SpecKey) =>
    cn(
      "-mx-2 rounded-md px-2 py-1 outline-2 outline-transparent transition-[outline-color]",
      focus === SPECS[key].stack[0] && "outline-primary",
      inspecting && "hover:outline-primary"
    )
  const sp = (key: SpecKey) => ({ "data-spec": key, style: style(key) })

  const sizes = [...new Set(SCAN.uses.map((u) => u.size))].sort((x, y) => x - y)
  const weights = [...new Set(SCAN.uses.map((u) => u.weight))].sort()
  const weightName: Record<string, string> = {
    "400": "Regular",
    "600": "SemiBold",
    "700": "Bold",
  }

  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start">
          <div className="min-w-0">
            <Headline
              title="See which fonts a page really uses."
              lead="Every family with its weights, sizes and line heights, and the font files behind it. Or hover any text and click to copy its CSS."
              titleClassName="sm:text-6xl"
            />
            <InstallActions toolKey="font-inspector" className="mt-6" />

            <div
              onPointerMove={onMove}
              onPointerLeave={() => setTag(null)}
              onClick={onClick}
              className={cn(
                FRAME,
                "relative mt-12 p-6 sm:p-8",
                inspecting && "cursor-crosshair"
              )}
            >
              <p
                {...sp("masthead")}
                className={cn("inline-block uppercase", hl("masthead"))}
              >
                The Coastline Review
              </p>
              <h3 {...sp("title")} className={cn("mt-4", hl("title"))}>
                The Last Lighthouse Keeper
              </h3>
              <p
                {...sp("dek")}
                className={cn("mt-2 text-muted-foreground", hl("dek"))}
              >
                A quiet coast loses its last beacon.
              </p>
              <div {...sp("body")} className={cn("mt-6 space-y-4", hl("body"))}>
                <p>
                  For thirty-one years Maren climbed the same ninety-two steps
                  each dusk and wiped the salt from the lens.
                </p>
                <p>When the light was automated, she kept the habit.</p>
              </div>
              <blockquote
                {...sp("quote")}
                className={cn("my-6 italic", hl("quote"))}
              >
                The sea keeps better records than we do.
              </blockquote>
              <pre
                {...sp("log")}
                className={cn(
                  "rounded-md border bg-muted px-3 py-2 whitespace-pre-wrap",
                  hl("log")
                )}
              >
                {"14 Oct  lamp lit 18:42  wind NNE 22kn"}
              </pre>
              <p
                {...sp("caption")}
                className={cn("mt-4 text-muted-foreground", hl("caption"))}
              >
                Photograph: the lamp room, 1962
              </p>

              {inspecting && (
                <p className="pointer-events-none absolute bottom-4 left-4 flex items-center gap-2 rounded-md bg-foreground px-3 py-1 text-xs text-background">
                  Click to copy CSS. <Kbd>Esc</Kbd> stops.
                </p>
              )}
              {inspecting && tag && (
                <div
                  className="pointer-events-none absolute z-10 rounded-md border bg-popover px-2 py-1 text-xs text-popover-foreground shadow-sm"
                  style={{
                    left: Math.min(tag.x + 12, tag.w - 150),
                    top: tag.y + 16,
                  }}
                >
                  <p className="font-semibold">{SPECS[tag.key].stack[0]}</p>
                  <p className="font-mono text-muted-foreground">
                    {copied
                      ? "CSS copied"
                      : `${SPECS[tag.key].size}px \u00b7 ${SPECS[tag.key].weight}`}
                  </p>
                </div>
              )}
            </div>
            <p className="mt-3 text-sm text-muted-foreground">{SAMPLE_NOTE}</p>
          </div>

          <div
            className="min-w-0 lg:sticky lg:top-6"
            onPointerOver={(e) =>
              setFocus(
                (e.target as Element).closest("section")?.querySelector("h3")
                  ?.textContent ?? null
              )
            }
            onPointerLeave={(e) => {
              // Touch fires leave right after a tap; keep what was tapped.
              if (e.pointerType === "mouse") setFocus("Georgia")
            }}
          >
            <PopupFrame toolKey="font-inspector" bridge={bridge} fade>
              <FontInspector />
            </PopupFrame>
            <p className="mt-3 text-xs text-muted-foreground lg:hidden">
              On a touch screen, tap a family card to outline its text. Hovering
              the page needs a mouse.
            </p>
          </div>
        </div>

        <section className="mt-16" aria-labelledby="fi-scale">
          <h2 id="fi-scale" className="text-lg font-semibold tracking-tight">
            The scale this page sets
          </h2>
          <p className="mt-1 max-w-prose text-sm text-muted-foreground">
            Every size and weight in the sample, as the inspector lists them.
          </p>
          <div className="mt-6 flex flex-wrap items-end gap-x-16 gap-y-8">
            <div className="flex flex-wrap items-end gap-x-8 gap-y-6">
              {sizes.map((n) => (
                <div key={n}>
                  <p
                    className="leading-none"
                    style={{ fontFamily: "Georgia, serif", fontSize: n }}
                    aria-hidden
                  >
                    Aa
                  </p>
                  <p className="mt-2 font-mono text-xs text-muted-foreground">
                    {n}px
                  </p>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-end gap-x-8 gap-y-6">
              {weights.map((w) => (
                <div key={w}>
                  <p
                    className="text-3xl leading-none"
                    style={{
                      fontFamily: "Georgia, serif",
                      fontWeight: Number(w),
                    }}
                    aria-hidden
                  >
                    Aa
                  </p>
                  <p className="mt-2 font-mono text-xs text-muted-foreground">
                    {w} {weightName[w] ?? ""}
                  </p>
                </div>
              ))}
            </div>
          </div>
          <p className="mt-8 max-w-prose text-sm leading-relaxed text-muted-foreground">
            The rendered font is found by checking each family in the CSS stack,
            so it is an estimate. Inspect by hovering: point at text on the
            page, click to copy its CSS, Esc to stop.
          </p>
        </section>

        <PrivacyNote className="mt-16" />
        <div className="mt-16">
          <RelatedTools
            keys={["color-picker", "page-screenshot", "seo-meta-checker"]}
          />
        </div>
      </div>
    </div>
  )
}
