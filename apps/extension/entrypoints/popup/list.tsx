import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { ArrowUpRight, Search } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { brand } from "../../lib/brand"
import { findEntry, POPUP_ENTRIES, type PopupEntry } from "../../lib/popup-tools"

type Props = {
  recent: string[]
  onSelect: (entry: PopupEntry) => void
}

/** Same row style as the website sidebar: small muted icon, name, no chrome. */
const navItem =
  "h-8 w-full justify-start gap-2.5 rounded-md px-2 font-normal text-foreground"

/**
 * One tool as a row, like the website's tool list. Website-only tools get the
 * external arrow where the website puts its "Extension" badge.
 */
const Row = ({
  entry,
  onSelect,
}: {
  entry: PopupEntry
  onSelect: (entry: PopupEntry) => void
}) => {
  const Icon = entry.icon
  const site = entry.kind === "site"
  return (
    <li>
      <Button
        type="button"
        variant="ghost"
        title={entry.description}
        onClick={() => onSelect(entry)}
        className={navItem}
      >
        <Icon className="text-muted-foreground" aria-hidden />
        <span className="min-w-0 flex-1 truncate text-left">{entry.name}</span>
        {site && (
          <ArrowUpRight
            className="size-3.5 shrink-0 text-muted-foreground"
            aria-hidden
          />
        )}
        {site && <span className="sr-only">Opens on the website in a new tab</span>}
      </Button>
    </li>
  )
}

/** A labelled group of rows, styled like the website's category labels. */
const Group = ({
  label,
  entries,
  onSelect,
}: {
  label: string
  entries: PopupEntry[]
  onSelect: (entry: PopupEntry) => void
}) =>
  entries.length === 0 ? null : (
    <section>
      <p className="px-2 pb-1 text-xs font-medium text-muted-foreground">
        {label}
      </p>
      <ul>
        {entries.map((e) => (
          <Row key={e.key} entry={e} onSelect={onSelect} />
        ))}
      </ul>
    </section>
  )

const ListSection = ({ recent, onSelect }: Props) => {
  const [search, setSearch] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)
  const q = search.trim().toLowerCase()

  // The website advertises "/" to jump to search; the popup keeps it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target as HTMLElement
      if (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)
        return
      e.preventDefault()
      inputRef.current?.focus()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const recentEntries = recent
    .map(findEntry)
    .filter((e): e is PopupEntry => !!e)
  // A tool shown under "Recently used" is not repeated anywhere below.
  const rest = POPUP_ENTRIES.filter((e) => !recent.includes(e.key))
  const here = rest.filter((e) => e.kind === "popup")
  const site = rest.filter((e) => e.kind === "site")
  const results = POPUP_ENTRIES.filter(
    (e) => `${e.name} ${e.description} ${e.key}`.toLowerCase().includes(q)
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 border-b px-3 py-2.5">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            ref={inputRef}
            type="search"
            placeholder="Search tools"
            aria-label="Search tools"
            title="Search tools ( / )"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setSearch("")
            }}
            className="h-8 pl-8"
          />
        </div>
      </div>

      <nav
        aria-label="All tools"
        className="scroll-thin min-h-0 flex-1 overflow-y-auto px-2 py-2"
      >
        {q ? (
          results.length > 0 ? (
            <Group
              label={`${results.length} ${results.length === 1 ? "tool" : "tools"} found`}
              entries={results}
              onSelect={onSelect}
            />
          ) : (
            <p className="px-2 py-6 text-center text-sm text-muted-foreground">
              No tool found for &ldquo;{search.trim()}&rdquo;.
            </p>
          )
        ) : (
          <div className="flex flex-col gap-3">
            <Group
              label="Recently used"
              entries={recentEntries}
              onSelect={onSelect}
            />
            <Group label="Tools" entries={here} onSelect={onSelect} />
            <Group
              label="More on the website"
              entries={site}
              onSelect={onSelect}
            />
          </div>
        )}
      </nav>

      <footer className="flex h-8 shrink-0 items-center gap-1.5 border-t px-2 text-xs text-muted-foreground">
        <span className="min-w-0 flex-1 truncate px-1">
          Everything stays on your computer
        </span>
        <span className="shrink-0">v{brand.version}</span>
      </footer>
    </div>
  )
}

export default ListSection
