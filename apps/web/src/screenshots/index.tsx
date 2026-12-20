import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { Download, Loader2 } from "lucide-react"
import { useCallback, useRef, useState } from "react"
import FrameCard from "./frame-card"
import { SCREENSHOT_ASSETS, assetFilename } from "./registry"
import { usePngExport } from "./use-png-export"

const SCALES = [1, 2, 3] as const

const GROUPS = [
  {
    id: "extension",
    title: "Extension",
    blurb:
      "The extension's own story: the popup, then the tools that read the page — Color Picker, Font Finder, Page Screenshot and Open Graph Preview. Chrome takes up to five screenshots per listing, so pair these with one website shot for the full picture.",
  },
  {
    id: "website",
    title: "Website",
    blurb:
      "The website's tools at 1280×800 — the same size Mozilla recommends for Firefox Add-ons, so these files work for both stores.",
  },
  {
    id: "tiles",
    title: "Cover & promo tiles",
    blurb:
      "The listing cover, then Chrome's small tile (440×280 — listings without one rank lower in search) and marquee (1400×560, for featured placements), plus the website's Open Graph image (1200×630) for apps/web/public/og.png.",
  },
] as const

const ScreenshotsView = () => {
  const { busyId, progress, exportNode, exportAll } = usePngExport()
  const [scale, setScale] = useState<number>(2)
  const nodes = useRef(new Map<string, HTMLDivElement>())

  const registerNode = useCallback(
    (id: string) => (node: HTMLDivElement | null) => {
      if (node) nodes.current.set(id, node)
      else nodes.current.delete(id)
    },
    []
  )

  const handleExportAll = () => {
    void exportAll(
      SCREENSHOT_ASSETS.map((asset) => ({
        id: asset.id,
        filename: assetFilename(asset, scale),
      })),
      (id) => nodes.current.get(id),
      scale
    )
  }

  const exporting = progress !== null

  return (
    <div>
      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-3 border-b pb-6">
        <p className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">
            {SCREENSHOT_ASSETS.length} assets
          </span>{" "}
          · PNG · {scale}×{" "}
          <span className="hidden sm:inline">
            ({scale === 1 ? "declared dimensions" : `declared size × ${scale}`})
          </span>
        </p>

        <div
          role="group"
          aria-label="Export scale"
          className="ml-auto flex items-center gap-2"
        >
          <div className="flex items-center gap-1 rounded-full border p-1">
            {SCALES.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={s === scale}
                onClick={() => setScale(s)}
                className={cn(
                  "cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                  s === scale
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {s}×
              </button>
            ))}
          </div>

          <Button
            type="button"
            onClick={handleExportAll}
            disabled={exporting}
            className="cursor-pointer"
          >
            {exporting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Download className="size-4" />
            )}
            {exporting ? `Exporting ${progress}` : "Download all"}
          </Button>
        </div>
      </div>

      {GROUPS.map((group, i) => {
        const assets = SCREENSHOT_ASSETS.filter((a) => a.group === group.id)
        return (
          <section
            key={group.id}
            aria-labelledby={`shots-${group.id}`}
            className={i === 0 ? "pt-12" : "pt-16"}
          >
            <h2
              id={`shots-${group.id}`}
              className="text-xl font-semibold tracking-tight"
            >
              {group.title}
            </h2>
            <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
              {group.blurb}
            </p>
            <div className="mt-6 grid gap-6">
              {assets.map((asset) => (
                <FrameCard
                  key={asset.id}
                  asset={asset}
                  scale={scale}
                  busy={busyId === asset.id}
                  onExport={() => {
                    const node = nodes.current.get(asset.id)
                    if (node) {
                      void exportNode(asset.id, node, {
                        scale,
                        filename: assetFilename(asset, scale),
                      })
                    }
                  }}
                  registerNode={registerNode(asset.id)}
                />
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}

export default ScreenshotsView
