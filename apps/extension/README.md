# Extension

WXT + React browser extension (Chrome and Firefox, Manifest V3).

```bash
cp .env.example .env.local
pnpm dev            # Chrome   (from repo root: pnpm dev:ext)
pnpm dev:firefox
pnpm build          # production build -> .output/chrome-mv3
pnpm zip            # store-ready zips -> .output/
```

- `lib/brand.ts` is **generated** from `/brand.json` — edit that file, then run `pnpm sync-brand` at the repo root.
- Shared UI comes from `@workspace/ui`.
