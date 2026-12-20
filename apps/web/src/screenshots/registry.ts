import type { ComponentType } from "react"
import {
  HeroFrame,
  MarqueeTileFrame,
  OgFrame,
  SmallTileFrame,
} from "./store-frames"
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

export type ScreenshotAsset = {
  id: string
  name: string
  /** "extension" | "website" = 1280x800 listing shots; "tiles" = cover, promo tiles & previews. */
  group: "extension" | "website" | "tiles"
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
    id: "hero",
    name: "Listing cover",
    group: "tiles",
    width: 1280,
    height: 800,
    note: "Upload first on both stores — Chrome & Firefox",
    Component: HeroFrame,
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
  `latebro-${asset.id}-${asset.width}x${asset.height}${
    scale > 1 ? `@${scale}x` : ""
  }.png`
