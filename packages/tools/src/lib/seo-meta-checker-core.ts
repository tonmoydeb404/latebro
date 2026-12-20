/**
 * Pixel measurement assumptions (Google changes these without notice, so they
 * are guidance, not guarantees):
 * - Desktop result title: 20px Arial/Roboto, cut off at roughly 580-600px.
 *   We use 580px (the conservative end).
 * - Description: 14px Arial/Roboto, roughly 920px total on desktop (about two
 *   lines of ~460px) and roughly 680px total on mobile.
 * - Mobile titles use the same 20px font; we reuse the 580px title budget.
 * Widths are measured with canvas measureText, so they depend on the fonts
 * installed on this device. If Arial is missing the browser falls back to a
 * similar sans-serif, which is usually within a few percent.
 */
export const SERP_FONT_FAMILY = 'Arial, Roboto, "Helvetica Neue", sans-serif';
export const TITLE_FONT = `20px ${SERP_FONT_FAMILY}`;
export const DESC_FONT = `14px ${SERP_FONT_FAMILY}`;

export type SerpDevice = "desktop" | "mobile";

export type Limits = {
  minPx: number;
  maxPx: number;
  minChars: number;
  maxChars: number;
};

export const TITLE_LIMITS: Limits = { minPx: 250, maxPx: 580, minChars: 30, maxChars: 60 };
export const descLimits = (device: SerpDevice): Limits => ({
  minPx: 400,
  maxPx: device === "desktop" ? 920 : 680,
  minChars: 70,
  maxChars: device === "desktop" ? 160 : 120,
});

let ctx: CanvasRenderingContext2D | null | undefined;
const getCtx = () => {
  if (ctx === undefined) {
    try {
      ctx = document.createElement("canvas").getContext("2d");
    } catch {
      ctx = null;
    }
  }
  return ctx;
};

/** Width in CSS pixels of `text` in `font`. Falls back to an estimate. */
export const measureWidth = (text: string, font: string): number => {
  const c = getCtx();
  if (!c) {
    const size = parseFloat(font) || 16;
    return text.length * size * 0.5;
  }
  c.font = font;
  return c.measureText(text).width;
};

/** Shortens text with an ellipsis so it fits in `maxPx`. */
export const truncateToWidth = (text: string, font: string, maxPx: number): { text: string; truncated: boolean } => {
  const t = text.trim();
  if (measureWidth(t, font) <= maxPx) return { text: t, truncated: false };
  let lo = 0;
  let hi = t.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (measureWidth(t.slice(0, mid).trimEnd() + "…", font) <= maxPx) lo = mid;
    else hi = mid - 1;
  }
  return { text: t.slice(0, lo).trimEnd() + "…", truncated: true };
};

export type LengthStatus = "empty" | "short" | "good" | "long";

export const lengthStatus = (px: number, chars: number, limits: Limits): LengthStatus => {
  if (chars === 0) return "empty";
  if (px > limits.maxPx) return "long";
  if (px < limits.minPx) return "short";
  return "good";
};

export const STATUS_TEXT: Record<LengthStatus, string> = {
  empty: "Empty",
  short: "Too short",
  good: "Good length",
  long: "Too long (will be cut off)",
};

/** "example.com › blog › post" the way Google shows the URL line. */
export const breadcrumbFromUrl = (raw: string): { host: string; crumbs: string[]; valid: boolean } => {
  const text = raw.trim();
  if (!text) return { host: "example.com", crumbs: [], valid: true };
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`);
    const crumbs = url.pathname
      .split("/")
      .filter(Boolean)
      .map((s) => {
        try {
          return decodeURIComponent(s);
        } catch {
          return s;
        }
      });
    return { host: `${url.protocol}//${url.host}`, crumbs, valid: true };
  } catch {
    return { host: text, crumbs: [], valid: false };
  }
};

/* ------------------------------ checklist ------------------------------ */

export type CheckLevel = "pass" | "warn" | "fail" | "info";
export type CheckItem = { id: string; level: CheckLevel; label: string; detail: string };

const SEPARATORS = /[|–—·•:]| - /;
const WORD_RE = /[\p{L}\p{N}']+/gu;
const STOP = new Set(["the", "and", "for", "with", "you", "your", "are", "that", "this", "from", "have", "has", "not", "but"]);

const words = (s: string) => (s.toLowerCase().match(WORD_RE) ?? []).filter((w) => w.length > 3 && !STOP.has(w));

const repeated = (s: string, minCount: number) => {
  const counts = new Map<string, number>();
  for (const w of words(s)) counts.set(w, (counts.get(w) ?? 0) + 1);
  return [...counts].filter(([, n]) => n >= minCount).map(([w]) => w);
};

const isAllCaps = (s: string) => {
  const letters = s.replace(/[^\p{L}]/gu, "");
  return letters.length >= 4 && letters === letters.toUpperCase() && letters !== letters.toLowerCase();
};

const capsWords = (s: string) =>
  (s.match(/\b[\p{Lu}]{4,}\b/gu) ?? []).length;

export type CheckInput = {
  title: string;
  description: string;
  keyword: string;
  titlePx: number;
  descPx: number;
  device: SerpDevice;
};

export const runChecks = (i: CheckInput): CheckItem[] => {
  const out: CheckItem[] = [];
  const title = i.title.trim();
  const desc = i.description.trim();
  const kw = i.keyword.trim().toLowerCase();
  const add = (id: string, level: CheckLevel, label: string, detail: string) =>
    out.push({ id, level, label, detail });

  // Missing
  if (!title) add("title-missing", "fail", "Title tag", "Missing. Every page needs a unique title.");
  else {
    const s = lengthStatus(i.titlePx, title.length, TITLE_LIMITS);
    add(
      "title-length",
      s === "good" ? "pass" : "warn",
      "Title length",
      `${title.length} characters, ${Math.round(i.titlePx)}px. ${STATUS_TEXT[s]} (aim for about ${TITLE_LIMITS.maxChars} characters or under ${TITLE_LIMITS.maxPx}px).`
    );
  }
  if (!desc) add("desc-missing", "warn", "Meta description", "Missing. Google may write its own snippet from the page.");
  else {
    const limits = descLimits(i.device);
    const s = lengthStatus(i.descPx, desc.length, limits);
    add(
      "desc-length",
      s === "good" ? "pass" : "warn",
      "Description length",
      `${desc.length} characters, ${Math.round(i.descPx)}px. ${STATUS_TEXT[s]} (under ${limits.maxPx}px on ${i.device}).`
    );
  }
  if (title && desc) {
    if (title.toLowerCase() === desc.toLowerCase()) {
      add("duplicate", "fail", "Title vs description", "They are identical. Use the description to add new information.");
    } else {
      add("duplicate", "pass", "Title vs description", "They are different.");
    }
  }

  // Keyword
  if (kw) {
    if (title) {
      const idx = title.toLowerCase().indexOf(kw);
      add("kw-title", idx >= 0 ? "pass" : "warn", "Keyword in title", idx >= 0 ? `Found "${i.keyword.trim()}".` : `"${i.keyword.trim()}" is not in the title.`);
      if (idx >= 0) {
        const early = idx <= 20;
        add("kw-start", early ? "pass" : "info", "Keyword near the start", early ? "It appears in the first ~20 characters." : "Placing it earlier in the title can help it stand out.");
      }
    }
    if (desc) {
      const found = desc.toLowerCase().includes(kw);
      add("kw-desc", found ? "pass" : "warn", "Keyword in description", found ? "Found. Google bolds matching terms." : `"${i.keyword.trim()}" is not in the description.`);
    }
  } else {
    add("kw-none", "info", "Focus keyword", "Add a focus keyword to check keyword placement.");
  }

  // Style
  if (title) {
    if (isAllCaps(title)) add("title-caps", "warn", "All caps title", "Entire title is uppercase, which reads as shouting and wastes width.");
    else if (capsWords(title) >= 3) add("title-caps", "info", "Many capitalised words", "Several words are fully uppercase.");
    const rep = repeated(title, 2);
    if (rep.length) add("title-repeat", "warn", "Repeated words in title", `Repeated: ${rep.join(", ")}. Could look like keyword stuffing.`);
    if (SEPARATORS.test(title)) add("title-sep", "pass", "Separator", "Uses a separator (e.g. | or -) to split topic and brand.");
    else add("title-sep", "info", "Separator", "No separator found. Consider 'Topic | Brand' if you want your brand in the title.");
  }
  if (desc) {
    const rep = repeated(desc, 3);
    if (rep.length) add("desc-repeat", "warn", "Repeated words in description", `Repeated 3+ times: ${rep.join(", ")}.`);
    if (isAllCaps(desc)) add("desc-caps", "warn", "All caps description", "Entire description is uppercase.");
  }
  return out;
};

/* ----------------------------- HTML analysis ---------------------------- */

export type HtmlReport = {
  title: string;
  description: string;
  canonical: string;
  robots: string;
  viewport: string;
  lang: string;
  h1Count: number;
  titleCount: number;
  descriptionCount: number;
  og: Record<string, string>;
  twitter: Record<string, string>;
  issues: CheckItem[];
};

const meta = (doc: Document, attr: "name" | "property", key: string): string[] =>
  [...doc.querySelectorAll(`meta[${attr}]`)]
    .filter((m) => m.getAttribute(attr)?.toLowerCase() === key)
    .map((m) => (m.getAttribute("content") ?? "").trim());

/** Parses pasted page source locally. DOMParser never runs scripts or loads resources. */
export const analyseHtml = (html: string): HtmlReport => {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const titles = [...doc.querySelectorAll("title")];
  const descs = meta(doc, "name", "description");
  const og: Record<string, string> = {};
  const twitter: Record<string, string> = {};
  for (const m of doc.querySelectorAll("meta")) {
    const content = (m.getAttribute("content") ?? "").trim();
    const prop = (m.getAttribute("property") ?? "").toLowerCase();
    const name = (m.getAttribute("name") ?? "").toLowerCase();
    if (prop.startsWith("og:") && !(prop in og)) og[prop] = content;
    if (name.startsWith("twitter:") && !(name in twitter)) twitter[name] = content;
    if (prop.startsWith("twitter:") && !(prop in twitter)) twitter[prop] = content;
  }
  const canonical = doc.querySelector('link[rel~="canonical" i]')?.getAttribute("href")?.trim() ?? "";
  const robots = meta(doc, "name", "robots")[0] ?? "";
  const viewport = meta(doc, "name", "viewport")[0] ?? "";
  const lang = doc.documentElement.getAttribute("lang") ?? "";
  const title = (titles[0]?.textContent ?? "").trim();
  const description = descs[0] ?? "";

  const issues: CheckItem[] = [];
  const add = (id: string, level: CheckLevel, label: string, detail: string) => issues.push({ id, level, label, detail });

  if (!title) add("title", "fail", "title", "Missing <title>.");
  else {
    const px = measureWidth(title, TITLE_FONT);
    const s = lengthStatus(px, title.length, TITLE_LIMITS);
    if (s !== "good") add("title", "warn", "title", `${STATUS_TEXT[s]} (${title.length} characters, ${Math.round(px)}px).`);
  }
  if (titles.length > 1) add("title-dup", "warn", "title", `${titles.length} <title> elements found.`);
  if (!description) add("desc", "fail", "meta description", "Missing.");
  else {
    const px = measureWidth(description, DESC_FONT);
    const s = lengthStatus(px, description.length, descLimits("desktop"));
    if (s !== "good") add("desc", "warn", "meta description", `${STATUS_TEXT[s]} (${description.length} characters, ${Math.round(px)}px).`);
  }
  if (descs.length > 1) add("desc-dup", "warn", "meta description", `${descs.length} description tags found; Google uses only one.`);
  if (!canonical) add("canonical", "warn", "canonical", "Missing <link rel=\"canonical\">.");
  if (/noindex/i.test(robots)) add("robots", "warn", "robots", `"${robots}" tells search engines not to index this page.`);
  if (!viewport) add("viewport", "warn", "viewport", "Missing viewport meta tag (needed for mobile-friendly pages).");
  if (!lang) add("lang", "info", "html lang", "No lang attribute on <html>.");
  const h1Count = doc.querySelectorAll("h1").length;
  if (h1Count === 0) add("h1", "warn", "h1", "No <h1> found.");
  else if (h1Count > 1) add("h1", "info", "h1", `${h1Count} <h1> elements found.`);

  for (const k of ["og:title", "og:description", "og:image", "og:url", "og:type"]) {
    if (!og[k]) add(k, k === "og:type" || k === "og:url" ? "info" : "warn", k, "Missing.");
  }
  if (!twitter["twitter:card"]) add("twitter:card", "warn", "twitter:card", "Missing (e.g. summary_large_image).");
  if (twitter["twitter:card"] && !twitter["twitter:image"] && !og["og:image"]) {
    add("twitter:image", "warn", "twitter:image", "No image for the Twitter/X card.");
  }

  return {
    title, description, canonical, robots, viewport, lang, h1Count,
    titleCount: titles.length, descriptionCount: descs.length, og, twitter, issues,
  };
};
