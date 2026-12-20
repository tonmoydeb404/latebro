# Changelog

All notable changes to Latebro, newest first. Versions match the released
extension version (`brand.json`); the website renders this file at `/changelog`
and the extension shows the newest entry after every update.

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
