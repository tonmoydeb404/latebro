import { Link } from "@tanstack/react-router"
import { clearPendingInput } from "@workspace/tools/lib/site"
import { Badge } from "@workspace/ui/components/badge"

import { isExtensionTool } from "~/lib/extension"
import { findTool } from "~/tools/registry"

/**
 * Tool entries in the same form as the home page list: icon, name,
 * description, and the whole entry is the link.
 */
export function RelatedTools({
  keys,
  title = "Related tools",
}: {
  keys: string[]
  title?: string
}) {
  const list = keys.map((k) => findTool(k)).filter((t) => !!t)
  if (list.length === 0) return null
  return (
    <section aria-labelledby="related-tools" className="border-t pt-6">
      <h2 id="related-tools" className="text-lg font-semibold tracking-tight">
        {title}
      </h2>
      <ul className="-mx-3 mt-4 grid gap-x-4 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((t) => {
          const Icon = t.icon
          return (
            <li key={t.key}>
              <Link
                to="/tools/$key"
                params={{ key: t.key }}
                onClick={clearPendingInput}
                className="group flex items-start gap-3 rounded-lg p-3 transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-md border bg-background text-primary transition-colors group-hover:border-primary/40">
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0">
                  <h3 className="flex items-center gap-2 text-sm font-medium">
                    {t.name}
                    {isExtensionTool(t) && (
                      <Badge variant="secondary">Extension</Badge>
                    )}
                  </h3>
                  <p className="mt-1 text-sm leading-snug text-muted-foreground">
                    {t.description}
                  </p>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
