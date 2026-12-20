import {
  Camera,
  FileCode2,
  FileDown,
  FileText,
  Fingerprint,
  Globe,
  Moon,
  Notebook,
  Pipette,
  Receipt,
  RefreshCw,
  ScanSearch,
  Search,
  Table,
  Type,
  Unlock,
  ArrowUpRight,
  type LucideIcon,
} from "lucide-react"
import type { CSSProperties } from "react"
import { useEffect, useRef, useState } from "react"
import { brand } from "~/lib/brand"
import { BrandMark } from "./logo"

/**
 * Light-theme token values pinned onto the popup subtree — the mock uses the
 * site's Tailwind tokens, and exported PNGs must look identical regardless of
 * the site's light/dark mode. Values mirror the light tokens in theme.css.
 */
const LIGHT_TOKENS = {
  "--background": "oklch(0.965 0.012 85)",
  "--foreground": "oklch(0.2 0.025 265)",
  "--card": "oklch(0.985 0.008 85)",
  "--card-foreground": "oklch(0.2 0.025 265)",
  "--primary": "oklch(0.4 0.11 160)",
  "--primary-foreground": "oklch(0.97 0.012 85)",
  "--secondary": "oklch(0.93 0.015 85)",
  "--secondary-foreground": "oklch(0.25 0.025 265)",
  "--muted": "oklch(0.93 0.015 85)",
  "--muted-foreground": "oklch(0.48 0.02 265)",
  "--accent": "oklch(0.92 0.025 130)",
  "--accent-foreground": "oklch(0.25 0.025 265)",
  "--border": "oklch(0.86 0.016 85)",
  "--input": "oklch(0.82 0.018 85)",
  "--ring": "oklch(0.4 0.11 160)",
  "--radius": "0.375rem",
} as CSSProperties

type Row = { icon: LucideIcon; name: string; site?: boolean }

/**
 * The popup's list, copied from apps/extension/entrypoints/popup (names,
 * groups and row order). It is a static mock: `full` renders the complete
 * list (~620px tall, like a scrolled popup); the default compact variant
 * shows the top of the list (~470px) so frames don't turn into popup-with-a-
 * bit-of-padding.
 */
const TOOLS: Row[] = [
  { icon: Pipette, name: "Color Picker" },
  { icon: Type, name: "Font Finder" },
  { icon: Camera, name: "Page Screenshot" },
  { icon: FileDown, name: "Page to Markdown" },
  { icon: RefreshCw, name: "DNS Flush" },
  { icon: Fingerprint, name: "Password Maker" },
  { icon: Notebook, name: "Notes" },
  { icon: ScanSearch, name: "Open Graph Preview" },
  { icon: FileText, name: "Lorem Ipsum Generator" },
]

const SITE_TOOLS: Row[] = [
  { icon: FileCode2, name: "JSON Formatter", site: true },
  { icon: Table, name: "CSV Viewer", site: true },
  { icon: Unlock, name: "Token Reader", site: true },
  { icon: Receipt, name: "Invoice & Quote Generator", site: true },
]

const Group = ({ label, rows }: { label: string; rows: Row[] }) => (
  <section>
    <p className="px-2 pb-1 text-xs font-medium text-muted-foreground">
      {label}
    </p>
    <ul>
      {rows.map((row) => (
        <li key={row.name}>
          <div className="flex h-8 w-full items-center justify-start gap-2.5 rounded-md px-2 font-normal text-foreground">
            <row.icon
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden
            />
            <span className="min-w-0 flex-1 truncate text-left text-sm">
              {row.name}
            </span>
            {row.site && (
              <ArrowUpRight
                className="size-3.5 shrink-0 text-muted-foreground"
                aria-hidden
              />
            )}
          </div>
        </li>
      ))}
    </ul>
  </section>
)

/**
 * The extension popup at its real 360px width — same chrome as
 * apps/extension/entrypoints/popup: 48px header, search, grouped tool list,
 * privacy footer. `maxHeight` scales the whole card down to fit a frame.
 */
export const PopupMock = ({
  full = false,
  maxHeight,
}: {
  full?: boolean
  maxHeight?: number
}) => {
  const innerRef = useRef<HTMLDivElement>(null)
  const [natural, setNatural] = useState({ w: 0, h: 0 })

  useEffect(() => {
    const el = innerRef.current
    if (!el) return
    const update = () => setNatural({ w: el.offsetWidth, h: el.offsetHeight })
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const scale = maxHeight ? Math.min(1, maxHeight / Math.max(natural.h, 1)) : 1

  return (
    <div style={{ width: natural.w * scale, height: natural.h * scale }}>
      <div
        ref={innerRef}
        className="flex w-[360px] flex-col overflow-hidden rounded-xl border bg-background text-foreground shadow-[0_40px_80px_-32px_rgba(20,23,31,0.4)]"
        style={{
          ...LIGHT_TOKENS,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          visibility: natural.w > 0 ? "visible" : "hidden",
        }}
      >
        {/* Header — same markup as the popup's HeaderSection */}
        <header className="flex h-12 shrink-0 items-center gap-2 border-b bg-background px-2">
          <BrandMark size={28} />
          <h1 className="flex-1 font-semibold tracking-tight">Latebro</h1>
          <span
            className="grid size-8 place-items-center rounded-md text-muted-foreground"
            aria-hidden="true"
          >
            <Moon className="size-4" />
          </span>
          <span
            className="grid size-8 place-items-center rounded-md text-muted-foreground"
            aria-hidden="true"
          >
            <Globe className="size-4" />
          </span>
        </header>

        {/* Search — same markup as ListSection */}
        <div className="shrink-0 border-b px-3 py-2.5">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <div className="flex h-8 w-full items-center rounded-md border border-input bg-transparent pr-3 pl-8 text-sm text-muted-foreground">
              Search tools
            </div>
          </div>
        </div>

        <nav aria-hidden="true" className="min-h-0 flex-1 px-2 py-2">
          <div className="flex flex-col gap-3">
            <Group label="Tools" rows={full ? TOOLS : TOOLS.slice(0, 6)} />
            <Group
              label="More on the website"
              rows={full ? SITE_TOOLS : SITE_TOOLS.slice(0, 2)}
            />
          </div>
        </nav>

        {/* Footer — same markup as ListSection's footer */}
        <footer className="flex h-8 shrink-0 items-center gap-1.5 border-t px-2 text-xs text-muted-foreground">
          <span className="min-w-0 flex-1 truncate px-1">
            Everything stays on your computer
          </span>
          <span className="shrink-0">v{brand.version}</span>
        </footer>
      </div>
    </div>
  )
}
