---
version: 1
slug: "src-tools-landing"
primary_target: "src/tools/landing"
related_targets: []
---

# Surface brief: extension-only tool landing pages

Scope: apps/web/src/tools/landing/{color-picker,font-inspector,page-screenshot,page-to-markdown}-landing.tsx
Mode: Persuade, inside the established site world (PRODUCT.md; tokens in src/styles.css).
Audience: developers and designers on the site who opened a page-only tool and need a reason to install.
Job: show the real tool working on a believable sample page, state the privacy fact, one install CTA.
Proof: the real shadcn tool components from packages/tools, fed by a mock TPageBridge with labeled sample data. No ratings, counts, store links.
Constraints: no new palette/typeface, shadcn only, theme tokens only (sample-page brand colors are data), light default and dark correct, 390px to 1440px, no edits to packages/tools or apps/extension.
Structure choice: concept-seed was blocked on its telemetry consent question (non-interactive session; not answered on the user's behalf), so structures were derived by hand from each tool's job, as the request allowed.

## Direction contract

THESIS: Every page owns one verb performed on a sample web page by the real popup: picker = point and take, fonts = hover a line of type and read it, screenshot = scroll and stitch, markdown = strip the noise. Refuses the category default of icon-card feature grids, chip rows and a hand-drawn fake UI.
OWN-WORLD: The site's ink-on-paper workbench unchanged: card/background/border tokens, hairline dividers, system sans, tight semibold headings, lime signal used only for selection highlights and cursor tags. Components are shadcn; the popup is the real tool component inside a 360px frame (header with name and description, p-4 body). Sample-page brand colors appear only as data (picker swatches, the sample shop).
STORY: Visitor sees the tool on a page, touches it (pick a pixel, hover a font, run a capture, switch to whole page), reads that it only reads the clicked tab and uploads nothing, clicks Get the extension. Related tools below route to the site.
FIRST VIEWPORT: Short sentence headline (text-3xl semibold), one supporting sentence, Get the extension (primary) plus View source (quiet), one browsers sentence. Immediately below, the stage: picker = browser window with the popup overlaid at top right; fonts = popup left, article page right; screenshot = copy column, tall scrolling page, popup (three columns); markdown = one bordered diptych, noisy page left, popup right.
FORM: Four different compositions of one grammar (stage with real popup). seed: none (unavailable); order derived by hand: picker overlay, fonts annotated specimen, screenshot filmstrip, markdown diptych.
FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
