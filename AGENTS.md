# AGENTS.md

Notes for AI agents working in this repo: a pnpm + Turborepo monorepo with a WXT browser extension and a TanStack Start web app.

## Commands

All run from the repo root and are turbo-wrapped.

```bash
pnpm install            # also runs `wxt prepare` (generates apps/extension/.wxt)
pnpm dev                # extension + web
pnpm dev:web | dev:ext | dev:firefox
pnpm build | lint | typecheck | format
pnpm zip                # Chrome + Firefox store zips -> apps/extension/.output
pnpm sync-brand         # rewrite brand consumers from brand.json
pnpm sync-brand:check   # exit 1 on drift (CI enforces this)
pnpm release:tag <major|minor|patch|x.y.z> [--dry-run] [--no-push]
```

Single workspace: `pnpm turbo typecheck --filter=@workspace/web`.
Verify a change: `pnpm sync-brand:check && pnpm typecheck && pnpm lint && pnpm build`.

## Architecture

Latebro = a focused set of browser-only utility tools, shipped as a WXT extension popup **and** a TanStack Start website from one codebase.

**Before building or changing any tool or page, read `apps/web/PRODUCT.md`** (Tool Design Rules and Surfaces): every tool gets its own layout, built only from shadcn components, and extension-only tools get a landing page on the website.

| Path | Package | Role |
| --- | --- | --- |
| `apps/extension` | `@workspace/extension` | WXT MV3 extension (Chrome + Firefox). Popup shell in `entrypoints/popup/` (`app`, `header`, `list`, `tool`). It bundles no full-tab pages: install, update and uninstall all land on website pages (`/welcome`, `/changelog`, `/uninstall`). |
| `apps/web` | `@workspace/web` | TanStack Start site. Routes: `/`, `/tools/$key`, static pages (`/welcome`, `/changelog`, `/privacy`, `/terms`, `/uninstall`), `/sitemap.xml`, `/robots.txt`. |
| `packages/tools` | `@workspace/tools` | **All tools**, their pure logic (`lib/`), UI parts (`components/`), the registry (`db/tools.ts`) and the lazy component map (`tools/index.ts`). Source-only. |
| `packages/ui` | `@workspace/ui` | Tailwind theme (`globals.css`) + shadcn/ui components. Source-only. |
| `packages/{eslint,typescript}-config` | `@workspace/*` | Shared configs. |

Adding a tool (3 steps, see PLAN.md section 3): component in `packages/tools/src/tools/<key>.tsx`, entry in `db/tools.ts`, entry in `tools/index.ts`. Popup list, website list, `/tools/<key>` and the sitemap are generated from the registry.

Imports inside shared code use package paths (`@workspace/tools/lib/x`, `@workspace/ui/components/button`), not relative or `@/` aliases. `packages/tools/package.json` `exports` maps them.

## Non-obvious gotchas

- **Tools render client-side only on the website.** Tools read `localStorage`/`window` during render, so `apps/web/src/routes/tools/$key.tsx` wraps them in `<ClientOnly>`. The route itself is still SSR'd (per-tool `<title>`/description, real 404 for unknown keys). Don't remove `ClientOnly` unless every tool is SSR-safe.
- **Popup -> website handoff** goes through the URL hash (`#d=...`, `lib/site.ts`); it never reaches a server. `VITE_WEB_URL` decides which origin the popup opens.
- **Relaxed TS flags in the extension.** `apps/extension/tsconfig.json` turns off WXT's `verbatimModuleSyntax` and `noUncheckedIndexedAccess`, because `@workspace/tools` is type-checked as part of each app and was written without them. The shared base config also leaves `noUncheckedIndexedAccess` off.
- **Lint is lenient for `packages/tools`.** The code was migrated from an unlinted project: stylistic rules are off and the React-hooks correctness rules (`set-state-in-effect`, `purity`, `use-memo`) are warnings. Fix them when touching a tool.
- **Storage keys use the `latebro:` prefix** (`latebro:scratchpad`, `latebro:expense-log`, ...). They were `toolforge:` before the rename.
- **Brand files are generated — never edit by hand.** `brand.json` is the single source of truth for app name, slug, identifier, version, URLs and copy. `pnpm sync-brand` rewrites `apps/extension/lib/brand.ts`, `apps/web/src/lib/brand.ts`, package.json versions and `<!-- @brand:key -->` regions in README. The generated `brand.ts` files are **committed** — `wxt.config.ts` imports `lib/brand`, so a fresh clone fails `pnpm install` (postinstall `wxt prepare`) without them. Drift is caught by CI's `sync-brand:check`; there is no pre-commit hook.
- **Version lives only in `brand.json`.** Don't hand-edit `version` in package.json files; use `pnpm release:tag`. WXT derives the manifest version from `apps/extension/package.json`, and browsers reject pre-release strings, so versions must be plain `x.y.z` (the scripts enforce this).
- **Pushing a `v*` tag releases.** `release-tag-sync.mjs` commits + tags + pushes; `release.yml` then zips Chrome/Firefox/sources and attaches them to a GitHub Release.
- **`routeTree.gen.ts` is generated** by TanStack Start (on `dev`/`build`) into `apps/web/src/`. It is committed and ignored by ESLint/Prettier. Don't edit it.
- **TanStack Start needs Vite >= 8** and `tanstackStart()` must come before `viteReact()` in `apps/web/vite.config.ts`. Path aliases use `resolve.tsconfigPaths` (`~/*` -> `src/*`).
- **Tailwind v4 content scanning**: each app imports `@workspace/ui/globals.css`, which adds `@source` for `packages/ui` and `packages/tools`. A new package with Tailwind classes needs its own `@source` line there.
- **`VITE_WEB_URL`** (extension manifest host_permissions + web canonical/OG URLs) is declared in `turbo.json` `globalEnv` so cached builds stay correct. Add any new env var there too (the turbo ESLint rule warns otherwise).
- **pnpm 11 blocks dependency build scripts** unless listed in `pnpm-workspace.yaml` `allowBuilds` (currently `esbuild`, `sharp`).
- **Firefox**: `wxt.config.ts` injects `browser_specific_settings.gecko` (id from `brand.extension.geckoId`, MV3, data-collection key required by AMO).
- **Hosting the web app**: `vite build` outputs `dist/client` + `dist/server`; no deploy target is configured yet. Add a Nitro/Cloudflare/Netlify/Vercel target per the TanStack Start hosting docs.

## Style

Prettier (root `.prettierrc`): no semicolons, double quotes, 2-space indent, `trailingComma: es5`, 80 cols, `prettier-plugin-tailwindcss` (`cn`, `cva`). ESLint flat config per workspace extending `@workspace/eslint-config/react-internal`. TypeScript `strict` + `noUncheckedIndexedAccess`. Engines: Node >= 20 (CI uses 22), pnpm 11.9.0.
