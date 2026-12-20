---
name: Latebro Popup
description: A rack of paint chips on white card stock; each tool is one hue in three graded bands.
colors:
  card-stock: "oklch(1 0 0)"
  ink: "oklch(0.21 0.02 255)"
  ink-soft: "oklch(0.5 0.015 255)"
  field-gray: "oklch(0.93 0.006 250)"
  hairline: "oklch(0.9 0.006 250)"
  latebro-orange: "oklch(0.54 0.19 38)"
  latebro-orange-fg: "oklch(0.99 0.005 60)"
  destructive: "oklch(0.55 0.21 27)"
  night-stock: "oklch(0.17 0.012 255)"
  night-card: "oklch(0.22 0.014 255)"
  night-ink: "oklch(0.95 0.005 250)"
  night-ink-soft: "oklch(0.7 0.012 255)"
  night-field: "oklch(0.27 0.014 255)"
  night-orange: "oklch(0.72 0.17 45)"
  night-orange-fg: "oklch(0.18 0.02 45)"
typography:
  app-title:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    letterSpacing: "-0.025em"
  view-title:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
  chip-name:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: "16px"
  chip-help:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: "16px"
  body:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
  label:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
rounded:
  sm: "6px"
  md: "8px"
  lg: "10px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
components:
  chip:
    backgroundColor: "{colors.card-stock}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0"
  chip-band-light:
    height: "22px"
  chip-band-mid:
    height: "22px"
  chip-band-deep:
    height: "48px"
    textColor: "#ffffff"
  chip-caption:
    typography: "{typography.chip-name}"
    padding: "8px 10px 10px"
  site-row:
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    height: "36px"
    padding: "0 8px"
  search-field:
    backgroundColor: "{colors.field-gray}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    height: "40px"
  header:
    height: "56px"
    padding: "0 16px"
  footer:
    textColor: "{colors.ink-soft}"
    height: "36px"
    padding: "0 16px"
---

# Design System: Latebro Popup

## Overview

**Creative North Star: "The Paint-Chip Rack"**

The popup is a hardware-store paint-chip rack on white card stock. Every tool is one chip: a tall strip of its own hue in three graded bands (light, mid, deep), with a white glyph on the deep band and its plain-words name and one line of help underneath. People recognise a tool by color and name, then tap. It replaces the earlier beige and green card grid and refuses a settings-style list of identical icon rows.

Color belongs to the tools, not to the chrome. Ground, text, and controls stay white and ink-dark with hairline edges; Latebro orange appears only for focus, selection, and primary actions. Website tools carry no hue (neutral gray bands, or plain rows), so the colored rack reads as the popup's own tools. Light is the default; dark is an explicit choice and never follows the system.

**Key Characteristics:**
- Fixed 500 x 600 popup, light by default, dark by toggle.
- Three-column chip rack, one hue per tool, hue drawn from the tool itself.
- Flat: hairline edges and color fields, no shadows.
- Signature move: the light bands flood with the deep color on hover or focus.
- Website tools are a quiet list of rows with an arrow cue, never full chips in the main rack.

## Colors

A white stock ground with ink text, where nearly all saturation lives in the per-tool chip bands.

### Primary
- **Latebro Orange** (oklch(0.54 0.19 38); dark oklch(0.72 0.17 45)): Focus ring, text selection, primary actions. Never used as a chip hue or decoration.

### Neutral
- **Card Stock** (oklch(1 0 0); dark Night Stock oklch(0.17 0.012 255)): Page and chip ground.
- **Ink** (oklch(0.21 0.02 255); dark oklch(0.95 0.005 250)): Names, titles, body.
- **Soft Ink** (oklch(0.5 0.015 255); dark oklch(0.7 0.012 255)): Chip help lines, section labels, footer, row icons.
- **Field Gray** (oklch(0.93 0.006 250); dark oklch(0.27 0.014 255)): Search field fill.
- **Hairline** (oklch(0.9 0.006 250); dark oklch(1 0 0 / 10%)): Chip outline and footer rule.

### Chip bands (derived from each tool's hue `--h`)
- **Light band:** oklch(0.9, 0.06 chroma, h); dark oklch(0.34, 0.06, h).
- **Mid band:** oklch(0.77, 0.12, h); dark oklch(0.47, 0.11, h).
- **Deep band:** oklch(0.56, 0.16, h) with white glyph; dark oklch(0.57, 0.15, h).
- Website tools set the chroma multiplier to 0, giving neutral gray bands.

### Named Rules
**The Color Is The Tool Rule.** Hue identifies a tool and nothing else. Chrome, buttons, and labels never borrow a chip hue.

**The Orange Is For Doing Rule.** Latebro orange marks focus, selection, and primary actions only.

## Typography

**Font:** the system UI stack (ui-sans-serif, system-ui, Segoe UI, Roboto, Helvetica Neue, Arial), with a system mono stack declared but not used on the home view. Plain and neutral so the colors carry the personality.

### Hierarchy
- **App title** (600, 18px, tracking -0.025em): "Latebro" in the home header.
- **View title** (600, 16px, centered, truncated): the open tool's name.
- **Chip name** (600, 13px, 16px line): one line, truncated.
- **Chip help** (400, 11px, 16px line, Soft Ink): up to two lines, with a fixed two-line height so chips align.
- **Body** (400, 14px): search field, website rows, empty state.
- **Label** (500, 12px, Soft Ink): section headings and footer, in sentence case.

## Layout

The popup is fixed at 500px by 600px with overflow hidden on the document; only the list region scrolls, with a thin scrollbar. A 56px header and a 36px footer frame the list. The list pads 16px at the sides, stacks sections at 16px, and sits the search field at the top. Chips sit in a three-column grid with 12px gaps; section labels sit 8px above their grid. Website tools are two columns of 36px rows. A 24px fade from the background color overlaps the bottom of the scroll area to signal more content. A tool shown under "Recently used" (at most three) is not repeated below.

## Elevation & Depth

Flat. Depth comes from color fields, hairline edges, and the 24px bottom scroll fade. There are no shadows; the search field also sets `shadow-none`.

## Shapes

Chips use 8px corners (md) and clip their bands to the shape; the search field uses 10px (lg); the logo uses 8px. Edges are 1px hairlines. Bands are full-bleed rectangles with no inner rounding or badges.

## Components

### Chips
A tool as a paint chip. A 22px light band, a 22px mid band, and a 48px deep band centered on a 20px white glyph, then a caption with name and help (padding 8px 10px 10px). Hover or focus-visible floods both light bands with the deep color over 160ms (ease cubic-bezier(0.22, 1, 0.36, 1)); with reduced motion the flood is instant. Website-type chips, when shown, use neutral bands and a 14px arrow-up-right in the deep band's top right with a screen-reader note "Opens in a new tab".

### Website rows
Ghost rows, 36px tall: 16px Soft Ink icon, name truncated, a 14px arrow-up-right cue. Used for tools that open in a new tab.

### Search
Filled Field Gray, 40px, 10px corners, no border, search glyph at left. Results show matching chips under "Results" and website matches as rows under "Open in a new tab".

### Header
One fixed 56px header for both views so nothing shifts: home shows logo, name, and a ghost theme toggle; a tool view shows an outline "All tools" back button, a centered title, and an optional "Bigger view" ghost button.

### Footer
36px, top hairline, privacy line left ("Everything stays on your computer"), version and a gray GitHub link right.

## Do's and Don'ts

### Do:
- **Do** give each tool one hue and render it as the three bands (light 0.9, mid 0.77, deep 0.56 lightness) with a white glyph on the deep band.
- **Do** keep website tools neutral (chroma multiplier 0) and mark new-tab behavior with an arrow cue plus a screen-reader note.
- **Do** keep the popup 500 x 600 with a single scrolling region and the bottom fade.
- **Do** use theme tokens and shadcn components for every control.
- **Do** honor reduced motion by removing the band transition.

### Don't:
- **Don't** reuse a chip hue for chrome, buttons, or text.
- **Don't** add shadows, badges, or borders around chips; the color field is the door.
- **Don't** repeat a recently used tool in the groups below it.
- **Don't** follow the system color scheme; light is default and dark is chosen.

