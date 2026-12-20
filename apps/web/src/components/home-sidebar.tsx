import { Link } from "@tanstack/react-router"
import { clearPendingInput } from "@workspace/tools/lib/site"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import {
  FileText,
  Github,
  History,
  House,
  Search,
  Shield,
  Sparkles,
} from "lucide-react"

import { Highlight } from "~/components/highlight"
import { useHomeSearch } from "~/components/home-search"
import { Logo } from "~/components/logo"
import { ThemeButton } from "~/components/theme-button"
import { groupTools } from "~/lib/categories"
import { brand } from "~/lib/brand"
import { isExtensionTool } from "~/lib/extension"
import { filterTools } from "~/lib/tool-search"

const homeLink =
  "flex items-center gap-2 rounded-md focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"

const navItem =
  "flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"

/** The static pages, one click away from every page of the home chrome. */
const PAGES = [
  { to: "/welcome", label: "Welcome", icon: Sparkles },
  { to: "/changelog", label: "Changelog", icon: History },
  { to: "/privacy", label: "Privacy", icon: Shield },
  { to: "/terms", label: "Terms", icon: FileText },
] as const

/**
 * Home chrome: a permanent, non-collapsible list of every tool on the left,
 * with the logo top-left. The list filters live from the shared home search,
 * marking what matched. On phones the sidebar gives way to a slim top bar;
 * the page itself still lists every tool, so nothing is lost.
 */
export function HomeSidebar() {
  const { query, setQuery, registerInput, clearQuery } = useHomeSearch()
  const searching = query.trim() !== ""
  const groups = groupTools()
    .map(([category, list]) => [category, filterTools(list, query)] as const)
    .filter(([, list]) => list.length > 0)

  return (
    <>
      <header className="flex h-12 shrink-0 items-center gap-2 border-b bg-background px-2 md:hidden">
        <Link to="/" aria-label={`${brand.name} home`} className={homeLink}>
          <Logo className="size-7 shrink-0" />
          <span className="font-semibold tracking-tight">{brand.name}</span>
        </Link>
        <div className="ml-auto flex items-center gap-1.5">
          <ThemeButton />
          <Button variant="ghost" size="icon" asChild>
            <a
              href={brand.social.github}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Source on GitHub"
            >
              <Github />
            </a>
          </Button>
        </div>
      </header>

      <aside className="hidden w-60 shrink-0 flex-col border-r bg-background md:flex">
        <div className="flex h-12 shrink-0 items-center border-b px-3">
          <Link to="/" aria-label={`${brand.name} home`} className={homeLink}>
            <Logo className="size-7 shrink-0" />
            <span className="font-semibold tracking-tight">{brand.name}</span>
          </Link>
        </div>
        <div className="shrink-0 border-b px-3 py-2.5">
          <div className="relative">
            <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={(el) => registerInput("sidebar", el)}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") clearQuery()
              }}
              placeholder="Search tools"
              aria-label="Search tools"
              title="Search tools ( / )"
              className="h-8 pl-8"
            />
          </div>
        </div>
        <nav
          aria-label="All tools"
          className="scroll-thin min-h-0 flex-1 overflow-y-auto px-2 py-2"
        >
          {!searching && (
            <Link to="/" className={navItem}>
              <House className="size-4 shrink-0 text-muted-foreground" />
              Home
            </Link>
          )}
          {groups.map(([category, list]) => (
            <div key={category} className="mt-3">
              <p className="px-2 pb-1 text-xs font-medium text-muted-foreground">
                <Highlight text={category} query={query} />
              </p>
              <ul>
                {list.map((t) => {
                  const Icon = t.icon
                  return (
                    <li key={t.key}>
                      <Link
                        to="/tools/$key"
                        params={{ key: t.key }}
                        onClick={clearPendingInput}
                        className={navItem}
                      >
                        <Icon className="size-4 shrink-0 text-muted-foreground" />
                        <span className="truncate">
                          <Highlight text={t.name} query={query} />
                        </span>
                        {isExtensionTool(t) && (
                          <Badge
                            variant="secondary"
                            className="ml-auto shrink-0"
                          >
                            Extension
                          </Badge>
                        )}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
          {!searching && (
            <div className="mt-3 border-t pt-3">
              <p className="px-2 pb-1 text-xs font-medium text-muted-foreground">
                Pages
              </p>
              <ul>
                {PAGES.map((p) => {
                  const Icon = p.icon
                  return (
                    <li key={p.to}>
                      <Link to={p.to} className={navItem}>
                        <Icon className="size-4 shrink-0 text-muted-foreground" />
                        {p.label}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
          {searching && groups.length === 0 && (
            <p className="px-2 py-6 text-center text-sm text-muted-foreground">
              No tool found.
            </p>
          )}
        </nav>
        <div className="flex items-center gap-1.5 border-t px-2 py-2">
          <span className="min-w-0 flex-1 truncate px-1 text-xs text-muted-foreground">
            v{brand.version}
          </span>
          <ThemeButton />
          <Button variant="ghost" size="icon" asChild>
            <a
              href={brand.social.github}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Source on GitHub"
            >
              <Github />
            </a>
          </Button>
        </div>
      </aside>
    </>
  )
}
