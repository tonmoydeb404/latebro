import {
  Checklist,
  TagTable,
} from "@workspace/tools/components/seo-meta-checker-parts"
import {
  SocialPreviewPanel,
  useImageInfo,
} from "@workspace/tools/components/social-preview-panel"
import { usePageBridge } from "@workspace/tools/lib/page-bridge"
import {
  Inspection,
  buildChecks,
  buildTagGroups,
  inspect,
  pageMetaFromHtml,
} from "@workspace/tools/lib/seo-inspector-core"
import type { CheckLevel } from "@workspace/tools/lib/seo-meta-checker-core"
import { readHandoff } from "@workspace/tools/lib/site"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Skeleton } from "@workspace/ui/components/skeleton"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"
import { Textarea } from "@workspace/ui/components/textarea"
import { cn } from "@workspace/ui/lib/utils"
import { CheckCircle2, RefreshCw, SearchX, TriangleAlert, XCircle } from "lucide-react"
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"

const PANEL = "min-h-[480px]"

const Summary = ({
  inspection,
  counts,
  action,
}: {
  inspection: Inspection | null
  counts: Record<CheckLevel, number>
  action?: ReactNode
}) => {
  const { page, data } = inspection ?? {}
  return (
    <div className="flex items-start gap-3">
      <div className="min-w-0 flex-1 space-y-2">
        <div className="min-w-0">
          <div className="line-clamp-2 text-sm font-medium break-words">
            {page?.title.trim() || "No title"}
          </div>
          <div className="truncate text-xs text-muted-foreground">
            {data?.host || (inspection ? "Unknown address" : " ")}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {counts.fail > 0 ? (
            <Badge variant="destructive">
              <XCircle aria-hidden />
              {counts.fail} to fix
            </Badge>
          ) : (
            <Badge variant="outline">{counts.fail} to fix</Badge>
          )}
          {counts.warn > 0 ? (
            <Badge variant="warning">
              <TriangleAlert aria-hidden />
              {counts.warn} to review
            </Badge>
          ) : (
            <Badge variant="outline">{counts.warn} to review</Badge>
          )}
          {counts.pass > 0 ? (
            <Badge variant="success">
              <CheckCircle2 aria-hidden />
              {counts.pass} good
            </Badge>
          ) : (
            <Badge variant="outline">{counts.pass} good</Badge>
          )}
        </div>
      </div>
      {action}
    </div>
  )
}

const ZERO: Record<CheckLevel, number> = { fail: 0, warn: 0, info: 0, pass: 0 }

/** Summary plus the three tabs for one inspection. */
const Report = ({
  inspection,
  action,
}: {
  inspection: Inspection
  action?: ReactNode
}) => {
  const { page, data, report } = inspection
  const imgInfo = useImageInfo(data.image.value)
  const groups = useMemo(
    () => buildTagGroups(page, data, report),
    [page, data, report]
  )
  const checks = useMemo(
    () => buildChecks(page, data, report, imgInfo),
    [page, data, report, imgInfo]
  )
  const counts = useMemo(() => {
    const c = { ...ZERO }
    for (const k of checks) c[k.level]++
    return c
  }, [checks])

  return (
    <div className="space-y-4">
      <Summary inspection={inspection} counts={counts} action={action} />
      <Tabs defaultValue="cards" className="gap-4">
        <TabsList variant="line" className="w-full">
          <TabsTrigger value="cards">Share cards</TabsTrigger>
          <TabsTrigger value="tags">Meta tags</TabsTrigger>
          <TabsTrigger value="checks">Checklist</TabsTrigger>
        </TabsList>
        <TabsContent value="cards" className={PANEL}>
          <SocialPreviewPanel data={data} />
        </TabsContent>
        <TabsContent value="tags" className={PANEL}>
          <TagTable groups={groups} />
          <p className="mt-4 text-xs text-muted-foreground">
            Lengths are measured in the browser with Arial 20px for titles and
            14px for descriptions. Google may cut results differently.
          </p>
        </TabsContent>
        <TabsContent value="checks" className={PANEL}>
          <Checklist items={checks} empty="No checks." />
          <p className="mt-4 text-xs text-muted-foreground">
            Checks read tags only. The share image is opened from the
            page&apos;s own server to read its size; nothing is sent to Latebro.
          </p>
        </TabsContent>
      </Tabs>
    </div>
  )
}

const Loading = () => (
  <div className="space-y-4" aria-busy="true" aria-label="Reading the tab">
    <div className="space-y-2">
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-4 w-1/4" />
      <Skeleton className="h-5 w-1/2" />
    </div>
    <Skeleton className="h-9 w-full" />
    <Skeleton className="h-[480px] w-full rounded-lg" />
  </div>
)

/** Inspector for the open tab. */
const TabInspector = () => {
  const bridge = usePageBridge()!
  const [inspection, setInspection] = useState<Inspection | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [page, html] = await Promise.all([
        bridge.getMeta(),
        bridge
          .getPageHtml()
          .then((h) => h.html)
          .catch(() => null),
      ])
      setInspection(inspect(page, html))
    } catch (e) {
      setInspection(null)
      setError(e instanceof Error ? e.message : "Could not read the page.")
    } finally {
      setLoading(false)
    }
  }, [bridge])

  useEffect(() => {
    void load()
  }, [load])

  const refresh = (
    <Button
      size="icon"
      variant="ghost"
      className="size-8 shrink-0"
      onClick={() => void load()}
      disabled={loading}
      aria-label="Read the tab again"
    >
      <RefreshCw className={cn(loading && "animate-spin")} />
    </Button>
  )

  if (error) {
    return (
      <div className="space-y-4">
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchX />
            </EmptyMedia>
            <EmptyTitle>Cannot read this tab</EmptyTitle>
            <EmptyDescription role="alert">{error}</EmptyDescription>
          </EmptyHeader>
          <Button size="sm" variant="outline" onClick={() => void load()}>
            Try again
          </Button>
        </Empty>
      </div>
    )
  }
  if (!inspection) {
    return <Loading />
  }
  return <Report inspection={inspection} action={refresh} />
}

/** Outside the extension: paste page source instead. */
const PasteInspector = () => {
  const [html, setHtml] = useState(() => {
    const h = readHandoff()
    return h.trim().startsWith("<") ? h : ""
  })
  const deferred = useDeferredValue(html)
  const inspection = useMemo<Inspection | null>(() => {
    if (!deferred.trim()) return null
    return inspect(pageMetaFromHtml(deferred), deferred)
  }, [deferred])

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Textarea
          value={html}
          onChange={(e) => setHtml(e.target.value)}
          placeholder={
            '<html lang="en"><head><title>...</title><meta property="og:title" content="...">'
          }
          aria-label="Page source"
          spellCheck={false}
          className="h-[96px] resize-none font-mono text-xs"
        />
        <p className="text-xs text-muted-foreground">
          Paste view-source or outerHTML. The source is parsed here and never
          uploaded; the share image and icon, if any, load from their own
          servers. In the extension this tool reads the open tab instead.
        </p>
      </div>
      {inspection ? (
        <Report inspection={inspection} />
      ) : (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyTitle>Nothing to check yet</EmptyTitle>
            <EmptyDescription>
              Paste a page&apos;s HTML above to see its share cards, meta tags
              and checklist.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </div>
  )
}

export const SEOMetaChecker = () => {
  const bridge = usePageBridge()
  return bridge ? <TabInspector /> : <PasteInspector />
}
