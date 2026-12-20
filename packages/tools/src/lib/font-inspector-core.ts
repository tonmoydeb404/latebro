import type { TFontScan, TFontUse } from "@workspace/tools/types/page-bridge";

export type FontGroup = {
  family: string;
  kind: TFontUse["kind"];
  chars: number;
  /** Weights with the characters drawn at each, most used first. */
  weights: { weight: string; chars: number }[];
  styles: string[];
  sizes: { px: number; chars: number }[];
  lineHeights: string[];
  stack: string[];
  sample: string;
  files: { url: string; ext: string }[];
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

const bump = <T extends string | number>(
  m: Map<T, number>,
  k: T,
  n: number
) => m.set(k, (m.get(k) ?? 0) + n);

const top = <T extends string | number>(m: Map<T, number>) =>
  [...m].sort((a, b) => b[1] - a[1]);

export const WEIGHT_NAMES: Record<string, string> = {
  "100": "Thin",
  "200": "ExtraLight",
  "300": "Light",
  "400": "Regular",
  "500": "Medium",
  "600": "SemiBold",
  "700": "Bold",
  "800": "ExtraBold",
  "900": "Black",
};

export const analyzeFonts = (scan: TFontScan) => {
  const groups = new Map<string, FontGroup & { _w: Map<string, number>; _s: Map<number, number>; _l: Set<string>; _st: Set<string>; _best: number }>();
  for (const u of scan.uses) {
    const key = u.rendered.toLowerCase();
    const g =
      groups.get(key) ??
      {
        family: u.rendered,
        kind: u.kind,
        chars: 0,
        weights: [],
        styles: [],
        sizes: [],
        lineHeights: [],
        stack: u.stack,
        sample: u.sample,
        files: [],
        _w: new Map<string, number>(),
        _s: new Map<number, number>(),
        _l: new Set<string>(),
        _st: new Set<string>(),
        _best: 0,
      };
    g.chars += u.chars;
    bump(g._w, u.weight, u.chars);
    bump(g._s, u.size, u.chars);
    g._l.add(u.lineHeight);
    g._st.add(u.style);
    if (u.chars > g._best) {
      g._best = u.chars;
      g.sample = u.sample;
      g.stack = u.stack;
    }
    groups.set(key, g);
  }

  const fileFor = (family: string) => {
    const f = norm(family);
    if (f.length < 3) return [];
    return scan.files.filter((file) => {
      let name = file.url.split("?")[0] ?? "";
      try {
        name = decodeURIComponent(name);
      } catch {
        /* keep raw */
      }
      return norm(name.split("/").pop() ?? "").includes(f);
    });
  };

  const list: FontGroup[] = [...groups.values()]
    .map((g) => ({
      family: g.family,
      kind: g.kind,
      chars: g.chars,
      weights: top(g._w).map(([weight, chars]) => ({ weight, chars })),
      styles: [...g._st],
      sizes: top(g._s)
        .map(([px, chars]) => ({ px, chars }))
        .sort((a, b) => a.px - b.px),
      lineHeights: [...g._l],
      stack: g.stack,
      sample: g.sample,
      files: g.kind === "web" ? fileFor(g.family) : [],
    }))
    .sort((a, b) => b.chars - a.chars);

  const matched = new Set(list.flatMap((g) => g.files.map((f) => f.url)));
  return {
    groups: list,
    unmatchedFiles: scan.files.filter((f) => !matched.has(f.url)),
    providers: [
      ...new Map(scan.providers.map((p) => [p.href, p])).values(),
    ],
    totalChars: list.reduce((n, g) => n + g.chars, 0),
  };
};

/** Google Fonts families named in a css/css2 URL. */
export const googleFamilies = (href: string): string[] => {
  try {
    return new URL(href).searchParams
      .getAll("family")
      .map((f) => f.split(":")[0]!.replace(/\+/g, " "));
  } catch {
    return [];
  }
};

export const groupToCss = (g: FontGroup) =>
  `font-family: ${g.stack.map((f) => (/\s/.test(f) ? `"${f}"` : f)).join(", ")};`;

export const fileName = (url: string) => {
  try {
    return decodeURIComponent(new URL(url).pathname.split("/").pop() ?? url);
  } catch {
    return url;
  }
};
