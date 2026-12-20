import type { TTool } from "@workspace/tools/types/tool"

export type HighlightPart = { text: string; hit: boolean }

/** Fields a search looks at, in priority order. */
const haystacks = (t: TTool): string[] => [t.name, t.category, t.description]

const needleOf = (query: string): string => query.trim().toLowerCase()

/** True when any searchable field contains the query (case-insensitive). */
export function toolMatches(t: TTool, query: string): boolean {
  const needle = needleOf(query)
  if (!needle) return true
  return haystacks(t).some((text) => text.toLowerCase().includes(needle))
}

/** Tools matching the query; the full, ordered list on an empty query. */
export function filterTools(tools: TTool[], query: string): TTool[] {
  return tools.filter((t) => toolMatches(t, query))
}

/** Split text into hit / non-hit parts so matches can be marked. */
export function splitHighlight(text: string, query: string): HighlightPart[] {
  const needle = needleOf(query)
  if (!needle) return [{ text, hit: false }]
  const lower = text.toLowerCase()
  const parts: HighlightPart[] = []
  let from = 0
  for (
    let at = lower.indexOf(needle);
    at !== -1;
    at = lower.indexOf(needle, from)
  ) {
    if (at > from) parts.push({ text: text.slice(from, at), hit: false })
    parts.push({ text: text.slice(at, at + needle.length), hit: true })
    from = at + needle.length
  }
  if (from < text.length) parts.push({ text: text.slice(from), hit: false })
  return parts
}
