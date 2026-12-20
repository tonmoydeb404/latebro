/**
 * Frame colors are hardcoded (never theme tokens) so exported PNGs look
 * identical regardless of the site's light/dark mode. Values mirror the
 * light-theme tokens in packages/ui/src/styles/theme.css: Latebro's
 * "ink on paper" palette with the lime signal tile.
 */
export const palette = {
  paper: "oklch(0.965 0.012 85)",
  card: "oklch(0.985 0.008 85)",
  white: "#ffffff",
  ink: "oklch(0.2 0.025 265)",
  muted: "oklch(0.48 0.02 265)",
  faint: "oklch(0.66 0.015 265)",
  line: "oklch(0.86 0.016 85)",
  lineSoft: "oklch(0.905 0.012 85)",
  primary: "oklch(0.4 0.11 160)",
  primarySoft: "oklch(0.53 0.13 155)",
  lime: "#c6f432",
  accentWash: "oklch(0.92 0.025 130)",
  secondary: "oklch(0.93 0.015 85)",
  success: "oklch(0.53 0.13 155)",
  warning: "oklch(0.6 0.14 75)",
  info: "oklch(0.5 0.12 250)",
  /* Dark surfaces (the .dark tokens), used by the marquee tile. */
  deep: "oklch(0.175 0.02 265)",
  deepCard: "oklch(0.215 0.022 265)",
  deepLine: "oklch(1 0 0 / 11%)",
  paperOnDark: "oklch(0.95 0.01 85)",
  mutedOnDark: "oklch(0.7 0.018 265)",
} as const

/** System stacks from theme.css, hardcoded so exports need no font embedding. */
export const fontSans =
  "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"

export const fontMono =
  "ui-monospace, 'SF Mono', 'JetBrains Mono', Menlo, Consolas, monospace"
