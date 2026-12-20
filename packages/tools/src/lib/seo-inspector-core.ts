import {
  DESC_FONT,
  HtmlReport,
  STATUS_TEXT,
  TITLE_FONT,
  TITLE_LIMITS,
  analyseHtml,
  descLimits,
  lengthStatus,
  measureWidth,
  runChecks,
} from "@workspace/tools/lib/seo-meta-checker-core"
import type {
  CheckItem,
  CheckLevel,
} from "@workspace/tools/lib/seo-meta-checker-core"
import {
  ImageInfo,
  SocialData,
  extractSocial,
  socialChecks,
} from "@workspace/tools/lib/social-preview-core"
import type { TPageMeta } from "@workspace/tools/types/page-bridge"

/** Builds the same shape the extension reads from a tab, from pasted HTML. */
export const pageMetaFromHtml = (html: string): TPageMeta => {
  const doc = new DOMParser().parseFromString(html, "text/html")
  const meta: TPageMeta["meta"] = []
  for (const m of doc.querySelectorAll("meta")) {
    const key =
      m.getAttribute("property") ||
      m.getAttribute("name") ||
      m.getAttribute("http-equiv")
    if (key) meta.push({ key, content: m.getAttribute("content") ?? "" })
  }
  const links: TPageMeta["links"] = []
  for (const l of doc.querySelectorAll("link[rel][href]")) {
    links.push({
      rel: l.getAttribute("rel") ?? "",
      href: l.getAttribute("href") ?? "",
      sizes: l.getAttribute("sizes") ?? undefined,
    })
  }
  const canonical = links.find((l) =>
    l.rel.toLowerCase().split(/\s+/).includes("canonical")
  )?.href
  const ogUrl = meta.find((m) => m.key.toLowerCase() === "og:url")?.content
  return {
    url: canonical || ogUrl || "",
    title: (doc.querySelector("title")?.textContent ?? "").trim(),
    meta,
    links,
    jsonLd: [...doc.querySelectorAll('script[type="application/ld+json"]')].map(
      (s) => s.textContent ?? ""
    ),
    lang: doc.documentElement.getAttribute("lang"),
  }
}

export type TagLevel = CheckLevel | "none"

export type TagRow = {
  key: string
  value: string
  level: TagLevel
  /** Length or status hint computed from the existing core, if any. */
  hint?: string
}

export type TagGroup = { id: string; label: string; rows: TagRow[] }

const first = (page: TPageMeta, key: string) =>
  page.meta.find((m) => m.key.toLowerCase() === key)?.content.trim() ?? ""

const lengthHint = (text: string, font: string, limits = TITLE_LIMITS) => {
  const px = measureWidth(text, font)
  const s = lengthStatus(px, text.length, limits)
  return {
    level: (s === "good" ? "pass" : "warn") as CheckLevel,
    hint: `${text.length} chars, ${Math.round(px)} / ${limits.maxPx}px. ${STATUS_TEXT[s]}.`,
  }
}

const OTHER_CAP = 8

export const buildTagGroups = (
  page: TPageMeta,
  data: SocialData,
  report: HtmlReport | null
): TagGroup[] => {
  const og = data.og
  const tw = data.twitter
  const basics: TagRow[] = []

  const title = page.title.trim()
  basics.push(
    title
      ? { key: "title", value: title, ...lengthHint(title, TITLE_FONT) }
      : { key: "title", value: "", level: "fail", hint: "Missing." }
  )
  const desc = first(page, "description")
  basics.push(
    desc
      ? {
          key: "description",
          value: desc,
          ...lengthHint(desc, DESC_FONT, descLimits("desktop")),
        }
      : { key: "description", value: "", level: "warn", hint: "Missing." }
  )
  basics.push({
    key: "canonical",
    value: data.canonical,
    level: data.canonical ? "pass" : "warn",
    hint: data.canonical ? undefined : "Missing.",
  })
  const robots = first(page, "robots")
  basics.push({
    key: "robots",
    value: robots,
    level: /noindex/i.test(robots) ? "warn" : robots ? "pass" : "none",
    hint: /noindex/i.test(robots)
      ? "Tells search engines not to index this page."
      : undefined,
  })
  const viewport = first(page, "viewport")
  basics.push({
    key: "viewport",
    value: viewport,
    level: viewport ? "pass" : "warn",
    hint: viewport ? undefined : "Missing.",
  })
  basics.push({
    key: "html lang",
    value: page.lang ?? "",
    level: page.lang ? "pass" : "info",
    hint: page.lang ? undefined : "Not set.",
  })
  if (report) {
    if (report.h1Count !== 1) {
      basics.push({
        key: "h1",
        value: String(report.h1Count),
        level: report.h1Count === 0 ? "warn" : "info",
        hint: report.h1Count === 0 ? "No <h1> found." : "More than one <h1>.",
      })
    }
    if (report.titleCount > 1) {
      basics.push({
        key: "title tags",
        value: String(report.titleCount),
        level: "warn",
        hint: "More than one <title>.",
      })
    }
    if (report.descriptionCount > 1) {
      basics.push({
        key: "description tags",
        value: String(report.descriptionCount),
        level: "warn",
        hint: "Google uses only one.",
      })
    }
  }

  const expected = (
    src: Record<string, string>,
    keys: [string, CheckLevel][]
  ): TagRow[] => {
    const rows: TagRow[] = keys.map(([key, missing]) => ({
      key,
      value: src[key] ?? "",
      level: src[key] ? "pass" : missing,
      hint: src[key] ? undefined : "Missing.",
    }))
    const known = new Set(keys.map(([k]) => k))
    for (const [k, v] of Object.entries(src)) {
      if (!known.has(k)) rows.push({ key: k, value: v, level: "none" })
    }
    return rows
  }

  const groups: TagGroup[] = [
    { id: "basics", label: "Basics", rows: basics },
    {
      id: "og",
      label: "Open Graph",
      rows: expected(og, [
        ["og:title", "fail"],
        ["og:description", "fail"],
        ["og:image", "fail"],
        ["og:url", "info"],
        ["og:type", "info"],
      ]),
    },
    {
      id: "twitter",
      label: "X / Twitter",
      rows: expected(tw, [
        ["twitter:card", "warn"],
        ["twitter:title", "info"],
        ["twitter:description", "info"],
        ["twitter:image", "info"],
      ]),
    },
  ]

  const used = new Set(["description", "robots", "viewport"])
  const other = page.meta.filter((m) => {
    const k = m.key.toLowerCase()
    return !k.startsWith("og:") && !k.startsWith("twitter:") && !used.has(k)
  })
  const seen = new Set<string>()
  const rows: TagRow[] = []
  for (const m of other) {
    const k = m.key.toLowerCase()
    if (seen.has(k)) continue
    seen.add(k)
    rows.push({ key: k, value: m.content, level: "none" })
  }
  if (page.jsonLd.length > 0) {
    rows.push({
      key: "json-ld",
      value: `${page.jsonLd.length} block${page.jsonLd.length === 1 ? "" : "s"}`,
      level: "none",
    })
  }
  if (rows.length > 0) {
    const shown = rows.slice(0, OTHER_CAP)
    if (rows.length > OTHER_CAP) {
      shown.push({
        key: "more",
        value: `${rows.length - OTHER_CAP} more not shown`,
        level: "none",
      })
    }
    groups.push({ id: "other", label: "Other tags", rows: shown })
  }
  return groups
}

const ORDER: CheckLevel[] = ["fail", "warn", "info", "pass"]

// Ids that socialChecks already reports with better detail.
const COVERED = new Set([
  "og:title",
  "og:description",
  "og:image",
  "og:url",
  "twitter:card",
])

/** All existing checks in one list, worst first. Nothing new is invented. */
export const buildChecks = (
  page: TPageMeta,
  data: SocialData,
  report: HtmlReport | null,
  img: ImageInfo
): CheckItem[] => {
  const title = page.title.trim()
  const description = first(page, "description")
  const titlePx = measureWidth(title, TITLE_FONT)
  const descPx = measureWidth(description, DESC_FONT)
  const all: CheckItem[] = [
    ...runChecks({
      title,
      description,
      keyword: "",
      titlePx,
      descPx,
      device: "desktop",
    }).filter((c) => c.id !== "kw-none"),
    ...(report
      ? report.issues.filter(
          (c) => c.id !== "title" && c.id !== "desc" && !COVERED.has(c.id)
        )
      : []),
    // The probe has no cookies or referrer, so a failed load is a guess.
    ...socialChecks(data, img).map((c) =>
      c.id === "img-load" ? { ...c, level: "warn" as const } : c
    ),
  ]
  // Stable order within a level.
  return all
    .map((c, i) => ({ c, i }))
    .sort(
      (a, b) => ORDER.indexOf(a.c.level) - ORDER.indexOf(b.c.level) || a.i - b.i
    )
    .map(({ c }) => c)
}

export type Inspection = {
  page: TPageMeta
  data: SocialData
  report: HtmlReport | null
}

export const inspect = (page: TPageMeta, html: string | null): Inspection => ({
  page,
  data: extractSocial(page),
  report: html ? analyseHtml(html) : null,
})
