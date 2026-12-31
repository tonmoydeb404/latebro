import tools from "@workspace/tools/tools"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { Suspense, useEffect, useState } from "react"
import { checkPageAccess, type PageAccess } from "../../lib/page-access"
import type { PopupEntry } from "../../lib/popup-tools"
import { AccessGuide } from "./access-guide"

type Props = {
  tool: PopupEntry
}

/** Tools that read the current tab, so they need the browser to allow it. */
const NEEDS_PAGE = new Set([
  "color-picker",
  "font-inspector",
  "page-screenshot",
  "page-to-markdown",
  "seo-meta-checker",
])

/** The tool brings its own contents; the shell only scrolls them. */
const ToolSection = ({ tool }: Props) => {
  const Component = tools[tool.key as keyof typeof tools]
  const needsPage = NEEDS_PAGE.has(tool.key)
  const [access, setAccess] = useState<PageAccess | null>(
    needsPage ? null : "ok"
  )
  const [anyway, setAnyway] = useState(false)

  useEffect(() => {
    if (!needsPage) return
    checkPageAccess()
      .then(setAccess)
      .catch(() => setAccess("ok")) // let the tool report its own error
  }, [needsPage])

  return (
    <main className="scroll-thin min-h-0 flex-1 overflow-y-auto bg-card p-4">
      {access === null ? (
        <Skeleton className="h-24 w-full" />
      ) : access !== "ok" && !anyway ? (
        <AccessGuide
          access={access}
          // Saved colors are still useful when the page is off limits.
          onDismiss={
            tool.key === "color-picker" ? () => setAnyway(true) : undefined
          }
          dismissLabel="Show my saved colors"
        />
      ) : Component ? (
        <Suspense fallback={<Skeleton className="h-24 w-full" />}>
          <Component />
        </Suspense>
      ) : null}
    </main>
  )
}

export default ToolSection
