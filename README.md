<div align="center">
<img src="./apps/web/public/logo.svg" alt="Latebro logo" width="128" height="128">

# <!-- @brand:appName -->Latebro<!-- /@brand:appName -->

**<!-- @brand:tagline -->Free tools that run in your browser<!-- /@brand:tagline -->**

[![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?style=flat-square&logo=github)](https://github.com/tonmoydeb404/latebro)
[![Developer](https://img.shields.io/badge/Developer-Tonmoy%20Deb-green?style=flat-square)](https://tonmoydeb.com)
[![License](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](#license)
</div>

<!-- @brand:descriptionLong -->Latebro is a set of free utility tools that run entirely in your browser, as an extension popup and as a website: JSON, YAML, XML and SQL formatters, a fake data generator, JWT decoder, CSV and Excel tools, an invoice generator and more. Nothing you paste or open ever leaves your device.<!-- /@brand:descriptionLong -->

> Latebro was previously called **Tool Forge**.

## ✨ Features

A focused set of tools, each available in the extension popup and as a full page on the website. Everything runs locally; nothing is uploaded.

- **Data:** CSV Viewer, Excel Viewer, CSV Cleaner & Merger
- **Formatters:** JSON, YAML, XML, SQL, Diff Checker (with JSON/YAML/XML conversion)
- **Encoding & security:** Base64, URL, Hash, HMAC/Webhook signatures, UUID/ULID/NanoID, JWT Decoder, Password Generator
- **Dev utilities:** Timestamp Converter, Regex Tester, cURL Converter, Fake Data Generator (faker + libphonenumber)
- **Utility:** Smart Paste, Clipboard Scratchpad, Lorem Ipsum
- **Marketing:** UTM Builder, SEO Meta Checker, Schema (JSON-LD) Generator
- **Business:** Rate & Margin Calculators, Invoice/Quote Generator (PDF), Mileage & Expense Log

## 🏗️ Project structure

A pnpm + [Turborepo](https://turborepo.dev) monorepo (see [AGENTS.md](./AGENTS.md) for details).

| Path                         | Package                        | Description                                              |
| ---------------------------- | ------------------------------ | -------------------------------------------------------- |
| `apps/extension`             | `@workspace/extension`         | [WXT](https://wxt.dev) extension: popup shell (Chrome + Firefox, MV3) |
| `apps/web`                   | `@workspace/web`               | [TanStack Start](https://tanstack.com/start) website: tool list + `/tools/<key>` pages |
| `packages/tools`             | `@workspace/tools`             | All tools, their logic, and the tool registry (one copy, used by both apps) |
| `packages/ui`                | `@workspace/ui`                | Tailwind v4 theme + shadcn/ui components                 |
| `packages/eslint-config`, `packages/typescript-config` | `@workspace/*` | Shared configs                          |
| `brand.json`                 | —                              | Single source of truth for name, copy and version        |
| `CHANGELOG.md`               | —                              | What changed per version; rendered at `/changelog` and shown by the extension after updates |

## 🚀 Development

Requires Node 20+ and pnpm.

```bash
pnpm install
cp apps/extension/.env.example apps/extension/.env.local
cp apps/web/.env.example apps/web/.env.local

pnpm dev            # extension + website together
pnpm dev:web        # website only  -> http://localhost:3000
pnpm dev:ext        # extension     -> Chrome
pnpm dev:firefox    # extension     -> Firefox
```

Production builds: `pnpm build` (everything), `pnpm build:ext`, `pnpm build:firefox`, `pnpm build:web`.
Load the unpacked extension from `apps/extension/.output/chrome-mv3` (Chrome/Edge: `chrome://extensions`) or `apps/extension/.output/firefox-mv3/manifest.json` (Firefox: `about:debugging`).

### Adding a tool

1. Component: `packages/tools/src/tools/<key>.tsx` (takes `mode: "popup" | "page"`).
2. Metadata: add an entry to `packages/tools/src/db/tools.ts`.
3. Component registry: add `"<key>"` to `packages/tools/src/tools/index.ts`.

The popup list, the website list, `/tools/<key>` pages and `sitemap.xml` are generated from the registry. See [PLAN.md](./PLAN.md) for the full contract.

## 🔖 Brand and releases

- Edit **`brand.json`**, then run `pnpm sync-brand`. It rewrites the generated `brand.ts` files, package versions and the marked regions of this README. CI fails on drift (`pnpm sync-brand:check`).
- Release with `pnpm release:tag <patch|minor|major|x.y.z>`. It bumps `brand.json`, syncs everything, commits, tags and pushes; the `v*` tag triggers `.github/workflows/release.yml`, which attaches Chrome and Firefox zips to a GitHub Release. Add `--dry-run` to preview.
- Set the repository variable `VITE_WEB_URL` to the production website origin before the first release (the extension's "Open full view" opens it).

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'feat: add some amazing feature'`)
4. Push to the branch and open a Pull Request

Bugs and feature requests: [GitHub Issues](https://github.com/tonmoydeb404/latebro/issues).

## 📝 License

MIT, see [LICENSE](LICENSE).

## 👨‍💻 Developer

**Tonmoy Deb**: [tonmoydeb.com](https://tonmoydeb.com) · [tonmoydeb404@gmail.com](mailto:tonmoydeb404@gmail.com) · [@tonmoydeb404](https://github.com/tonmoydeb404)
