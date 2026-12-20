import type { TFontScan, TFontUse } from "@workspace/tools/types/page-bridge"

/**
 * Page-side font detection. Runs inside injected scripts only (needs the DOM).
 * Method: walk the font-family stack and pick the first family that is a
 * generic keyword, a loaded web font (document.fonts), or installed on the
 * system (canvas width differs from the generic fallbacks).
 * Estimate, not the browser's own answer (that needs the debugger permission).
 */

const GENERICS = new Set([
  "serif", "sans-serif", "monospace", "cursive", "fantasy", "system-ui",
  "ui-serif", "ui-sans-serif", "ui-monospace", "ui-rounded", "emoji", "math", "fangsong",
])

export const parseStack = (css: string): string[] =>
  css
    .split(/,(?=(?:[^"']*["'][^"']*["'])*[^"']*$)/)
    .map((f) => f.trim().replace(/^["']|["']$/g, ""))
    .filter(Boolean)

const ctx = document.createElement("canvas").getContext("2d")!
const BASES = ["monospace", "serif", "sans-serif"]
const TEST = "mmmmmmmmmmlliWW@#0123 中文"
const baseWidth = new Map<string, number>()
const availCache = new Map<string, boolean>()

const width = (font: string) => {
  ctx.font = font
  return ctx.measureText(TEST).width
}

const isInstalled = (family: string) => {
  const hit = availCache.get(family)
  if (hit !== undefined) return hit
  const ok = BASES.some((b) => {
    if (!baseWidth.has(b)) baseWidth.set(b, width(`72px ${b}`))
    return width(`72px "${family}", ${b}`) !== baseWidth.get(b)
  })
  availCache.set(family, ok)
  return ok
}

const loadedFamilies = () => {
  const set = new Set<string>()
  document.fonts.forEach((f) => {
    if (f.status === "loaded") set.add(f.family.replace(/^["']|["']$/g, "").toLowerCase())
  })
  return set
}

export const detectRendered = (
  stack: string[],
  loaded: Set<string> = loadedFamilies()
): { rendered: string; kind: TFontUse["kind"] } => {
  for (const fam of stack) {
    if (GENERICS.has(fam.toLowerCase())) return { rendered: fam, kind: "generic" }
    if (loaded.has(fam.toLowerCase())) return { rendered: fam, kind: "web" }
    if (isInstalled(fam)) return { rendered: fam, kind: "system" }
  }
  return { rendered: stack[stack.length - 1] ?? "serif", kind: "generic" }
}

const SKIP = /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|HEAD|TITLE|META|LINK)$/

export const scanFonts = (): TFontScan => {
  const loaded = loadedFamilies()
  const byEl = new Map<Element, TFontUse | null>()
  const agg = new Map<string, TFontUse>()

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  let n = 0
  while (walker.nextNode() && n++ < 20000) {
    const text = (walker.currentNode.textContent ?? "").trim()
    const el = walker.currentNode.parentElement
    if (!text || !el || SKIP.test(el.tagName)) continue
    let use = byEl.get(el)
    if (use === undefined) {
      const cs = getComputedStyle(el)
      if (cs.display === "none" || cs.visibility === "hidden") {
        use = null
      } else {
        const stack = parseStack(cs.fontFamily)
        const r = detectRendered(stack, loaded)
        use = {
          stack,
          rendered: r.rendered,
          kind: r.kind,
          size: Math.round(parseFloat(cs.fontSize) * 10) / 10,
          weight: cs.fontWeight,
          style: cs.fontStyle,
          lineHeight: cs.lineHeight,
          letterSpacing: cs.letterSpacing,
          chars: 0,
          sample: "",
        }
      }
      byEl.set(el, use)
    }
    if (!use) continue
    const key = [use.rendered, use.size, use.weight, use.style, use.lineHeight, use.letterSpacing].join("|")
    const row = agg.get(key) ?? { ...use, chars: 0, sample: text.slice(0, 60) }
    row.chars += text.length
    agg.set(key, row)
  }

  const faces: TFontScan["faces"] = []
  document.fonts.forEach((f) =>
    faces.push({
      family: f.family.replace(/^["']|["']$/g, ""),
      weight: f.weight,
      style: f.style,
      status: f.status,
    })
  )

  const files = performance
    .getEntriesByType("resource")
    .map((e) => e.name)
    .filter((u) => /\.(woff2?|ttf|otf|eot)(\?|#|$)/i.test(u))
    .map((u) => ({ url: u, ext: /\.(woff2?|ttf|otf|eot)/i.exec(u)![1]!.toLowerCase() }))

  const providers: TFontScan["providers"] = []
  document.querySelectorAll<HTMLLinkElement>("link[href]").forEach((l) => {
    const href = l.href
    if (/fonts\.googleapis\.com/.test(href)) providers.push({ name: "Google Fonts", href })
    else if (/use\.typekit\.net|fonts\.adobe\.com/.test(href)) providers.push({ name: "Adobe Fonts", href })
    else if (/fonts\.bunny\.net/.test(href)) providers.push({ name: "Bunny Fonts", href })
    else if (/cloud\.typography\.com|fast\.fonts\.net|fonts\.com/.test(href)) providers.push({ name: "Hosted font service", href })
  })

  return {
    url: location.href,
    uses: [...agg.values()].sort((a, b) => b.chars - a.chars).slice(0, 400),
    faces,
    files,
    providers,
  }
}
