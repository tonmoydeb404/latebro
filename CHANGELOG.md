# Changelog

All notable changes to Latebro, newest first. Versions match the released
extension version (`brand.json`); the website renders this file at `/changelog`
and the extension shows the newest entry after every update.

## [1.2.1] - 2026-12-31

### Added
- Extension: clicking the toolbar icon on a JSON or XML document turns that
  tab into an editor, so the address stays the same. It has a code editor,
  the searchable tree view, format, minify, JSON ↔ XML conversion, copy and
  download. Only `activeTab` is used, so there are no new permissions.
- Website: a new XML Formatter tool with format, minify, validation and a
  JSON preview. Formatting only changes the whitespace between tags, so
  comments, CDATA, the declaration and element text are kept.
- Phone Number Generator: pick a mobile operator (SIM) for 13 countries —
  generated numbers use that operator's prefix and each row shows it.

### Changed
- Extension: page tools on local files or browser pages now explain why they
  can't run and how to fix it, instead of showing raw permission errors.
- Extension: the color-picker and capture keyboard shortcuts mark the toolbar
  icon when they fail instead of failing silently.

### Fixed
- CSV Editor and Excel Viewer: the editable grid fills the full height
  instead of half the screen.
- Extension: the popup no longer flashes when it closes to hand a JSON or
  XML document to the in-place editor.
- Font Inspector: the share button and the chevron in a family card align as
  one cluster, vertically centered.

## [1.2.0] - 2026-12-28

### Changed
- Extension: updating no longer opens the "What's new" page. Fresh installs
  still open `/welcome`, and the changelog remains at `/changelog`.
- CSV Editor (was CSV Viewer): files now open in an editable grid — click or
  type into any cell, Enter/Tab commit and move, Delete clears a cell. Copy
  and paste work with Excel and Sheets (pasting a range spreads over the
  grid), a cell's corner drags to fill, and headers are renameable. Rows and
  columns can be added from the toolbar and inserted or deleted from the
  right-click menu, with undo/redo (Ctrl+Z / Ctrl+Shift+Z) across all of it.
  Sorting, search, column filters and the details panel all keep working.
- Excel Viewer: sheets use the same editable grid, and edits are kept per
  sheet while switching tabs, so exports include them.
- Font Inspector: the family list and every label render in the app's own
  font (an unavailable font could make names unreadable); each family's
  details now show the face in a labelled Preview section instead.

## [1.1.0] - 2026-12-21

### Added
- Page Screenshot: save captures framed on a styled backdrop — pick a frame
  (Plain, Card, or a Browser window labeled with the page host), a backdrop
  (Paper, Ink, and six gradient presets) and spacing around it; the choices
  are remembered for the next capture.
- Website: the Latebro mark is downloadable as PNGs at every size (16–512 px)
  from the brand icons section.

### Fixed
- Color Picker: the eyedropper loupe now matches the app's theme, shows the
  picked color as a circle next to the hex, and keeps "Esc to cancel" on its
  own line.
- In-page windows (Color Picker, Font Finder) no longer pick up dark pages'
  styles — GitHub's dark mode rendered their text gray — and are capped at
  the popup's height so they scroll like a real menu.
- Website: served with SSR on Vercel via a Nitro deployment target.

## [1.0.1] - 2026-12-20

### Added
- Notes: right-click selected text on any page and choose "Add to note" to
  clip it into the popup's Notes tool.
- Color Picker: a tint and shade ramp (seven clickable steps) under the
  picked color.
- Website: privacy policy (`/privacy`), terms of use (`/terms`) and a
  changelog page (`/changelog`).
- Extension: a welcome page on first install and a "What's new" page on
  update; uninstalling opens a farewell page on the website.

### Changed
- New logo: an ink L-arrow on the lime tile (extension icon, popup, website).
- The old static `landing/` site was removed; the TanStack Start website is
  the only home now.

## [1.0.0] - 2026-12-20

### Added
- First release: a set of browser-only tools — formatters (JSON, YAML, XML,
  SQL, Markdown), converters, generators (passwords, fake data, lorem ipsum,
  invoices), CSV and Excel viewers, calculators and SEO helpers — as an
  extension popup and a website.
- Page tools that read the tab you are on: Color Picker, Font Finder, Page
  Screenshot, Page to Markdown.
- Keyboard shortcuts: `Alt+Shift+C` picks a color, `Alt+Shift+S` captures
  the page.
- Chrome and Firefox builds (MV3), CI, and a release workflow that attaches
  store zips to GitHub Releases.
