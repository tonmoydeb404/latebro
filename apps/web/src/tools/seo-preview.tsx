import {
  DESC_FONT,
  TITLE_FONT,
  TITLE_LIMITS,
  descLimits,
  lengthStatus,
  measureWidth,
  analyseHtml,
  type CheckItem,
  type SerpDevice,
} from "@workspace/tools/lib/seo-meta-checker-core"
import { readHandoff } from "@workspace/tools/lib/site"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@workspace/ui/components/resizable"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Spinner } from "@workspace/ui/components/spinner"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"
import { Textarea } from "@workspace/ui/components/textarea"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import { cn } from "@workspace/ui/lib/utils"
import { EXTENSION_URL } from "~/lib/extension"
import {
  CircleCheck,
  ClipboardPaste,
  Copy,
  FileCode2,
  Info,
  Search,
  Trash2,
  TriangleAlert,
  Upload,
  CircleX,
  Wand2,
} from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"

import { CodeEditor } from "~/components/code-editor"
import { HeaderActions } from "~/components/header-actions"
import {
  ChatBubble,
  FacebookCard,
  GooglePreview,
  LinkedInCard,
  XCard,
  hostOf,
  type PreviewData,
} from "~/components/seo-previews"
import {
  EMPTY_META,
  SAMPLE_HTML,
  buildChecks,
  judgeImage,
  metaFromHtml,
  metaIsEmpty,
  sortChecks,
  type ImageInfo,
  type Meta,
} from "~/lib/seo-checks"
import { usePersisted } from "~/lib/use-persisted"

const LEVEL_STYLE: Record<
  CheckItem["level"],
  { icon: typeof Info; cls: string; label: string }
> = {
  fail: { icon: CircleX, cls: "text-destructive", label: "Fail" },
  warn: { icon: TriangleAlert, cls: "text-warning", label: "Warning" },
  info: { icon: Info, cls: "text-info", label: "Note" },
  pass: { icon: CircleCheck, cls: "text-success", label: "Pass" },
}

function resolveUrl(raw: string, base: string) {
  const value = raw.trim()
  if (!value) return ""
  try {
    return new URL(value, base.trim() || undefined).href
  } catch {
    return value
  }
}

const kb = (b: number) =>
  b < 1024 * 1024
    ? `${Math.round(b / 1024)} KB`
    : `${(b / 1024 / 1024).toFixed(1)} MB`

function LengthHint({
  px,
  chars,
  status,
}: {
  px: number
  chars: number
  status: string
}) {
  const bad = status === "long" || status === "short"
  return (
    <span
      className={cn(
        "text-xs tabular-nums",
        status === "good"
          ? "text-success"
          : bad
            ? "text-warning"
            : "text-muted-foreground"
      )}
    >
      {chars} characters, {Math.round(px)}px
      {status === "long" && " · will be cut off"}
      {status === "short" && " · short"}
    </span>
  )
}

export function SeoPreviewTool() {
  const [html, setHtml] = usePersisted<string>("latebro:seo:html", "")
  const [meta, setMeta] = usePersisted<Meta>("latebro:seo:meta", EMPTY_META)
  const [device, setDevice] = usePersisted<SerpDevice>(
    "latebro:seo:device",
    "desktop"
  )
  const [source, setSource] = useState("html")
  const [view, setView] = useState("google")
  const [image, setImage] = useState<ImageInfo | null>(null)
  const [imageBusy, setImageBusy] = useState(false)
  const [imageError, setImageError] = useState("")
  const fileRef = useRef<HTMLInputElement>(null)
  const objectUrl = useRef<string | null>(null)

  // Page source handed over from the popup wins once.
  const [handoff] = useState(() => readHandoff())
  const [seeded, setSeeded] = useState(false)
  if (handoff && !seeded) {
    setSeeded(true)
    const t = handoff.trim()
    if (t.startsWith("<")) {
      setHtml(handoff)
      setMeta(metaFromHtml(handoff, meta.keyword))
    } else if (t) {
      setMeta({ ...meta, title: t })
      setSource("fields")
    }
  }

  useEffect(
    () => () => {
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current)
    },
    []
  )

  const report = useMemo(() => (html.trim() ? analyseHtml(html) : null), [html])
  const set = (patch: Partial<Meta>) => setMeta({ ...meta, ...patch })

  const onHtml = (value: string) => {
    setHtml(value)
    if (value.trim()) setMeta(metaFromHtml(value, meta.keyword))
  }

  const checks = useMemo(
    () => sortChecks(buildChecks(meta, image, report, device)),
    [meta, image, report, device]
  )
  const counts = useMemo(() => {
    const c = { fail: 0, warn: 0, info: 0, pass: 0 }
    for (const i of checks) c[i.level]++
    return c
  }, [checks])

  const empty = !html.trim() && metaIsEmpty(meta)

  const titlePx = measureWidth(meta.title.trim(), TITLE_FONT)
  const descPx = measureWidth(meta.description.trim(), DESC_FONT)
  const titleStatus = lengthStatus(
    titlePx,
    meta.title.trim().length,
    TITLE_LIMITS
  )
  const descStatus = lengthStatus(
    descPx,
    meta.description.trim().length,
    descLimits(device)
  )

  const baseUrl = meta.url || meta.canonical || meta.ogUrl
  const preview: PreviewData = {
    title: meta.ogTitle || meta.title,
    description: meta.ogDescription || meta.description,
    url: meta.ogUrl || baseUrl,
    siteName: meta.ogSiteName,
    image: image?.src ?? null,
    twitterCard: meta.twitterCard || "summary_large_image",
  }
  const googleData: PreviewData = {
    ...preview,
    title: meta.title,
    description: meta.description,
    url: baseUrl,
  }

  /* ----------------------------- image loading ---------------------------- */

  const adopt = (info: ImageInfo) => {
    if (objectUrl.current && objectUrl.current !== info.src) {
      URL.revokeObjectURL(objectUrl.current)
      objectUrl.current = null
    }
    if (info.origin === "upload") objectUrl.current = info.src
    setImage(info)
    setImageError("")
    setImageBusy(false)
  }

  const probe = (
    src: string,
    origin: ImageInfo["origin"],
    name: string,
    bytes: number | null
  ) => {
    setImageBusy(true)
    setImageError("")
    const img = new Image()
    img.onload = () =>
      adopt({
        src,
        origin,
        name,
        bytes,
        width: img.naturalWidth,
        height: img.naturalHeight,
      })
    img.onerror = () => {
      setImageBusy(false)
      setImageError(
        origin === "url"
          ? "The image did not load. Check the URL, or that the server allows hotlinking."
          : "That file could not be read as an image."
      )
      if (origin === "upload") URL.revokeObjectURL(src)
    }
    img.src = src
  }

  const loadUrl = () => {
    const url = resolveUrl(meta.ogImage, baseUrl)
    if (!/^https?:\/\//i.test(url)) {
      setImageError(
        "Enter an absolute http(s) image URL, or set the page URL so a relative path can be resolved."
      )
      return
    }
    probe(url, "url", url, null)
  }

  const onFile = (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith("image/")) {
      setImageError("Choose an image file (PNG, JPG, WebP, GIF).")
      return
    }
    probe(URL.createObjectURL(file), "upload", file.name, file.size)
  }

  /* -------------------------------- actions ------------------------------- */

  const paste = async () => {
    try {
      const clip = await navigator.clipboard.readText()
      if (!clip.trim()) return
      setSource("html")
      onHtml(clip)
    } catch {
      toast.error(
        "Allow clipboard access to paste, or press Ctrl/Cmd+V in the editor."
      )
    }
  }

  const clear = () => {
    setHtml("")
    setMeta(EMPTY_META)
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current)
    objectUrl.current = null
    setImage(null)
    setImageError("")
  }

  const copyReport = async () => {
    const lines = checks.map(
      (c) => `[${LEVEL_STYLE[c.level].label}] ${c.label}: ${c.detail}`
    )
    try {
      await navigator.clipboard.writeText(
        `SEO check for ${hostOf(baseUrl)}\n${counts.fail} failed, ${counts.warn} warnings, ${counts.pass} passed\n\n${lines.join("\n")}`
      )
      toast.success("Report copied")
    } catch {
      toast.error("Could not copy the report.")
    }
  }

  const verdict = image ? judgeImage(image) : null

  return (
    <div className="flex h-full min-h-0 flex-col">
      <HeaderActions>
        <Button variant="ghost" size="sm" onClick={paste}>
          <ClipboardPaste /> Paste HTML
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setSource("html")
            onHtml(SAMPLE_HTML)
          }}
        >
          <Wand2 /> Sample
        </Button>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={copyReport}
              disabled={empty}
              aria-label="Copy report"
            >
              <Copy />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Copy report</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={clear}
              disabled={empty && !image}
              aria-label="Clear everything"
            >
              <Trash2 />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Clear everything</TooltipContent>
        </Tooltip>
      </HeaderActions>

      <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
        <ResizablePanel defaultSize={42} minSize={28}>
          <Tabs
            value={source}
            onValueChange={setSource}
            className="h-full gap-0"
          >
            <div className="flex h-11 shrink-0 items-center border-b px-3">
              <TabsList className="h-8">
                <TabsTrigger value="html">Page HTML</TabsTrigger>
                <TabsTrigger value="fields">Fields</TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="html" className="min-h-0">
              <div className="flex h-full flex-col">
                <div className="min-h-0 flex-1">
                  <CodeEditor
                    value={html}
                    onChange={onHtml}
                    language="html"
                    wordWrap
                    placeholder="Paste page source (view-source or outerHTML)"
                  />
                </div>
                <p className="shrink-0 border-t px-3 py-1.5 text-xs text-muted-foreground">
                  Parsed here. A browser cannot fetch other sites, so paste the
                  source. Edits update the fields. The{" "}
                  <a
                    href={EXTENSION_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2 hover:text-foreground"
                  >
                    Latebro extension
                  </a>{" "}
                  can load them from the open tab.
                </p>
              </div>
            </TabsContent>
            <TabsContent value="fields" className="min-h-0 overflow-y-auto">
              <form
                className="space-y-6 p-4"
                onSubmit={(e) => e.preventDefault()}
                aria-label="Meta tags"
              >
                <fieldset className="space-y-3">
                  <legend className="mb-2 text-sm font-medium">
                    Search result
                  </legend>
                  <Field>
                    <FieldLabel htmlFor="seo-title">Title</FieldLabel>
                    <Input
                      id="seo-title"
                      value={meta.title}
                      onChange={(e) => set({ title: e.target.value })}
                      placeholder="Primary keyword | Brand"
                    />
                    <LengthHint
                      px={titlePx}
                      chars={meta.title.trim().length}
                      status={titleStatus}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="seo-desc">Meta description</FieldLabel>
                    <Textarea
                      id="seo-desc"
                      value={meta.description}
                      onChange={(e) => set({ description: e.target.value })}
                      className="min-h-20"
                      placeholder="A short summary that makes people click."
                    />
                    <LengthHint
                      px={descPx}
                      chars={meta.description.trim().length}
                      status={descStatus}
                    />
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field>
                      <FieldLabel htmlFor="seo-url">Page URL</FieldLabel>
                      <Input
                        id="seo-url"
                        value={meta.url}
                        onChange={(e) => set({ url: e.target.value })}
                        placeholder="https://example.com/post"
                        spellCheck={false}
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="seo-kw">Focus keyword</FieldLabel>
                      <Input
                        id="seo-kw"
                        value={meta.keyword}
                        onChange={(e) => set({ keyword: e.target.value })}
                        placeholder="optional"
                      />
                    </Field>
                  </div>
                </fieldset>

                <fieldset className="space-y-3">
                  <legend className="mb-2 text-sm font-medium">Social</legend>
                  <Field>
                    <FieldLabel htmlFor="seo-ogt">og:title</FieldLabel>
                    <Input
                      id="seo-ogt"
                      value={meta.ogTitle}
                      onChange={(e) => set({ ogTitle: e.target.value })}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="seo-ogd">og:description</FieldLabel>
                    <Textarea
                      id="seo-ogd"
                      value={meta.ogDescription}
                      onChange={(e) => set({ ogDescription: e.target.value })}
                      className="min-h-14"
                    />
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field>
                      <FieldLabel htmlFor="seo-ogu">og:url</FieldLabel>
                      <Input
                        id="seo-ogu"
                        value={meta.ogUrl}
                        onChange={(e) => set({ ogUrl: e.target.value })}
                        spellCheck={false}
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="seo-card">twitter:card</FieldLabel>
                      <Select
                        value={meta.twitterCard || "none"}
                        onValueChange={(v) =>
                          set({ twitterCard: v === "none" ? "" : v })
                        }
                      >
                        <SelectTrigger id="seo-card" className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Not set</SelectItem>
                          <SelectItem value="summary_large_image">
                            summary_large_image
                          </SelectItem>
                          <SelectItem value="summary">summary</SelectItem>
                        </SelectContent>
                      </Select>
                    </Field>
                  </div>
                  <Field>
                    <FieldLabel htmlFor="seo-ogi">og:image</FieldLabel>
                    <div className="flex gap-2">
                      <Input
                        id="seo-ogi"
                        value={meta.ogImage}
                        onChange={(e) => set({ ogImage: e.target.value })}
                        placeholder="https://example.com/og.png"
                        spellCheck={false}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={loadUrl}
                        disabled={!meta.ogImage.trim() || imageBusy}
                      >
                        Load URL
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => fileRef.current?.click()}
                        disabled={imageBusy}
                      >
                        <Upload /> Upload
                      </Button>
                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        tabIndex={-1}
                        aria-label="Upload an image from this device"
                        onChange={(e) => {
                          onFile(e.target.files?.[0])
                          e.target.value = ""
                        }}
                      />
                    </div>
                    <FieldDescription className="text-xs">
                      Load URL asks that image&apos;s server for the file, from
                      this browser. Upload stays on this device.
                    </FieldDescription>
                    {imageBusy && (
                      <p className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Spinner className="size-3.5" /> Loading image
                      </p>
                    )}
                    {imageError && (
                      <p role="alert" className="text-xs text-destructive">
                        {imageError}
                      </p>
                    )}
                    {image && verdict && (
                      <div className="flex items-start gap-3 rounded-lg border p-2.5">
                        <img
                          src={image.src}
                          alt=""
                          className="h-14 w-24 shrink-0 rounded object-cover"
                        />
                        <div className="min-w-0 space-y-1 text-xs">
                          <p className="truncate font-medium">{image.name}</p>
                          <p className="text-muted-foreground tabular-nums">
                            {image.width} x {image.height} px ·{" "}
                            {verdict.ratioText}
                            {image.bytes ? ` · ${kb(image.bytes)}` : ""}
                          </p>
                          <p className={LEVEL_STYLE[verdict.level].cls}>
                            {verdict.level === "pass"
                              ? "Matches 1.91:1 and 1200 x 630"
                              : verdict.level === "fail"
                                ? "Too small"
                                : "Check size or ratio"}
                          </p>
                        </div>
                      </div>
                    )}
                  </Field>
                </fieldset>

                <fieldset className="space-y-3">
                  <legend className="mb-2 text-sm font-medium">Page</legend>
                  <Field>
                    <FieldLabel htmlFor="seo-can">Canonical</FieldLabel>
                    <Input
                      id="seo-can"
                      value={meta.canonical}
                      onChange={(e) => set({ canonical: e.target.value })}
                      spellCheck={false}
                    />
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field>
                      <FieldLabel htmlFor="seo-rob">Robots</FieldLabel>
                      <Input
                        id="seo-rob"
                        value={meta.robots}
                        onChange={(e) => set({ robots: e.target.value })}
                        placeholder="index, follow"
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="seo-lang">html lang</FieldLabel>
                      <Input
                        id="seo-lang"
                        value={meta.lang}
                        onChange={(e) => set({ lang: e.target.value })}
                        placeholder="en"
                      />
                    </Field>
                  </div>
                  <Field>
                    <FieldLabel htmlFor="seo-vp">Viewport</FieldLabel>
                    <Input
                      id="seo-vp"
                      value={meta.viewport}
                      onChange={(e) => set({ viewport: e.target.value })}
                      placeholder="width=device-width, initial-scale=1"
                    />
                  </Field>
                </fieldset>
              </form>
            </TabsContent>
          </Tabs>
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={58} minSize={30}>
          {empty ? (
            <div className="grid h-full place-items-center p-6">
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Search />
                  </EmptyMedia>
                  <EmptyTitle>See how a link will look</EmptyTitle>
                  <EmptyDescription>
                    Paste a page&apos;s HTML or fill in the fields to preview
                    the Google result and social cards, and check the tags.
                  </EmptyDescription>
                </EmptyHeader>
                <EmptyContent className="flex-row justify-center">
                  <Button onClick={paste}>
                    <ClipboardPaste /> Paste HTML
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSource("html")
                      onHtml(SAMPLE_HTML)
                    }}
                  >
                    <FileCode2 /> Try a sample
                  </Button>
                </EmptyContent>
              </Empty>
            </div>
          ) : (
            <div className="h-full space-y-8 overflow-y-auto p-5">
              <Tabs value={view} onValueChange={setView} className="gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <TabsList>
                    <TabsTrigger value="google">Google</TabsTrigger>
                    <TabsTrigger value="facebook">
                      Facebook / LinkedIn
                    </TabsTrigger>
                    <TabsTrigger value="x">X</TabsTrigger>
                    <TabsTrigger value="chat">Chat</TabsTrigger>
                  </TabsList>
                  {view === "google" && (
                    <ToggleGroup
                      type="single"
                      variant="outline"
                      size="sm"
                      value={device}
                      onValueChange={(v) => v && setDevice(v as SerpDevice)}
                      aria-label="Device"
                    >
                      <ToggleGroupItem value="desktop">Desktop</ToggleGroupItem>
                      <ToggleGroupItem value="mobile">Mobile</ToggleGroupItem>
                    </ToggleGroup>
                  )}
                </div>
                <TabsContent value="google" className="space-y-2">
                  <GooglePreview data={googleData} device={device} />
                  <p className="text-xs text-muted-foreground">
                    Widths are measured in Arial 20px and 14px. Google may
                    rewrite or trim results differently.
                  </p>
                </TabsContent>
                <TabsContent value="facebook" className="space-y-4">
                  <div className="space-y-1.5">
                    <p className="text-xs text-muted-foreground">Facebook</p>
                    <FacebookCard data={preview} />
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-xs text-muted-foreground">LinkedIn</p>
                    <LinkedInCard data={preview} />
                  </div>
                </TabsContent>
                <TabsContent value="x">
                  <XCard data={preview} />
                </TabsContent>
                <TabsContent value="chat" className="space-y-1.5">
                  <p className="text-xs text-muted-foreground">
                    Messaging apps unfurl the link with the Open Graph image,
                    title and description.
                  </p>
                  <ChatBubble data={preview} />
                </TabsContent>
              </Tabs>

              <section aria-label="Checklist" className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="mr-1 text-sm font-medium">Checklist</h2>
                  <Badge variant="outline" className="gap-1.5">
                    <CircleX className="text-destructive" /> {counts.fail} fail
                  </Badge>
                  <Badge variant="outline" className="gap-1.5">
                    <TriangleAlert className="text-warning" /> {counts.warn}{" "}
                    warn
                  </Badge>
                  <Badge variant="outline" className="gap-1.5">
                    <CircleCheck className="text-success" /> {counts.pass} pass
                  </Badge>
                </div>
                <ul className="divide-y rounded-lg border">
                  {checks.map((c) => {
                    const s = LEVEL_STYLE[c.level]
                    const Icon = s.icon
                    return (
                      <li
                        key={c.id}
                        className="flex items-start gap-3 px-3 py-2 text-sm"
                      >
                        <Icon
                          className={cn("mt-0.5 size-4 shrink-0", s.cls)}
                          aria-hidden
                        />
                        <span className="sr-only">{s.label}:</span>
                        <div className="min-w-0">
                          <p className="font-medium">{c.label}</p>
                          <p className="break-words text-muted-foreground">
                            {c.detail}
                          </p>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </section>
            </div>
          )}
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  )
}
