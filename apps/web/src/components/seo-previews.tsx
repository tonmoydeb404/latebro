import {
  DESC_FONT,
  TITLE_FONT,
  breadcrumbFromUrl,
  descLimits,
  truncateToWidth,
  type SerpDevice,
} from "@workspace/tools/lib/seo-meta-checker-core"
import { cn } from "@workspace/ui/lib/utils"
import { ImageOff } from "lucide-react"

export type PreviewData = {
  title: string
  description: string
  url: string
  siteName: string
  image: string | null
  twitterCard: string
}

export const hostOf = (url: string) => {
  const { host, valid } = breadcrumbFromUrl(url)
  if (!valid || !url.trim()) return "example.com"
  return host.replace(/^[a-z]+:\/\//i, "").replace(/^www\./, "")
}

function CardImage({
  src,
  ratio,
  className,
}: {
  src: string | null
  ratio: string
  className?: string
}) {
  return (
    <div
      className={cn(
        "relative flex w-full items-center justify-center overflow-hidden bg-muted text-muted-foreground",
        className
      )}
      style={{ aspectRatio: ratio }}
    >
      {src ? (
        <img
          src={src}
          alt=""
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <span className="flex flex-col items-center gap-1 text-xs">
          <ImageOff className="size-5" />
          No image loaded
        </span>
      )}
    </div>
  )
}

/* ------------------------------- Google -------------------------------- */

export function GooglePreview({
  data,
  device,
}: {
  data: PreviewData
  device: SerpDevice
}) {
  const { host, crumbs } = breadcrumbFromUrl(data.url)
  const shownHost = data.url.trim() ? host : "https://example.com"
  const title = truncateToWidth(
    data.title || "Page title",
    TITLE_FONT,
    580
  ).text
  const limits = descLimits(device)
  const desc = data.description
    ? truncateToWidth(data.description, DESC_FONT, limits.maxPx).text
    : "No meta description. Google will pick text from the page."
  const letter = hostOf(data.url).charAt(0).toUpperCase()
  return (
    <div
      className={cn(
        "rounded-lg border bg-card p-4 font-[Arial,Roboto,sans-serif]",
        device === "mobile" ? "max-w-[375px]" : "max-w-[652px]"
      )}
    >
      <div className="mb-1 flex items-center gap-2.5">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-xs font-medium text-muted-foreground">
          {letter}
        </span>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm text-foreground">{hostOf(data.url)}</p>
          <p className="truncate text-xs text-muted-foreground">
            {shownHost}
            {crumbs.map((c) => ` › ${c}`)}
          </p>
        </div>
      </div>
      <p className="text-xl leading-snug text-blue-700 dark:text-blue-400">
        {title}
      </p>
      <p
        className={cn(
          "mt-1 text-sm leading-snug",
          data.description
            ? "text-muted-foreground"
            : "text-muted-foreground/60 italic"
        )}
      >
        {desc}
      </p>
    </div>
  )
}

/* --------------------------- Facebook / LinkedIn ------------------------- */

export function FacebookCard({ data }: { data: PreviewData }) {
  return (
    <div className="w-full max-w-[500px] overflow-hidden rounded-md border bg-card">
      <CardImage src={data.image} ratio="1.91 / 1" />
      <div className="space-y-0.5 border-t bg-muted/50 px-3 py-2.5">
        <p className="truncate text-xs text-muted-foreground uppercase">
          {hostOf(data.url)}
        </p>
        <p className="line-clamp-2 text-base leading-snug font-semibold">
          {data.title || "Page title"}
        </p>
        <p className="line-clamp-1 text-sm text-muted-foreground">
          {data.description || "No description"}
        </p>
      </div>
    </div>
  )
}

export function LinkedInCard({ data }: { data: PreviewData }) {
  return (
    <div className="w-full max-w-[500px] overflow-hidden rounded-md border bg-card">
      <CardImage src={data.image} ratio="1.91 / 1" />
      <div className="space-y-0.5 px-3 py-2.5">
        <p className="line-clamp-2 text-sm leading-snug font-semibold">
          {data.title || "Page title"}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {hostOf(data.url)}
        </p>
      </div>
    </div>
  )
}

/* ----------------------------------- X ----------------------------------- */

export function XCard({ data }: { data: PreviewData }) {
  const host = hostOf(data.url)
  if (data.twitterCard === "summary") {
    return (
      <div className="flex w-full max-w-[500px] overflow-hidden rounded-2xl border bg-card">
        <CardImage src={data.image} ratio="1 / 1" className="w-32 shrink-0" />
        <div className="flex min-w-0 flex-col justify-center gap-0.5 px-3 py-2">
          <p className="truncate text-xs text-muted-foreground">{host}</p>
          <p className="line-clamp-1 text-sm font-medium">
            {data.title || "Page title"}
          </p>
          <p className="line-clamp-2 text-xs text-muted-foreground">
            {data.description || "No description"}
          </p>
        </div>
      </div>
    )
  }
  return (
    <div className="w-full max-w-[500px]">
      <div className="relative overflow-hidden rounded-2xl border bg-card">
        <CardImage src={data.image} ratio="2 / 1" />
        <p className="absolute bottom-2 left-2 max-w-[80%] truncate rounded bg-black/70 px-1.5 py-0.5 text-xs text-white">
          {data.title || "Page title"}
        </p>
      </div>
      <p className="mt-1 ml-1 text-xs text-muted-foreground">From {host}</p>
    </div>
  )
}

/* --------------------------------- Chat ---------------------------------- */

export function ChatBubble({ data }: { data: PreviewData }) {
  return (
    <div className="w-72 overflow-hidden rounded-2xl bg-muted">
      <CardImage src={data.image} ratio="1.91 / 1" />
      <div className="space-y-0.5 px-3 py-2">
        <p className="line-clamp-2 text-sm leading-snug font-semibold">
          {data.title || "Page title"}
        </p>
        {data.description && (
          <p className="line-clamp-2 text-xs text-muted-foreground">
            {data.description}
          </p>
        )}
        <p className="truncate text-xs text-muted-foreground">
          {hostOf(data.url)}
        </p>
      </div>
    </div>
  )
}
