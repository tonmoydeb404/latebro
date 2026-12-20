import {
  ImageInfo,
  PLATFORMS,
  Platform,
  PlatformCard,
  SocialData,
  buildCard,
} from "@workspace/tools/lib/social-preview-core"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { cn } from "@workspace/ui/lib/utils"
import {
  FaDiscord,
  FaFacebookF,
  FaLinkedinIn,
  FaSlack,
  FaWhatsapp,
  FaXTwitter,
} from "react-icons/fa6"
import { ImageOff } from "lucide-react"
import { useEffect, useState } from "react"

/** Brand marks for the platform switcher: shapes people know on sight. */
const PLATFORM_ICON: Record<Platform, typeof FaFacebookF> = {
  facebook: FaFacebookF,
  x: FaXTwitter,
  linkedin: FaLinkedinIn,
  slack: FaSlack,
  discord: FaDiscord,
  whatsapp: FaWhatsapp,
}

const Thumb = ({
  card,
  className,
}: {
  card: PlatformCard
  className: string
}) =>
  card.image ? (
    <img
      src={card.image}
      alt=""
      className={cn("bg-muted object-cover", className)}
      referrerPolicy="no-referrer"
    />
  ) : (
    <div
      className={cn(
        "flex items-center justify-center bg-muted text-muted-foreground",
        className
      )}
    >
      <ImageOff className="size-5" />
    </div>
  )

const CardView = ({ card, data }: { card: PlatformCard; data: SocialData }) => {
  const { host } = data
  const title = card.title || "No title"
  const hasImg = card.layout !== "none"
  const large = card.layout === "large"

  if (card.platform === "discord") {
    return (
      <div
        className="w-full max-w-[420px] rounded-md border-l-4 bg-card p-3 text-card-foreground"
        style={{ borderLeftColor: data.themeColor || "var(--primary)" }}
      >
        <div className="text-xs text-muted-foreground">{data.siteName}</div>
        <div className="mt-1 text-sm font-semibold text-primary">{title}</div>
        {card.description && (
          <div className="mt-1 text-xs">{card.description}</div>
        )}
        {hasImg && (
          <Thumb
            card={card}
            className={
              large
                ? "mt-2 aspect-[1.91/1] w-full rounded"
                : "mt-2 size-20 rounded"
            }
          />
        )}
      </div>
    )
  }

  if (card.platform === "slack") {
    return (
      <div className="w-full max-w-[460px] border-l-4 border-border pl-3">
        <div className="flex items-center gap-2 text-xs font-semibold">
          {data.favicon && (
            <img
              src={data.favicon}
              alt=""
              className="size-4 rounded-sm"
              referrerPolicy="no-referrer"
            />
          )}
          {data.siteName || host}
        </div>
        <div className="mt-1 text-sm font-semibold text-primary">{title}</div>
        <div className="text-xs">{card.description}</div>
        {hasImg && <Thumb card={card} className="mt-2 size-24 rounded-md" />}
      </div>
    )
  }

  if (card.platform === "whatsapp") {
    return (
      <div className="w-full max-w-[340px] rounded-xl rounded-tr-sm bg-primary/10 p-1">
        <div className="overflow-hidden rounded-lg bg-background/70">
          {hasImg && <Thumb card={card} className="h-36 w-full" />}
          <div className="space-y-1 p-3">
            <div className="line-clamp-2 text-sm font-medium">{title}</div>
            <div className="line-clamp-2 text-xs text-muted-foreground">
              {card.description}
            </div>
            <div className="text-[11px] text-muted-foreground">{host}</div>
          </div>
        </div>
        <div className="px-2 py-1 text-xs text-primary underline">
          {data.url}
        </div>
      </div>
    )
  }

  if (card.platform === "x") {
    return (
      <div
        className={cn(
          "w-full max-w-[500px] overflow-hidden rounded-2xl border bg-card",
          !large && hasImg && "flex"
        )}
      >
        {hasImg && (
          <div className={cn("relative", large ? "w-full" : "shrink-0")}>
            <Thumb
              card={card}
              className={large ? "aspect-[2/1] w-full" : "size-28"}
            />
            {large && (
              <span className="absolute bottom-2 left-2 max-w-[80%] truncate rounded bg-foreground/75 px-2 py-1 text-xs text-background">
                {title}
              </span>
            )}
          </div>
        )}
        <div className="min-w-0 space-y-1 p-3">
          <div className="text-xs text-muted-foreground">{host}</div>
          {!large && (
            <div className="line-clamp-1 text-sm font-medium">{title}</div>
          )}
          {!large && card.description && (
            <div className="line-clamp-2 text-xs text-muted-foreground">
              {card.description}
            </div>
          )}
        </div>
      </div>
    )
  }

  // facebook, linkedin
  const linkedin = card.platform === "linkedin"
  return (
    <div className="w-full max-w-[500px] overflow-hidden rounded-md border bg-card">
      {hasImg && <Thumb card={card} className="aspect-[1.91/1] w-full" />}
      <div className={cn("space-y-1 p-3", !linkedin && "bg-muted/60")}>
        {!linkedin && (
          <div className="text-[11px] text-muted-foreground uppercase">
            {host}
          </div>
        )}
        <div className="line-clamp-2 text-sm font-semibold">{title}</div>
        {card.showDescription && card.description && (
          <div className="line-clamp-2 text-xs text-muted-foreground">
            {card.description}
          </div>
        )}
        {linkedin && (
          <div className="text-xs text-muted-foreground">{host}</div>
        )}
      </div>
    </div>
  )
}

/** Loads the og image to read its real size. Needs the page's server to answer. */
export const useImageInfo = (src: string): ImageInfo => {
  const [img, setImg] = useState<{ src: string; info: ImageInfo } | null>(null)
  useEffect(() => {
    if (!src) return
    let live = true
    const i = new Image()
    i.onload = () =>
      live &&
      setImg({
        src,
        info: { width: i.naturalWidth, height: i.naturalHeight },
      })
    i.onerror = () => live && setImg({ src, info: "error" })
    i.referrerPolicy = "no-referrer"
    i.src = src
    return () => {
      live = false
    }
  }, [src])
  return img && img.src === src ? img.info : null
}

/** Platform switcher plus the realistic card for the chosen platform. */
export const SocialPreviewPanel = ({ data }: { data: SocialData }) => {
  const [platform, setPlatform] = useState<Platform>("facebook")
  const card = buildCard(data, platform)
  const label = PLATFORMS.find((p) => p.id === platform)?.label
  const fallbacks = [data.title, data.description, data.image].filter(
    (s) => s.from && !s.from.startsWith("og:")
  )

  return (
    <div className="space-y-4">
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        value={platform}
        onValueChange={(v) => v && setPlatform(v as Platform)}
        className="w-full"
        aria-label="Platform"
      >
        {PLATFORMS.map((p) => {
          const Icon = PLATFORM_ICON[p.id]
          return (
            <ToggleGroupItem
              key={p.id}
              value={p.id}
              aria-label={p.label}
              title={p.label}
              className="flex-1"
            >
              <Icon className="size-4" aria-hidden />
              <span className="sr-only">{p.label}</span>
            </ToggleGroupItem>
          )
        })}
      </ToggleGroup>

      <div className="flex min-h-[280px] items-start justify-center rounded-lg border bg-muted/40 p-4">
        <CardView card={card} data={data} />
      </div>
      <p className="text-xs text-muted-foreground">
        {label} reads {card.reads}.
        {fallbacks.length > 0 &&
          ` Using fallbacks: ${fallbacks.map((s) => s.from).join(", ")}.`}{" "}
        Cards follow each platform&apos;s documented limits and are estimates,
        not the platforms&apos; own renderers. The image and icon are loaded
        from the page&apos;s own server.
      </p>
    </div>
  )
}
