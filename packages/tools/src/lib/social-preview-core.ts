import type { TPageMeta } from "@workspace/tools/types/page-bridge";
import type {
  CheckItem,
  CheckLevel,
} from "@workspace/tools/lib/seo-meta-checker-core";

export type Platform =
  | "facebook"
  | "x"
  | "linkedin"
  | "slack"
  | "discord"
  | "whatsapp";

export const PLATFORMS: { id: Platform; label: string }[] = [
  { id: "facebook", label: "Facebook" },
  { id: "x", label: "X" },
  { id: "linkedin", label: "LinkedIn" },
  { id: "slack", label: "Slack" },
  { id: "discord", label: "Discord" },
  { id: "whatsapp", label: "WhatsApp" },
];

/** A value plus the tag it came from, so the UI can explain fallbacks. */
export type Sourced = { value: string; from: string | null };

export type SocialData = {
  url: string;
  host: string;
  og: Record<string, string>;
  twitter: Record<string, string>;
  title: Sourced;
  description: Sourced;
  image: Sourced;
  imageAlt: string;
  siteName: string;
  themeColor: string;
  favicon: string;
  canonical: string;
  twitterCard: string;
};

const abs = (value: string, base: string) => {
  if (!value) return "";
  try {
    return new URL(value, base).href;
  } catch {
    return value;
  }
};

const firstOf = (
  candidates: [string, string | undefined][]
): Sourced => {
  for (const [from, v] of candidates) {
    if (v && v.trim()) return { value: v.trim(), from };
  }
  return { value: "", from: null };
};

export const extractSocial = (page: TPageMeta): SocialData => {
  const og: Record<string, string> = {};
  const twitter: Record<string, string> = {};
  const named: Record<string, string> = {};
  for (const { key, content } of page.meta) {
    const k = key.toLowerCase();
    if (k.startsWith("og:") && !(k in og)) og[k] = content;
    else if (k.startsWith("twitter:") && !(k in twitter)) twitter[k] = content;
    else if (!(k in named)) named[k] = content;
  }
  const link = (rel: string) =>
    page.links.find((l) =>
      l.rel.toLowerCase().split(/\s+/).includes(rel)
    )?.href ?? "";
  const canonical = link("canonical");
  const url = og["og:url"] || canonical || page.url;
  const image = firstOf([
    ["og:image", og["og:image"] || og["og:image:url"]],
    ["twitter:image", twitter["twitter:image"]],
  ]);
  let host = "";
  try {
    host = new URL(page.url).host;
  } catch {
    host = page.url;
  }
  return {
    url,
    host,
    og,
    twitter,
    title: firstOf([
      ["og:title", og["og:title"]],
      ["twitter:title", twitter["twitter:title"]],
      ["<title>", page.title],
    ]),
    description: firstOf([
      ["og:description", og["og:description"]],
      ["twitter:description", twitter["twitter:description"]],
      ["meta description", named["description"]],
    ]),
    image: { ...image, value: abs(image.value, page.url) },
    imageAlt: og["og:image:alt"] || twitter["twitter:image:alt"] || "",
    siteName: og["og:site_name"] || host,
    themeColor: named["theme-color"] || "",
    favicon: abs(link("icon") || link("shortcut") || "/favicon.ico", page.url),
    canonical,
    twitterCard: (twitter["twitter:card"] || "").toLowerCase(),
  };
};

export type CardLayout = "large" | "small" | "none";

export type PlatformCard = {
  platform: Platform;
  layout: CardLayout;
  title: string;
  description: string;
  showDescription: boolean;
  image: string;
  imageRatio: number;
  /** Which tags this platform actually reads (it ignores the rest). */
  reads: string;
};

/**
 * Per-platform display rules. These follow each platform's documented
 * behaviour and common observed limits; they are estimates, not the
 * platforms' own renderers.
 */
const clip = (s: string, n: number) =>
  s.length <= n ? s : `${s.slice(0, n - 1).trimEnd()}…`;

export const buildCard = (d: SocialData, platform: Platform): PlatformCard => {
  const title = d.title.value;
  const desc = d.description.value;
  const image = d.image.value;
  switch (platform) {
    case "facebook":
      return {
        platform,
        layout: image ? "large" : "none",
        title: clip(title, 88),
        description: clip(desc, 110),
        showDescription: true,
        image,
        imageRatio: 1.91,
        reads: "og:* (ignores twitter:*)",
      };
    case "x": {
      const large = d.twitterCard === "summary_large_image";
      return {
        platform,
        layout: image ? (large ? "large" : "small") : "none",
        title: clip(title, 70),
        description: clip(desc, 125),
        showDescription: !large,
        image,
        imageRatio: large ? 2 : 1,
        reads: "twitter:* first, then og:*",
      };
    }
    case "linkedin":
      return {
        platform,
        layout: image ? "large" : "none",
        title: clip(title, 70),
        description: "",
        showDescription: false,
        image,
        imageRatio: 1.91,
        reads: "og:*",
      };
    case "slack":
      return {
        platform,
        layout: image ? "small" : "none",
        title: clip(title, 90),
        description: clip(desc, 200),
        showDescription: true,
        image,
        imageRatio: 1,
        reads: "og:*, twitter:*",
      };
    case "discord":
      return {
        platform,
        layout: image
          ? d.twitterCard === "summary_large_image"
            ? "large"
            : "small"
          : "none",
        title: clip(title, 256),
        description: clip(desc, 350),
        showDescription: true,
        image,
        imageRatio: 1.91,
        reads: "og:*, theme-color",
      };
    case "whatsapp":
      return {
        platform,
        layout: image ? "small" : "none",
        title: clip(title, 70),
        description: clip(desc, 90),
        showDescription: true,
        image,
        imageRatio: 1,
        reads: "og:*",
      };
  }
};

export type ImageInfo = { width: number; height: number } | "error" | null;

const item = (
  id: string,
  level: CheckLevel,
  label: string,
  detail: string
): CheckItem => ({ id, level, label, detail });

export const socialChecks = (d: SocialData, img: ImageInfo): CheckItem[] => {
  const out: CheckItem[] = [];
  const need = (tag: string, has: boolean, why: string) =>
    out.push(
      has
        ? item(tag, "pass", tag, "Present.")
        : item(tag, "fail", `${tag} missing`, why)
    );
  need("og:title", !!d.og["og:title"], d.title.value ? `Platforms will fall back to ${d.title.from}.` : "No title found at all.");
  need("og:description", !!d.og["og:description"], d.description.value ? `Falling back to ${d.description.from}.` : "Shared links show no description.");
  need("og:image", !!(d.og["og:image"] || d.og["og:image:url"]), d.image.value ? `Falling back to ${d.image.from}.` : "Shared links show no picture.");

  const rawImage = d.og["og:image"] || d.og["og:image:url"] || "";
  if (rawImage && !/^https?:\/\//i.test(rawImage)) {
    out.push(item("img-abs", "fail", "og:image is not an absolute URL", "Crawlers do not resolve relative paths reliably. Use the full https URL."));
  } else if (/^http:\/\//i.test(rawImage)) {
    out.push(item("img-https", "warn", "og:image uses http", "Some platforms refuse non-HTTPS images."));
  }
  if (!d.og["og:url"]) out.push(item("og:url", "warn", "og:url missing", "Add it so shares of URL variants merge into one."));
  else if (d.canonical && d.og["og:url"] !== d.canonical) out.push(item("url-mismatch", "warn", "og:url differs from canonical", `${d.og["og:url"]} vs ${d.canonical}`));
  if (!d.twitterCard) out.push(item("twitter:card", "warn", "twitter:card missing", "Set summary_large_image for a big picture on X."));
  if (d.image.value && !d.imageAlt) out.push(item("alt", "info", "No og:image:alt", "Add alt text for accessibility."));

  if (img === "error") {
    out.push(item("img-load", "fail", "Image failed to load", "The URL may be wrong, blocked, or need a login that crawlers do not have."));
  } else if (img) {
    const ratio = img.width / img.height;
    if (img.width < 200 || img.height < 200) {
      out.push(item("img-size", "fail", `Image is tiny (${img.width}×${img.height})`, "Most platforms ignore images under 200×200."));
    } else if (img.width < 600 || img.height < 315) {
      out.push(item("img-size", "warn", `Image is small (${img.width}×${img.height})`, "Facebook shows a small card below 600×315. Aim for 1200×630."));
    } else {
      out.push(item("img-size", "pass", `Image size ${img.width}×${img.height}`, "Large enough for a full-width card."));
    }
    if (Math.abs(ratio - 1.91) > 0.25 && d.twitterCard === "summary_large_image") {
      out.push(item("img-ratio", "warn", `Ratio ${ratio.toFixed(2)}:1`, "Large cards are cropped to about 1.91:1 (X shows 2:1)."));
    }
  }
  return out;
};
