---
version: 1
slug: "apps-extension-entrypoints-popup"
primary_target: "apps/extension/entrypoints/popup"
related_targets: []
---

# Surface brief: extension popup home (apps/extension/entrypoints/popup)

Mode: operate. Audience: non-technical people on a web page who want one small job done. Job: find the right tool in one glance and open it. Proof: all 7 popup tools and 13 website tools reachable; recents deduped from groups. Constraints: 500x600, shadcn only, theme tokens, light default, checkboxes for yes/no.

## Direction contract

THESIS: Every tool is a paint chip on a rack: a tall color strip in three shades with its plain-words name underneath. Refuses the settings-style list of identical icon rows.

OWN-WORLD: White card stock ground, hairline chip edges, each tool one hue in three graded bands (light, mid, deep) with a white glyph on the deep band; ink-dark text; Latebro orange only for primary actions and focus. Neutral gray bands for website tools.

STORY: The person sees a rack of colors, recognises the tool by color and name, taps one chip. Recents sit first, never repeated below. Website tools are a quiet list of plain rows below the rack.

FIRST VIEWPORT: Header (logo, name, theme), filled search field, "For the page you are on" label over a 3-column grid of chips (name 13px semibold, one-line help 11px under it, fixed two-line name height), then Everyday chips. Signature move: on hover or focus the light bands flood with the chip's deep color. Primary action is tapping a chip.

FORM: operate surface, assigned direction "Paint chips" (hardware-store paint-chip racks), seed:e62c880cacc03f16, candidate 7 of 7; fused raise from Flat color tiles: color fields are the doors, with no badges or chrome around a chip.

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
