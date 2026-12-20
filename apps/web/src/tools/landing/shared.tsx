import { ClientOnly } from "@tanstack/react-router"
import { PageBridgeProvider } from "@workspace/tools/lib/page-bridge"
import type { TPageBridge } from "@workspace/tools/types/page-bridge"
import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { cn } from "@workspace/ui/lib/utils"
import { ArrowLeft, Download, Github } from "lucide-react"
import { useEffect, useRef, useState, type ReactNode } from "react"

import { brand } from "~/lib/brand"
import { browserLabel, EXTENSION_URL } from "~/lib/extension"
import { Logo } from "~/components/logo"
import { findTool } from "~/tools/registry"

/** The one line that says the demo is made up. Used once per page. */
export const SAMPLE_NOTE =
  "A made-up page and the real popup. Nothing is read, saved or downloaded."

/** Plain frame for a made-up page. */
export const FRAME = "overflow-hidden rounded-lg border bg-background"

/** The primary install button, the quiet source link and where builds live. */
export function InstallActions({
  toolKey,
  className,
}: {
  toolKey: string
  className?: string
}) {
  const browsers = browserLabel(findTool(toolKey) ?? {})
  return (
    <div className={className}>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="lg" asChild>
          <a href={EXTENSION_URL} target="_blank" rel="noopener noreferrer">
            <Download /> Get the extension
          </a>
        </Button>
        <Button size="lg" variant="ghost" asChild>
          <a
            href={brand.social.github}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Github /> Source
          </a>
        </Button>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        For {browsers.join(" and ")}. Builds are on GitHub Releases.
      </p>
    </div>
  )
}

/** The single privacy sentence, once per page. */
export function PrivacyNote({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        "max-w-prose text-sm leading-relaxed text-muted-foreground",
        className
      )}
    >
      <strong className="font-medium text-foreground">
        It reads only the tab you click it on.
      </strong>{" "}
      The extension asks for the activeTab permission, works on your device and
      uploads nothing. The code is open, so you can check.
    </p>
  )
}

/** Page headline and one lead paragraph. Each page places it its own way. */
export function Headline({
  title,
  lead,
  className,
  titleClassName,
}: {
  title: string
  lead: string
  className?: string
  titleClassName?: string
}) {
  return (
    <div className={className}>
      <h2
        className={cn(
          "text-4xl font-semibold tracking-tight text-balance sm:text-5xl",
          titleClassName
        )}
      >
        {title}
      </h2>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-pretty text-muted-foreground">
        {lead}
      </p>
    </div>
  )
}

/** Narrowest width the popup lays out at; below it the frame is scaled down. */
const POPUP_MIN = 360

export function PopupFrame({
  toolKey,
  bridge,
  children,
  className,
}: {
  toolKey: string
  bridge: TPageBridge
  children: ReactNode
  className?: string
  /** Ignored: the real popup has no gradient fade. Kept for callers. */
  fade?: boolean
}) {
  const tool = findTool(toolKey)
  const outer = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState({ scale: 1, height: 0 })

  // On narrow screens lay the popup out at its real width and scale it down
  // to the available width, so nothing is clipped or scrolls sideways.
  useEffect(() => {
    const o = outer.current
    const i = inner.current
    if (!o || !i) return
    const measure = () => {
      const scale = Math.min(1, o.clientWidth / POPUP_MIN)
      setFit({ scale, height: i.offsetHeight })
    }
    const ro = new ResizeObserver(measure)
    ro.observe(o)
    ro.observe(i)
    measure()
    return () => ro.disconnect()
  }, [])

  const scaled = fit.scale < 1
  return (
    <div
      ref={outer}
      className="w-full max-w-[360px]"
      style={scaled ? { height: fit.height * fit.scale } : undefined}
    >
      <div
        ref={inner}
        className={cn(
          "flex flex-col overflow-hidden rounded-lg border bg-background text-foreground",
          className
        )}
        style={
          scaled
            ? {
                width: POPUP_MIN,
                transform: `scale(${fit.scale})`,
                transformOrigin: "top left",
              }
            : undefined
        }
      >
        {/* The real popup's tool header: back, logo, separator, title. */}
        <div className="flex h-12 items-center gap-2 border-b bg-background px-2">
          <span
            aria-hidden
            className="grid size-9 shrink-0 place-items-center text-foreground"
          >
            <ArrowLeft className="size-4" />
          </span>
          <span
            aria-hidden
            className="text-signal grid size-7 shrink-0 place-items-center rounded-md bg-foreground"
          >
            <Logo className="w-4" />
          </span>
          <span aria-hidden className="shrink-0 text-muted-foreground/60">
            /
          </span>
          <p className="min-w-0 flex-1 truncate text-sm font-semibold">
            {tool?.name}
          </p>
        </div>
        <div className="relative flex min-h-0 flex-1 flex-col">
          <div className="scroll-thin max-h-[640px] min-h-[420px] flex-1 overflow-y-auto p-3 sm:p-4">
            <ClientOnly
              fallback={
                <div className="space-y-3">
                  <Skeleton className="h-11 w-full" />
                  <Skeleton className="h-36 w-full" />
                  <Skeleton className="h-24 w-full" />
                </div>
              }
            >
              <PageBridgeProvider bridge={bridge}>
                {children}
              </PageBridgeProvider>
            </ClientOnly>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * The popup closes itself after it starts an on-page overlay. On the website
 * there is nothing to close, so keep the demo open.
 */
export function useKeepWindowOpen() {
  useEffect(() => {
    const original = window.close
    window.close = () => {}
    return () => {
      window.close = original
    }
  }, [])
}
