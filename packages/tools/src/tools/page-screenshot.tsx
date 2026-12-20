import { usePageBridge } from "@workspace/tools/lib/page-bridge"
import { shortcutHint } from "@workspace/tools/lib/shortcut"
import type {
  TCaptureOptions,
  TCaptureResult,
  TPageInfo,
} from "@workspace/tools/types/page-bridge"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Kbd } from "@workspace/ui/components/kbd"
import { Progress } from "@workspace/ui/components/progress"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { Spinner } from "@workspace/ui/components/spinner"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { Camera, CircleAlert, FileImage, TriangleAlert } from "lucide-react"
import { useEffect, useState } from "react"

type Scope = TCaptureOptions["scope"]
type Format = TCaptureOptions["format"]

const hostOf = (url: string) => {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}

export const PageScreenshot = () => {
  const bridge = usePageBridge()
  const [info, setInfo] = useState<TPageInfo | null>(null)
  const [scope, setScope] = useState<Scope>("full")
  const [format, setFormat] = useState<Format>("png")
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<{ done: number; total?: number }>({
    done: 0,
  })
  const [result, setResult] = useState<TCaptureResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!bridge) return
    bridge
      .getPageInfo()
      .then(setInfo)
      .catch(() => setInfo(null))
  }, [bridge])

  if (!bridge) {
    return (
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Camera />
          </EmptyMedia>
          <EmptyTitle>Needs the Latebro extension</EmptyTitle>
          <EmptyDescription>
            Capturing the page you are viewing is done by the extension.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  const capture = async () => {
    setBusy(true)
    setError(null)
    setResult(null)
    setProgress({ done: 0 })
    try {
      setResult(
        await bridge.captureScreenshot({ scope, format }, (done, total) =>
          setProgress({ done, total })
        )
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : "Capture failed.")
    } finally {
      setBusy(false)
    }
  }

  const pct = progress.total
    ? Math.min(100, Math.round((progress.done / progress.total) * 100))
    : 0

  return (
    <div className="space-y-4">
      {/* The page being captured */}
      <section
        aria-label="Page to capture"
        className="space-y-1 rounded-xl border bg-card p-4"
      >
        {info ? (
          <>
            <div className="truncate text-sm font-semibold">
              {info.title || "Untitled page"}
            </div>
            <div className="truncate font-mono text-xs text-muted-foreground">
              {hostOf(info.url)}
            </div>
          </>
        ) : (
          <>
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
          </>
        )}
      </section>

      <div className="space-y-3">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-muted-foreground">
            What to capture
          </div>
          <ToggleGroup
            type="single"
            variant="outline"
            value={scope}
            onValueChange={(v) => v && setScope(v as Scope)}
            disabled={busy}
            aria-label="What to capture"
            className="w-full"
          >
            <ToggleGroupItem value="full" className="flex-1">
              Full page
            </ToggleGroupItem>
            <ToggleGroupItem value="visible" className="flex-1">
              Visible area
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-muted-foreground">
            Image format
          </div>
          <ToggleGroup
            type="single"
            variant="outline"
            value={format}
            onValueChange={(v) => v && setFormat(v as Format)}
            disabled={busy}
            aria-label="Image format"
            className="w-full"
          >
            <ToggleGroupItem value="png" className="flex-1">
              PNG
            </ToggleGroupItem>
            <ToggleGroupItem value="jpeg" className="flex-1">
              JPEG
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>

      <Button
        size="lg"
        className="h-12 w-full text-base"
        onClick={capture}
        disabled={busy}
      >
        {busy ? <Spinner className="size-5" /> : <Camera className="size-5" />}
        {busy ? "Capturing..." : "Capture and download"}
        {!busy && (
          <Kbd className="ml-1 bg-primary-foreground/20 text-primary-foreground">
            {shortcutHint("Alt+Shift+S")}
          </Kbd>
        )}
      </Button>

      {/* Fixed-height status area so nothing jumps */}
      <div className="min-h-24">
        {busy ? (
          <div className="space-y-2">
            <Progress value={pct} aria-label="Capture progress" />
            <p className="text-xs text-muted-foreground">
              {progress.done === 0
                ? "Getting the page ready..."
                : progress.total && progress.total > 1
                  ? `Screen ${progress.done} of about ${progress.total}.`
                  : `Screen ${progress.done} captured.`}{" "}
              The page scrolls by itself. Keep this tab in front.
            </p>
          </div>
        ) : error ? (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>Could not capture</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : result ? (
          <div className="space-y-2">
            <div className="flex items-start gap-3 rounded-xl border bg-card p-3">
              <FileImage className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
              <div className="min-w-0">
                <div className="truncate font-mono text-sm font-medium">
                  {result.filename}
                </div>
                <div className="text-xs text-muted-foreground">
                  Saved to your downloads. {result.width} &times;{" "}
                  {result.height}px from {result.screens} screen
                  {result.screens === 1 ? "" : "s"}.
                </div>
              </div>
            </div>
            {result.truncated && (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <TriangleAlert className="size-3.5 shrink-0" />
                The page is taller than the browser can stitch, so the bottom
                was cut off.
              </p>
            )}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            Fixed and sticky elements appear once, at the top. Pages that scroll
            inside a container only capture the visible part. The shortcut
            captures the full page as PNG.
          </p>
        )}
      </div>
    </div>
  )
}
