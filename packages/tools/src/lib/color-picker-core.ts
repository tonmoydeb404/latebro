import { colord, extend } from "colord";
import a11y from "colord/plugins/a11y";
import mixPlugin from "colord/plugins/mix";
import namesPlugin from "colord/plugins/names";

extend([a11y, mixPlugin, namesPlugin]);

export type ColorFormat = "hex" | "rgb" | "hsl";
export const COLOR_FORMATS: ColorFormat[] = ["hex", "rgb", "hsl"];

export const formatColor = (hex: string, format: ColorFormat): string => {
  const c = colord(hex);
  if (format === "rgb") return c.toRgbString();
  if (format === "hsl") return c.toHslString();
  return c.toHex();
};

export const colorName = (hex: string): string | null => {
  const n = colord(hex).toName({ closest: false });
  return n ?? null;
};

export type Contrast = { ratio: number; aa: boolean; aaa: boolean };
export const contrastWith = (hex: string, against: string): Contrast => {
  const ratio = colord(hex).contrast(against);
  return { ratio: Math.round(ratio * 100) / 100, aa: ratio >= 4.5, aaa: ratio >= 7 };
};

/** Readable text color (black or white) for a swatch. */
export const textOn = (hex: string) => (colord(hex).isDark() ? "#ffffff" : "#000000");

/** Tint→shade steps around a hex, lightest first, the color itself in the middle. */
export type RampStep = { hex: string; label: string };

export const colorRamp = (hex: string): RampStep[] => {
  const c = colord(hex);
  // LAB-space mixes toward white and black: perceptually even steps that stay
  // distinct for light and dark picks alike.
  const tint = (pct: number) => ({
    hex: c.mix("#fff", pct / 100).toHex(),
    label: `Tint ${pct}%`,
  });
  const shade = (pct: number) => ({
    hex: c.mix("#000", pct / 100).toHex(),
    label: `Shade ${pct}%`,
  });
  const base = { hex: c.toHex(), label: "Base color" };
  return [tint(75), tint(50), tint(25), base, shade(25), shade(50), shade(75)];
};

export type ColorUse = "text" | "background" | "border" | "svg";

/** Raw tally from the page collector: CSS color string -> uses and counts. */
export type RawPageColor = { css: string; use: ColorUse; count: number };

export type PageColor = {
  hex: string;
  count: number;
  uses: Partial<Record<ColorUse, number>>;
};

/** Merge raw computed colors by hex (alpha under 1 is dropped when fully transparent). */
export const mergePageColors = (raw: RawPageColor[]): PageColor[] => {
  const map = new Map<string, PageColor>();
  for (const r of raw) {
    const c = colord(r.css);
    if (!c.isValid() || c.alpha() === 0) continue;
    const hex = c.alpha(1).toHex();
    const entry = map.get(hex) ?? { hex, count: 0, uses: {} };
    entry.count += r.count;
    entry.uses[r.use] = (entry.uses[r.use] ?? 0) + r.count;
    map.set(hex, entry);
  }
  return [...map.values()].sort((a, b) => b.count - a.count);
};

export type PickedColor = { hex: string; at: number; url?: string };
export const COLOR_HISTORY_KEY = "latebro:colors";
export const COLOR_HISTORY_MAX = 40;

export const addToHistory = (list: PickedColor[], next: PickedColor) =>
  [next, ...list.filter((c) => c.hex !== next.hex)].slice(0, COLOR_HISTORY_MAX);
