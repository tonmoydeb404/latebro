import type { TTool } from "@workspace/tools/types/tool"

import { toolList } from "~/tools/registry"

// Most-reached-for groups first; anything unlisted follows in registry order.
const CATEGORY_ORDER = [
  "Development",
  "Data",
  "Utility",
  "Design",
  "Security",
  "Business",
  "Marketing",
]

const rank = (c: string) => {
  const i = CATEGORY_ORDER.indexOf(c)
  return i === -1 ? CATEGORY_ORDER.length : i
}

/** Tools grouped by category, in display order. Optionally filtered. */
export function groupTools(
  match: (t: TTool) => boolean = () => true
): [string, TTool[]][] {
  const map = new Map<string, TTool[]>()
  for (const t of toolList) {
    if (!match(t)) continue
    map.set(t.category, [...(map.get(t.category) ?? []), t])
  }
  return [...map.entries()].sort((a, b) => rank(a[0]) - rank(b[0]))
}
