import tools from "@workspace/tools/tools"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { Suspense } from "react"
import type { PopupEntry } from "../../lib/popup-tools"

type Props = {
  tool: PopupEntry
}

/** The tool brings its own contents; the shell only scrolls them. */
const ToolSection = ({ tool }: Props) => {
  const Component = tools[tool.key as keyof typeof tools]
  return (
    <main className="scroll-thin min-h-0 flex-1 overflow-y-auto bg-card p-4">
      {Component ? (
        <Suspense fallback={<Skeleton className="h-24 w-full" />}>
          <Component />
        </Suspense>
      ) : null}
    </main>
  )
}

export default ToolSection
