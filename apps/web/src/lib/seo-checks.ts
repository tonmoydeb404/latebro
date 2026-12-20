import {
  DESC_FONT,
  TITLE_FONT,
  analyseHtml,
  measureWidth,
  runChecks,
  type CheckItem,
  type HtmlReport,
  type SerpDevice,
} from "@workspace/tools/lib/seo-meta-checker-core"

export type Meta = {
  title: string
  description: string
  url: string
  keyword: string
  canonical: string
  ogTitle: string
  ogDescription: string
  ogImage: string
  ogUrl: string
  ogSiteName: string
  twitterCard: string
  robots: string
  viewport: string
  lang: string
}

export const EMPTY_META: Meta = {
  title: "",
  description: "",
  url: "",
  keyword: "",
  canonical: "",
  ogTitle: "",
  ogDescription: "",
  ogImage: "",
  ogUrl: "",
  ogSiteName: "",
  twitterCard: "",
  robots: "",
  viewport: "",
  lang: "",
}

export const metaIsEmpty = (m: Meta) =>
  Object.entries(m).every(([k, v]) => k === "keyword" || !v)

export function metaFromHtml(html: string, keyword: string): Meta {
  const r = analyseHtml(html)
  return {
    title: r.title,
    description: r.description,
    url: r.canonical || r.og["og:url"] || "",
    keyword,
    canonical: r.canonical,
    ogTitle: r.og["og:title"] ?? "",
    ogDescription: r.og["og:description"] ?? "",
    ogImage: r.og["og:image"] ?? "",
    ogUrl: r.og["og:url"] ?? "",
    ogSiteName: r.og["og:site_name"] ?? "",
    twitterCard: r.twitter["twitter:card"] ?? "",
    robots: r.robots,
    viewport: r.viewport,
    lang: r.lang,
  }
}

export type ImageInfo = {
  src: string
  origin: "upload" | "url"
  name: string
  bytes: number | null
  width: number
  height: number
}

export const TARGET_RATIO = 1.91

export type ImageVerdict = {
  level: "pass" | "warn" | "fail"
  ratio: number
  ratioText: string
  detail: string
}

export function judgeImage(i: ImageInfo): ImageVerdict {
  const ratio = i.width / i.height
  const ratioText = `${ratio.toFixed(2)}:1`
  const off = Math.abs(ratio - TARGET_RATIO) / TARGET_RATIO
  const dims = `${i.width} x ${i.height} px, ${ratioText}`
  if (i.width < 200 || i.height < 200)
    return {
      level: "fail",
      ratio,
      ratioText,
      detail: `${dims}. Too small: Facebook ignores images under 200 x 200 px.`,
    }
  const notes: string[] = []
  if (off > 0.04)
    notes.push(
      `Aspect ratio is ${ratioText}, not 1.91:1, so large cards will crop it.`
    )
  if (i.width < 1200 || i.height < 630)
    notes.push("Aim for 1200 x 630 px so it stays sharp on high-density screens.")
  if (i.bytes && i.bytes > 5 * 1024 * 1024)
    notes.push("File is over 5 MB, which X rejects.")
  if (!notes.length)
    return { level: "pass", ratio, ratioText, detail: `${dims}. Matches 1200 x 630 (1.91:1).` }
  return {
    level: "warn",
    ratio,
    ratioText,
    detail: `${dims}. ${notes.join(" ")}`,
  }
}

const isAbsoluteHttp = (s: string) => /^https?:\/\//i.test(s.trim())

export function buildChecks(
  meta: Meta,
  image: ImageInfo | null,
  report: HtmlReport | null,
  device: SerpDevice
): CheckItem[] {
  const out: CheckItem[] = []
  const add = (id: string, level: CheckItem["level"], label: string, detail: string) =>
    out.push({ id, level, label, detail })

  const title = meta.title.trim()
  const desc = meta.description.trim()
  out.push(
    ...runChecks({
      title,
      description: desc,
      keyword: meta.keyword,
      titlePx: measureWidth(title, TITLE_FONT),
      descPx: measureWidth(desc, DESC_FONT),
      device,
    }).filter((c) => !c.id.startsWith("kw-none"))
  )

  const canonical = meta.canonical.trim()
  if (!canonical) add("canonical", "warn", "Canonical URL", "Missing. Add <link rel=\"canonical\"> to avoid duplicate-content splits.")
  else if (!isAbsoluteHttp(canonical)) add("canonical", "warn", "Canonical URL", "Should be an absolute URL starting with https://.")
  else add("canonical", "pass", "Canonical URL", canonical)

  const ogTitle = meta.ogTitle.trim()
  add("og-title", ogTitle ? "pass" : "warn", "og:title", ogTitle ? `${ogTitle.length} characters.` : "Missing. Social sites fall back to the page title.")
  const ogDesc = meta.ogDescription.trim()
  add("og-desc", ogDesc ? "pass" : "warn", "og:description", ogDesc ? `${ogDesc.length} characters.` : "Missing. Social cards may show no description.")
  const ogUrl = meta.ogUrl.trim()
  add("og-url", ogUrl ? "pass" : "warn", "og:url", ogUrl || "Missing. It tells networks which URL to treat as the page.")

  const img = meta.ogImage.trim()
  if (!img) add("og-image", "fail", "og:image", "Missing. Links will share without a preview image.")
  else if (!isAbsoluteHttp(img)) add("og-image", "warn", "og:image", "Use an absolute https:// URL; relative paths are not resolved by crawlers.")
  else if (!img.startsWith("https://")) add("og-image", "warn", "og:image", "Prefer https:// so the image is not blocked as mixed content.")
  else add("og-image", "pass", "og:image", img)

  if (image) {
    const v = judgeImage(image)
    add("og-image-size", v.level, "Image size and ratio", v.detail)
  } else if (img) {
    add("og-image-size", "info", "Image size and ratio", "Load or upload the image to check its dimensions.")
  }

  const card = meta.twitterCard.trim()
  if (!card) add("tw-card", "warn", "twitter:card", "Missing. Use summary_large_image for a wide card.")
  else if (!["summary", "summary_large_image", "app", "player"].includes(card))
    add("tw-card", "warn", "twitter:card", `"${card}" is not a known card type.`)
  else add("tw-card", "pass", "twitter:card", card)

  const robots = meta.robots.trim()
  if (/noindex/i.test(robots)) add("robots", "warn", "Robots", `"${robots}" keeps this page out of search results.`)
  else add("robots", "pass", "Robots", robots ? `"${robots}"` : "Not set, so the page is indexable.")

  add(
    "viewport",
    meta.viewport.trim() ? "pass" : "warn",
    "Viewport",
    meta.viewport.trim() || "Missing. Mobile browsers will render a zoomed-out desktop page."
  )
  add(
    "lang",
    meta.lang.trim() ? "pass" : "warn",
    "Language",
    meta.lang.trim() ? `<html lang="${meta.lang.trim()}">` : "Missing lang attribute on <html>."
  )
  if (report) {
    if (report.h1Count === 1) add("h1", "pass", "Heading", "One <h1>.")
    else if (report.h1Count === 0) add("h1", "warn", "Heading", "No <h1> found.")
    else add("h1", "info", "Heading", `${report.h1Count} <h1> elements found.`)
    if (report.titleCount > 1) add("title-dup", "warn", "Duplicate titles", `${report.titleCount} <title> tags found.`)
    if (report.descriptionCount > 1) add("desc-dup", "warn", "Duplicate descriptions", `${report.descriptionCount} description tags found.`)
  }
  return out
}

const ORDER: Record<CheckItem["level"], number> = { fail: 0, warn: 1, info: 2, pass: 3 }
export const sortChecks = (items: CheckItem[]) =>
  [...items].sort((a, b) => ORDER[a.level] - ORDER[b.level])

export const SAMPLE_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Latebro | Free tools that run in your browser</title>
  <meta name="description" content="Format JSON, build invoices, check SEO tags and more. Everything runs locally in your browser, so nothing you paste is uploaded.">
  <link rel="canonical" href="https://latebro.com/">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta property="og:title" content="Latebro - Free tools that run in your browser">
  <meta property="og:description" content="28 utility tools. No account, no uploads.">
  <meta property="og:url" content="https://latebro.com/">
  <meta property="og:site_name" content="Latebro">
  <meta property="og:image" content="https://latebro.com/og.png">
  <meta name="twitter:card" content="summary_large_image">
</head>
<body>
  <h1>Latebro</h1>
</body>
</html>
`
