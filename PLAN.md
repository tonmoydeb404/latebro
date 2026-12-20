# Latebro (formerly Tool Forge): Full Plan

> Migrated to a monorepo and renamed. Paths below refer to the new layout; older notes about `src/` and `web/` now live in `packages/tools`, `apps/extension` and `apps/web`.

Last updated: all 26 planned tools are built. Statuses: DONE, NEXT, LATER.

## 0. Status (all tools built)

26 tools exist in both the popup and the website (`pnpm build` passes: web + Chrome + Firefox).
Smoke-tested in a browser: every route renders; Excel viewer, CSV cleaner (merge, trim, dedupe), hash values, Smart Paste handoff, invoice PDF download, popup build. Not tested by hand: most per-feature details inside each tool (the agents verified pure logic only), the Firefox build in Firefox, and the extension loaded as a real extension.

| Group | Tools |
|-------|-------|
| Data | CSV Viewer, Excel Viewer, CSV Cleaner & Merger |
| Formatters | JSON, YAML, XML, SQL, Diff Checker |
| Encoding and security | Base64, URL, Hash, HMAC/Webhook, UUID/ULID/NanoID, JWT Decoder, Password Generator |
| Dev utilities | Timestamp, Regex, cURL converter, Fake Data Generator |
| Utility | Smart Paste, Clipboard Scratchpad, Lorem Ipsum |
| Marketing | UTM Builder, SEO Meta Checker, Schema (JSON-LD) Generator |
| Business | Rate & Margin Calculators, Invoice/Quote Generator, Mileage & Expense Log |

**Still open:** production domain and `VITE_WEB_URL`; web hosting target (TanStack Start); bundle trimming (largest chunks: csv-cleaner I/O, faker `en`, jspdf, sql-formatter); per-tool manual QA; Firefox manual test; store listing text and screenshots.

## 1. Goals

1. Every tool exists in the **extension popup** and on the **website**, from one codebase.
2. Every popup tool has **Open full view**, which opens that tool on the website.
3. Tools that need space (formatters, CSV/Excel viewers) are real **full-page** tools. In the popup they are compact, or just a launcher.
4. Everything runs in the browser. No uploads, no backend, no analytics on tool input. This is the product's main promise.
5. Fake data (phone numbers etc.) is for **validation and testing only**. No SMS, no sending or receiving.

## 2. Decisions

| Topic | Decision | Status |
|-------|----------|--------|
| Layout | pnpm + Turborepo monorepo (from the WXT + TanStack Start template). Tools, logic and the registry live once in `packages/tools`; shadcn components and the theme in `packages/ui`; the popup shell in `apps/extension`; the website in `apps/web`. | DONE |
| Website stack | TanStack Start (SSR, Vite 8), file routes `/` and `/tools/$key`. Tool pages are SSR'd for SEO (title/description from the registry, real 404 for unknown tools); the tool component itself renders client-side only (`ClientOnly`) because tools use `localStorage`/`window`. `sitemap.xml` and `robots.txt` are server routes generated from the registry. | DONE |
| Tool modes | Every tool component takes `mode: "popup" \| "page"`. | DONE |
| Handoff | Popup passes input to the page in the URL hash (`#d=...`, max 8000 chars, never sent to a server). | DONE |
| Domain | Unknown. `VITE_WEB_URL` (both apps), fallback `http://localhost:3000`. **Must be set before release** (also as the `VITE_WEB_URL` repo variable for the release workflow). | OPEN |
| SEO | Server-rendered tool pages with per-tool meta. Static prerender is optional now. | DONE |
| Hosting | Any static host with a rewrite of `/tools/*` to `index.html`. | OPEN |
| Fake-data countries | Which countries do you test most? Decides which locales to bundle. | OPEN |

## 3. How a tool is integrated (the contract)

To add a tool, do exactly these steps. Nothing else should be needed.

1. **Component:** `packages/tools/src/tools/<key>.tsx` exporting a component with `TToolProps` (`mode`). Branch layout on `mode === "page"`.
2. **Registry (metadata):** add an entry to `packages/tools/src/db/tools.ts`: `key`, `name`, `description`, `category`, `icon`, `color`, optional `fullViewOnly`.
3. **Registry (component):** add `"<key>": Component` to `packages/tools/src/tools/index.ts`.
4. **Popup:** nothing to do. The list, search and header "Open full view" button are generated from the registry.
5. **Website:** nothing to do. `/tools/<key>` and the home list are generated from the registry.
6. **Popup to page input:** if the tool takes text input, add an "Open full view" button that calls `openFullView(key, input)`, and read it on the page with `readHandoff()`.
7. **`fullViewOnly` tools** (CSV, Excel): the popup shows a drop/launcher card that opens the website; the real UI is page-only.
8. **Heavy libraries:** load with dynamic `import()` or `React.lazy` so the popup stays small.
9. **Checks before merging:** `pnpm sync-brand:check && pnpm typecheck && pnpm lint && pnpm build` pass; try the popup and the page.

## 4. Tool roster

### Phase 1: core

| # | Tool | Popup | Page | Packages | Status |
|---|------|-------|------|----------|--------|
| 1 | **JSON Formatter** (format, minify, validate, sort keys, error line/col, download) | compact + handoff | side-by-side editor | none | DONE |
| 2 | **YAML Formatter** + JSON <-> YAML | compact + handoff | editor | `yaml` | DONE |
| 3 | **XML Formatter** + JSON <-> XML | compact + handoff | editor | `fast-xml-parser` | DONE |
| 4 | **Fake Data Generator** | full | full | `@faker-js/faker`, `libphonenumber-js/max` | DONE (bundle is large, see 6) |
| 5 | **CSV Viewer** (drag/drop or open file, sort, filter, search, big files) | launcher | full | `papaparse`, `@tanstack/react-virtual` (sort/filter hand-written, no react-table) | DONE |
| 6 | **Excel Viewer** (.xlsx/.xls, sheet switcher, same table as CSV) | launcher | full | Excel parser, see below | LATER |
| 7 | JWT Decoder, Password Generator, Lorem Ipsum | exists | exists, needs page layout polish | none | DONE (polish later) |

**Shared editor:** JSON, YAML and XML share one `FormatterShell` (input pane, output pane, controls, copy/download, error line). Each tool plugs in `parse` and `stringify`. Extract it when building #2.

**Fake Data Generator spec**
- Phone numbers: country picker; output E.164, international or national; count 1-100; copy all.
- Prefer numbers that **pass validation** (`libphonenumber-js` `isValidNumber`) and, where one exists, **reserved fictional ranges** (e.g. US 555-01xx, UK 07700 900xxx), so we never hand out a real person's number.
- Other types: name, email (`@example.com`/`.test` domains), address, company, IBAN, test card numbers (Luhn-valid, documented test BINs only), UUID, date, lorem.
- Locale-specific data comes from faker; import only the locales we offer.
- Page mode: pick fields, export as JSON or CSV.

**Excel parser:** the `xlsx` package on npm is outdated with known advisories. Before building #6, compare `exceljs`, `read-excel-file`, and SheetJS's own CDN build; pick on size, safety and format coverage.

### Phase 2: developer utilities (all fully client-side)

Base64, URL encode/decode + query parser, Timestamp converter, UUID/ULID/nanoid generator, Hash generator (`crypto.subtle`), Regex tester, cURL to fetch/axios converter, Webhook/HMAC signature checker, SQL formatter (`sql-formatter`), Diff checker, Smart paste box (detects JSON/JWT/Base64/timestamp/color/UUID and opens the right tool), Clipboard scratchpad.

### Phase 3: business and marketing (from Reddit round 2)

1. CSV/Excel cleaner and merger (dedupe, trim, merge files). Reuses the viewer.
2. UTM link builder with saved presets.
3. Title and meta description checker with SERP preview.
4. Freelance rate, margin and markup calculators.
5. Schema (JSON-LD) generator.
6. Invoice/quote generator (PDF in browser). Biggest build, crowded niche, do last.
7. Mileage/expense log. Needs saved data; parked.

Not building: Zapier-style automation, CRM, booking, anything needing a server.

### Research summary

- **Round 1 (developer):** privacy ("nothing leaves your browser") is the hook; JSON/YAML/XML/SQL formatters, Base64, cURL and webhook tools are the common ones; people want a place to paste data and have the format detected; fake phone/test data threads had 100+ votes.
- **Round 2 (business):** large CSV/Excel handling is the clearest demand; UTM builders, invoice generators, rate/margin calculators and SEO length checkers recur. Many threads are people promoting their own tools, so read counts as "active and crowded". Little non-promotional demand data exists on r/smallbusiness because it bans research posts.
- Sample is small (about 15 Reddit pages, 3 read in depth). Check threads again before building any Phase 3 tool.

## 5. Website integration

**Routes:** `/` (tool grid, search, categories) and `/tools/<key>`. Generated from the registry; no per-tool route code.

**Page layout:** header with logo and tool name; tool fills the viewport; light/dark follows the system.

**To do for the website**
1. Search box and category filters on `/` (mirrors popup search).
2. Per-tool `<title>` and meta description from the registry (title already set; add meta tags).
3. `robots.txt` and `sitemap.xml` generated from the registry at build time; `/changelog` renders the repo's `CHANGELOG.md` (the extension's update page shows the same file).
4. Prerender each `/tools/<key>` to static HTML for SEO (`vite-ssg` or Astro), plus a short "what it does / how to use it / privacy" text block per tool.
5. 404 and unknown-tool page.
6. Link "Add to Chrome / Firefox" and GitHub from the header.
7. Write a privacy policy that covers the website and the extension: no input leaves the device, no tool input in analytics.
8. Deploy: static host, rewrite `/tools/*` to `index.html`, set `VITE_WEB_URL` for the extension build.

**Extension changes:** the "Open full view" handoff, the right-click "Add to note" clip (`contextMenus`), and the lifecycle pages, all hosted by the website so they share one design: `/welcome` on first install and `/changelog` (newest entry on top) on update (both opened via `onInstalled`), and `/uninstall` for uninstallers (`runtime.setUninstallURL`). Bump `package.json` version for each release.

## 6. Constraints and risks

- **Store review and size:** lazy-load heavy libraries; keep the popup shell small. Chrome is MV3 and Firefox is MV2 here, so test both.
- **Popup size:** Chrome popups max out around 800x600; editors and tables belong on the page.
- **Large files:** CSV/Excel need virtualized rendering and a size warning.
- **Hash handoff limit:** over 8000 characters the input is not passed (the page opens empty). Show a hint in that case.
- **Privacy:** never log or send tool input; keep the policy accurate.
- **Drift:** do not copy tool code into `apps/web`. Always import from `@workspace/tools`.

- **Fake-data bundle size:** the fake-data chunk is about 1 MB (390 kB gzipped) because faker locales and the full libphonenumber metadata are bundled. It is lazy-loaded, so only that tool pays. The `/max` build is required: the default libphonenumber build accepts any digits of the right length and cannot tell mobile from other numbers. To shrink later: fewer locales, or split names/addresses from phone generation.

- **Tailwind on the website:** `packages/ui/src/styles/globals.css` has `@source` entries for `packages/ui` and `packages/tools`. Without them, classes used only in the tools (e.g. `h-full`, `min-h-0`) are not generated and layouts break silently.

## 7. Order of work

1. DONE: web app, registry contract, open-full-view, JSON Formatter.
2. DONE: shared `FormatterShell`; YAML and XML formatters; JSON/YAML/XML conversions.
3. DONE: Fake Data Generator (phone numbers per country, reserved fictional ranges, 9 field types, list/JSON/CSV).
4. DONE: website polish: search/categories, meta tags, sitemap, robots, not-found page. Deploy config still open.
5. DONE: CSV Viewer (shared `DataTable`, `FileDrop`, `FullViewLauncher`). NEXT: Excel Viewer (needs parser decision, see section 4).
6. Phase 2 tools, a few at a time.
7. Prerendering for SEO.
8. Phase 3 after re-checking demand.

Each step ends with all three builds passing and a manual check in the popup and the page.

## 8. Page tools (replace ColorZilla, Fonts Ninja, GoFullPage, OG previewer, page-to-Markdown)

Tools with `runtime: "page"` inspect or capture the active tab. Extension only; the website shows an install prompt (or a paste-input mode where the logic allows).

**Foundation (DONE):** `TTool.runtime/permissions/browsers`; `TPageBridge` (`types/page-bridge.ts`) with `usePageBridge()` (`lib/page-bridge.tsx`); extension implementation in `apps/extension/lib/page-bridge.ts` using `scripting.executeScript` under `activeTab`; popup wrapped in `PageBridgeProvider`. Collectors return raw JSON; analysis stays pure in `packages/tools/src/lib`.

| # | Tool | Size | Notes |
|---|------|------|-------|
| 1 | Page to Markdown (DONE, untested in a real browser) | S | Readability + Turndown (GFM); article / full / selection |
| 2 | Social Preview (DONE in the shared SEO Meta Checker "This page" tab; web `seo-preview.tsx` not yet using it; crawler-HTML diff and URL fetch still open) | M | FB, X, LinkedIn, Slack, Discord, WhatsApp, Google; crawler-HTML vs rendered diff; optional host permission for URL fetch |
| 3 | Color Picker + page palette (DONE, untested in a real browser) | M | Decision: one path for Chrome and Firefox: popup captures the tab (`captureVisibleTab`), injects `entrypoints/color-picker.ts` (unlisted script, IIFE) which shows a loupe and samples the screenshot. `EyeDropper` skipped: needs a click inside the page. Viewport only (scroll locked), history in `storage.local` `latebro:colors`, shortcut Alt+Shift+C. Open: pick outside the browser window, oklch output |
| 4 | Font Inspector (DONE, untested in a real browser: page scan + hover-to-inspect overlay; detection in `apps/extension/lib/font-detect-dom.ts`) | M | computed styles + `document.fonts` + canvas width test; no `debugger`; cannot identify fonts from images |
| 5 | Full-page Screenshot (DONE: PNG/JPEG, full + visible; untested in a real browser; open: PDF, region select, clipboard, inner-scroll containers) | L | scroll-stitch via `captureVisibleTab` (about 2 calls/s), fixed-header handling, canvas limits, PNG/JPEG/PDF |

Later: tech detector, JSON viewer, cookie editor, viewport resizer, ruler, asset downloader. Skipped: per-tab volume (tabCapture, Chrome only).
To verify when building: Firefox lacks `EyeDropper`; overlay UIs need content scripts, not just `executeScript`.
