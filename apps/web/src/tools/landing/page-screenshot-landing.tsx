import { screenshotFileName } from "@workspace/tools/lib/screenshot-core"
import { PageScreenshot } from "@workspace/tools/tools/page-screenshot"
import type { TCaptureResult } from "@workspace/tools/types/page-bridge"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { Menu } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"

import { RelatedTools } from "~/components/related-tools"
import { createMockBridge, wait } from "~/tools/landing/mock-bridge"
import {
  FRAME,
  Headline,
  InstallActions,
  PopupFrame,
  PrivacyNote,
  SAMPLE_NOTE,
  useKeepWindowOpen,
} from "~/tools/landing/shared"

// One "screen" of the sample page, in CSS pixels. The page is four screens
// tall, so a full-page capture takes four scroll-and-grab steps.
const H = 380
const W = 260
const SCREENS = 4

const SERVICES = [
  ["Tune-up", "$60"],
  ["Brake service", "$35"],
  ["Wheel true", "$25"],
  ["Full overhaul", "$180"],
]
const STEPS = [
  "Drop the bike off any day we are open.",
  "We call with a price before we start.",
  "Collect it, usually the next working day.",
]

/** The made-up shop page: four screens, each exactly one viewport tall. */
function SamplePage() {
  const screen = "flex flex-col justify-center overflow-hidden px-6 py-6"
  return (
    <div className="bg-background text-sm text-foreground">
      <section
        className={cn(screen, "relative border-b bg-muted/50")}
        style={{ height: H }}
      >
        <div className="absolute inset-x-6 top-6 flex items-center justify-between">
          <span className="font-semibold tracking-tight">Northfield Bikes</span>
          <Menu className="size-4 text-muted-foreground" />
        </div>
        <h3 className="text-2xl leading-tight font-bold tracking-tight text-balance">
          Spring service, booked in a minute.
        </h3>
        <p className="mt-3 text-muted-foreground">
          Drop it off Saturday. Ride it Monday.
        </p>
        <Button className="mt-6 w-fit" size="sm" tabIndex={-1}>
          Book a service
        </Button>
      </section>
      <section className={cn(screen, "border-b")} style={{ height: H }}>
        <h3 className="text-xl font-bold tracking-tight">What we fix</h3>
        <ul className="mt-4 divide-y border-y">
          {SERVICES.map(([name, price]) => (
            <li key={name} className="flex justify-between py-3">
              <span>{name}</span>
              <span className="font-medium tabular-nums">{price}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">
          Parts are extra, always quoted first.
        </p>
      </section>
      <section
        className={cn(screen, "border-b bg-muted/50")}
        style={{ height: H }}
      >
        <h3 className="text-xl font-bold tracking-tight">How it works</h3>
        <ol className="mt-3 space-y-3">
          {STEPS.map((s, i) => (
            <li key={s} className="flex gap-3">
              <span className="grid size-6 shrink-0 place-items-center rounded-full border bg-background text-xs font-semibold">
                {i + 1}
              </span>
              <span className="pt-1">{s}</span>
            </li>
          ))}
        </ol>
      </section>
      <section className={screen} style={{ height: H }}>
        <h3 className="text-xl font-bold tracking-tight">Find us</h3>
        <p className="mt-3">14 Mill Lane, Northfield</p>
        <p className="text-muted-foreground">Tuesday to Saturday, 9 to 6</p>
        <p className="mt-8 text-xs text-muted-foreground">
          Northfield Bikes. Fixing things since 1998.
        </p>
      </section>
    </div>
  )
}

export function PageScreenshotLanding() {
  useKeepWindowOpen()
  const scroller = useRef<HTMLDivElement>(null)
  const [grabbing, setGrabbing] = useState(false)
  // Which screen is being grabbed; the page scrolls to follow it.
  const [step, setStep] = useState(0)
  const [done, setDone] = useState<{
    result: TCaptureResult
    screens: number
  } | null>(null)

  useEffect(() => {
    scroller.current?.scrollTo({ top: step * H, behavior: "smooth" })
  }, [step])

  const bridge = useMemo(
    () =>
      createMockBridge(
        {
          tabId: 1,
          url: "https://northfield-bikes.example/",
          title: "Northfield Bikes",
        },
        {
          captureScreenshot: async (opts, onProgress) => {
            const total = opts.scope === "full" ? SCREENS : 1
            setDone(null)
            setGrabbing(true)
            onProgress?.(0, total)
            setStep(0)
            for (let i = 1; i <= total; i++) {
              setStep(i - 1)
              await wait(900)
              onProgress?.(i, total)
            }
            const result: TCaptureResult = {
              filename: screenshotFileName(
                "Northfield Bikes",
                opts.format === "png" ? "png" : "jpg"
              ),
              width: W * 2,
              height: total * H * 2,
              truncated: false,
              screens: total,
            }
            setGrabbing(false)
            setDone({ result, screens: total })
            setStep(0)
            return result
          },
        }
      ),
    []
  )

  const taken = (i: number) =>
    done ? i < done.screens : grabbing ? i <= step : true
  const stripW = 120
  const stripH = (H * stripW) / W

  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <header>
          <Headline
            title="Capture the whole page, not just the screen."
            lead="It scrolls the page, grabs each screen and stitches them into one PNG or JPEG. Alt+Shift+S captures the full page as PNG without opening anything."
          />
          <InstallActions toolKey="page-screenshot" className="mt-6" />
        </header>

        <ol className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[260px_500px_minmax(0,1fr)] lg:gap-12">
          <li className="min-w-0">
            <h3 className="text-sm font-medium">1. A long page</h3>
            <p className="mt-1 mb-4 text-sm text-muted-foreground">
              Four screens tall.
            </p>
            <div
              className={cn(
                FRAME,
                "max-w-[420px] transition-shadow lg:max-w-none",
                grabbing && "ring-2 ring-primary"
              )}
            >
              <div
                ref={scroller}
                className="scroll-thin overflow-y-auto"
                style={{ height: H }}
              >
                <div inert>
                  <SamplePage />
                </div>
              </div>
            </div>
          </li>
          <li className="min-w-0">
            <h3 className="text-sm font-medium">2. Press capture</h3>
            <p className="mt-1 mb-4 text-sm text-muted-foreground">
              {grabbing
                ? "Grabbing one screen at a time."
                : "It scrolls the page for you, so keep the tab in front."}
            </p>
            <PopupFrame toolKey="page-screenshot" bridge={bridge}>
              <PageScreenshot />
            </PopupFrame>
          </li>
          <li className="min-w-0">
            <h3 className="text-sm font-medium">3. One image</h3>
            <p className="mt-1 mb-4 text-sm text-muted-foreground">
              Every screen, stitched in order.
            </p>
            <div className="flex items-start gap-4 lg:block">
              <div
                aria-hidden
                className="flex flex-col overflow-hidden rounded-md border"
                style={{ width: stripW }}
              >
                {Array.from({ length: SCREENS }, (_, i) => (
                  <div
                    key={i}
                    className="relative overflow-hidden border-b border-dashed border-primary last:border-b-0"
                    style={{ height: stripH }}
                  >
                    <div
                      inert
                      className="absolute top-0 left-0 origin-top-left"
                      style={{
                        width: W,
                        transform: `translateY(${-i * H * (stripW / W)}px) scale(${stripW / W})`,
                      }}
                    >
                      <SamplePage />
                    </div>
                    {!taken(i) && (
                      <span className="absolute inset-0 bg-background/70" />
                    )}
                  </div>
                ))}
              </div>
              <dl className="space-y-3 text-sm lg:mt-4">
                <div>
                  <dt className="text-muted-foreground">Size</dt>
                  <dd className="font-mono text-xs tabular-nums">
                    {done ? done.result.width : W * 2} &times;{" "}
                    {done ? done.result.height : SCREENS * H * 2}px
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">File</dt>
                  <dd className="font-mono text-xs break-all">
                    {done ? done.result.filename : "Named after the page"}
                  </dd>
                </div>
              </dl>
            </div>
          </li>
        </ol>
        <p className="mt-6 text-sm text-muted-foreground">{SAMPLE_NOTE}</p>

        <section aria-labelledby="ps-know" className="mt-16 border-t pt-6">
          <h2 id="ps-know" className="text-lg font-semibold tracking-tight">
            Good to know
          </h2>
          <ul className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-6 text-sm leading-relaxed text-muted-foreground lg:grid-cols-[260px_500px_minmax(0,1fr)] lg:gap-12">
            <li>
              <strong className="font-medium text-foreground">
                Fixed elements
              </strong>{" "}
              appear once, at the top.
            </li>
            <li>
              <strong className="font-medium text-foreground">
                Scrolling panels
              </strong>{" "}
              inside a page only capture the visible part. Pages too tall for
              the browser to stitch are cut off at the bottom, and you are told.
            </li>
            <li>
              <strong className="font-medium text-foreground">
                Visible area
              </strong>{" "}
              captures just what is on screen. Choose PNG or JPEG.
            </li>
          </ul>
        </section>

        <PrivacyNote className="mt-16" />
        <div className="mt-16">
          <RelatedTools
            keys={["image-annotator", "color-picker", "seo-meta-checker"]}
          />
        </div>
      </div>
    </div>
  )
}
