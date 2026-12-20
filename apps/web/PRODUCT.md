# Product

<!-- impeccable:product-schema 1 -->

## Platform

web (primary), plus a browser-extension popup that shares the tool code

## Users
A mix of developers and office users. Developers open a tool mid-task to format, decode, diff or convert something while coding or debugging. Marketers, freelancers and analysts use the CSV, Excel, invoice, calculator and SEO tools. Both groups want a quick answer without signing up.

## Product Purpose
Latebro is a small set of free, focused tools that run entirely in the browser. Each tool is built for one job and done properly, not as a generic input/output box. Success means someone opens a tool, gets the result, and trusts that their data never left the tab.

## Positioning
Nothing pasted or opened is uploaded: all tools run locally. No account, no ads, open source. The website is the full workbench. The extension adds the tools that need the page you are looking at (color picker, font inspector, page screenshot, page to Markdown, social preview of the current page), and those double as the reason to install it.

## Operating Context
Used in short bursts, often with sensitive input (tokens, payloads, spreadsheets). Tools render client-side only on the website. The popup hands input to the website through the URL hash, which never reaches a server.

## Capabilities and Constraints
- Stack: TanStack Start, React 19, Tailwind v4, in a pnpm and Turborepo monorepo. Web-first tools live in `apps/web/src/tools/`; shared and popup tools live in `packages/tools`; shared UI in `packages/ui` (shadcn).
- Website styling is scoped to `apps/web/src/styles.css`; the extension popup keeps its own theme.
- Brand copy comes from `brand.json` via `pnpm sync-brand`; generated brand files are never edited by hand.
- The registry (`packages/tools/src/db/tools.ts`, plus web overrides in `apps/web/src/tools/registry.ts`) is the single list of tools. Tools with `runtime: "page"` need the extension.

## Brand Commitments
Name: Latebro. Tagline: "Free tools that run in your browser". Logo mark in `public/logo.svg`. Open-source project by Tonmoy Deb.

## Evidence on Hand
Real content: the tool registry. No testimonials, usage numbers, store ratings or press are available; do not invent them. Do not invent store URLs either.

## Product Principles
- Privacy is the product: say it plainly and let people verify it (open source).
- Speed to result: from landing to a working tool in one click, with no sign-in.
- One tool, one job: every tool is designed around what that job actually needs.
- Fewer features, done well. Cut anything that turns a tool into a builder.

## Tool Design Rules

These apply to every tool, on every surface, and to any AI or contributor adding one. A tool that ignores them is unfinished.

1. **Every tool has its own layout and feel.** It should read as an individual product, not as one more box in a list of tools. Start from the real task: what does a person open this to do, and what do they look at while doing it? A JWT decoder is a colored token with a claims table; a screenshot tool is a preview with a capture button; a color picker is swatches and contrast. Never reuse an input-box / output-box template because it is easy.
2. **Use what the job already has.** Reach for the proper component or library (a real code editor for code, a virtualized grid for tables, a canvas for drawing) instead of a textarea and a pre.
3. **shadcn components only.** Build the UI from `@workspace/ui/components/*`: Button, Input, Select, Combobox, Tabs, Toggle, Dialog, Sheet, Tooltip, Table and so on. No raw `<button>`, `<input>`, `<select>`, `<textarea>`, `<table>` or `<label>`, apart from hidden file inputs. If a component is missing, install it with the shadcn CLI; do not hand-roll one. Colors, radius and type come from the theme tokens, never hard-coded.
4. **Chrome is minimal.** The header holds the logo and the tool's title only. No tagline, description, or "runs locally" banner inside a tool page. Tool-specific actions go in the header action slot (`HeaderActions`) or the tool's own toolbar.
5. **Stable layout.** Nothing jumps when state changes: selecting, typing or showing an error must not resize the toolbar or shift the canvas. Contextual controls live in fixed-size panels.
6. **Defaults do the work.** Sensible first values, remembered choices, one obvious primary action, results visible without extra clicks. Plain words ("Color", "Thickness"), not jargon. Empty states say what to do next.
7. **Keyboard first.** Common actions have shortcuts, and tools with more than a few have a searchable `?` list.
8. **Private by construction.** No network calls with user data, no CDN-loaded code or fonts. Save only to `localStorage` with the `latebro:` prefix.
9. **Light by default**, fully correct in dark. Check both.
10. **Honest copy.** Say what a tool does and what it does not. Do not claim anything the code does not do.

## Surfaces

- **Website tool** (the default): a web-first tool in `apps/web/src/tools/`, registered in `webComponents`. It uses the full window, with the layout the job needs.
- **Extension popup**: a compact version of a shared tool (360px wide), built from the same shadcn components and tokens. It follows rules 1 to 10, scaled down. Heavy tools hand off to the website, or open a full view.
- **Extension-only tools** (`runtime: "page"`): tools that read the active tab and cannot work on a website. The site must not show a broken or empty tool for them. Each gets a **landing page** at `/tools/<key>` that shows what the tool does, how it works, a faithful preview of its interface, and one clear call to install the extension. They stay in the tool list and the sitemap, and the landing page is how they promote the extension. Landing pages must not pretend to be the working tool, and must not claim ratings, user counts or store links that do not exist. Landing pages inherit the home page's taste and UI principles (tokens, type, hairlines, a small spacing scale of 4/8/12/16/24/32/48/64, restraint), but each tool's page has its own layout and composition, never a shared skeleton. The real tool is the proof: the shared popup component runs in a plain bordered popup frame (scaled down on phones), fed by a harmless mock `TPageBridge` next to a plain sample page, with the sample data labeled once. Small shared helpers (install actions, headline, privacy sentence, popup frame) are fine; every page ends with the shared `RelatedTools` card grid (`src/components/related-tools.tsx`). The real tool is the proof: the shared popup component runs in a plain bordered 360px frame, fed by a harmless mock `TPageBridge` next to a small, plain sample page, with the sample data labeled once. Demo content and the second section differ per tool; container, header and spacing do not.
