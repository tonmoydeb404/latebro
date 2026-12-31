import type { ComponentType } from "react"
import { MarqueeTileFrame, OgFrame, SmallTileFrame } from "./store-frames"
import {
  ColorPickerFrame,
  FontFinderFrame,
  FormattersFrame,
  JwtFrame,
  OgPreviewFrame,
  PageScreenshotFrame,
  PopupFrame,
  SpreadsheetsFrame,
} from "./feature-frames"
import { HeroFrame } from "./cover-frame"
import { makeLogoFrame } from "./logo"

export type ScreenshotAsset = {
  id: string
  name: string
  /**
   * "icons" = brand mark PNGs at fixed sizes (exported at 1x, transparent);
   * "extension" | "website" = 1280x800 listing shots; "tiles" = cover, promo
   * tiles & previews.
   */
  group: "icons" | "extension" | "website" | "tiles"
  width: number
  height: number
  note: string
  Component: ComponentType
}

/**
 * Store-ready promo assets, at the exact sizes the uploaders expect:
 * - Chrome Web Store: 1–5 screenshots at 1280x800 (16:10, square corners,
 *   full bleed), plus the optional small (440x280) and marquee (1400x560)
 *   promo tiles.
 * - Firefox Add-ons: screenshots at 1280x800, Mozilla's recommended size.
 * - The website: the Open Graph image at 1200x630.
 *
 * The extension section is its own story: the popup plus the tools that read
 * the page. There are nine screenshot-size assets in total because Chrome
 * caps a listing at five — mix and match.
 */
export const SCREENSHOT_ASSETS: ScreenshotAsset[] = [
  {
    id: "logo-16",
    name: "16×16",
    group: "icons",
    width: 16,
    height: 16,
    note: "Favicon, toolbar",
    Component: makeLogoFrame(16),
  },
  {
    id: "logo-32",
    name: "32×32",
    group: "icons",
    width: 32,
    height: 32,
    note: "Toolbar, manifest icon",
    Component: makeLogoFrame(32),
  },
  {
    id: "logo-48",
    name: "48×48",
    group: "icons",
    width: 48,
    height: 48,
    note: "Manifest icon, extensions page",
    Component: makeLogoFrame(48),
  },
  {
    id: "logo-64",
    name: "64×64",
    group: "icons",
    width: 64,
    height: 64,
    note: "Manifest icon (Firefox)",
    Component: makeLogoFrame(64),
  },
  {
    id: "logo-96",
    name: "96×96",
    group: "icons",
    width: 96,
    height: 96,
    note: "Firefox Add-ons list icon",
    Component: makeLogoFrame(96),
  },
  {
    id: "logo-128",
    name: "128×128",
    group: "icons",
    width: 128,
    height: 128,
    note: "Store icon upload (Chrome & Firefox)",
    Component: makeLogoFrame(128),
  },
  {
    id: "logo-256",
    name: "256×256",
    group: "icons",
    width: 256,
    height: 256,
    note: "Social avatar, marketplace",
    Component: makeLogoFrame(256),
  },
  {
    id: "logo-512",
    name: "512×512",
    group: "icons",
    width: 512,
    height: 512,
    note: "Master, README",
    Component: makeLogoFrame(512),
  },
  {
    id: "hero",
    name: "Listing cover",
    group: "extension",
    width: 1280,
    height: 800,
    note: "Upload first on both stores — Chrome & Firefox",
    Component: HeroFrame,
  },
  {
    id: "ext-popup",
    name: "Popup",
    group: "extension",
    width: 1280,
    height: 800,
    note: "The extension popup tour",
    Component: PopupFrame,
  },
  {
    id: "ext-color-picker",
    name: "Color Picker",
    group: "extension",
    width: 1280,
    height: 800,
    note: "Pick a pixel, get the palette & contrast",
    Component: ColorPickerFrame,
  },
  {
    id: "ext-font-finder",
    name: "Font Finder",
    group: "extension",
    width: 1280,
    height: 800,
    note: "Resolved font, stack, size & weight",
    Component: FontFinderFrame,
  },
  {
    id: "ext-page-screenshot",
    name: "Page Screenshot",
    group: "extension",
    width: 1280,
    height: 800,
    note: "Full-page capture as one PNG",
    Component: PageScreenshotFrame,
  },
  {
    id: "ext-og-preview",
    name: "Open Graph Preview",
    group: "extension",
    width: 1280,
    height: 800,
    note: "The share card, checked in the popup",
    Component: OgPreviewFrame,
  },
  {
    id: "web-formatters",
    name: "Formatters",
    group: "website",
    width: 1280,
    height: 800,
    note: "Website — JSON/YAML editor & cURL converter",
    Component: FormattersFrame,
  },
  {
    id: "web-jwt",
    name: "JWT decoder",
    group: "website",
    width: 1280,
    height: 800,
    note: "Website — token segments & claims table",
    Component: JwtFrame,
  },
  {
    id: "web-spreadsheets",
    name: "Spreadsheets",
    group: "website",
    width: 1280,
    height: 800,
    note: "Website — CSV & Excel viewers",
    Component: SpreadsheetsFrame,
  },
  {
    id: "small-tile",
    name: "Small promo tile",
    group: "tiles",
    width: 440,
    height: 280,
    note: "Chrome only — search results & category pages",
    Component: SmallTileFrame,
  },
  {
    id: "marquee",
    name: "Marquee promo tile",
    group: "tiles",
    width: 1400,
    height: 560,
    note: "Chrome only — featured banner (5:2)",
    Component: MarqueeTileFrame,
  },
  {
    id: "og",
    name: "Open Graph image",
    group: "tiles",
    width: 1200,
    height: 630,
    note: "Website link previews — save as apps/web/public/og.png",
    Component: OgFrame,
  },
]

export const assetFilename = (asset: ScreenshotAsset, scale: number) =>
  asset.group === "icons"
    ? `${asset.id.replace("logo", "latebro-logo")}.png`
    : `latebro-${asset.id}-${asset.width}x${asset.height}${
        scale > 1 ? `@${scale}x` : ""
      }.png`
