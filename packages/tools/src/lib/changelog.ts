import raw from "../../../../CHANGELOG.md?raw"

/**
 * The repo's CHANGELOG.md is the single source for "what's new": the website
 * renders it at /changelog and the extension's update page shows the entry
 * for the current version. It parses the file's simple shape:
 *
 *   ## [1.2.3] - 2026-12-20
 *   ### Added
 *   - Something new.
 */

export type TChangelogGroup = { title: string; items: string[] }

export type TChangelogEntry = {
  version: string
  date: string
  groups: TChangelogGroup[]
}

const VERSION_LINE = /^##\s*\[([^\]]+)\]\s*-\s*(.+?)\s*$/

/**
 * Parses CHANGELOG.md content (the Keep-a-Changelog subset this repo uses)
 * into entries, in file order (newest first).
 */
export const parseChangelog = (md: string): TChangelogEntry[] => {
  const entries: TChangelogEntry[] = []
  let entry: TChangelogEntry | null = null
  let group: TChangelogGroup | null = null

  // Skip entries with no groups: they would render as an empty version.
  const push = () => {
    if (entry && entry.groups.length) entries.push(entry)
  }

  for (const line of md.split("\n")) {
    const version = line.match(VERSION_LINE)
    if (version) {
      push()
      entry = { version: version[1], date: version[2], groups: [] }
      group = null
      continue
    }
    if (!entry) continue // the file's title and intro, before the first version
    const heading = line.match(/^###\s+(.+?)\s*$/)
    if (heading) {
      group = { title: heading[1], items: [] }
      entry.groups.push(group)
      continue
    }
    const item = line.match(/^-\s+(.+?)\s*$/)
    if (item && group) group.items.push(item[1])
  }
  push()
  return entries
}

/** Parsed at build time: the markdown ships inside the bundle, never fetched. */
export const changelog: TChangelogEntry[] = parseChangelog(raw)

/** The entry for a released version, e.g. the one behind the update page. */
export const changelogEntryFor = (
  version: string,
): TChangelogEntry | undefined => changelog.find((e) => e.version === version)

/** Newest entry, the fallback when a version has no entry yet. */
export const latestChangelogEntry = (): TChangelogEntry | undefined =>
  changelog.at(0)
