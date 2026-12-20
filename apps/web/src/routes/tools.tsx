import {
  createFileRoute,
  Outlet,
  useRouterState,
} from "@tanstack/react-router"
import { useState } from "react"

import { HeaderActionsContext } from "~/components/header-actions"
import { SiteHeader } from "~/components/site-header"
import { findTool } from "~/tools/registry"

/**
 * Chrome for every tool page, unchanged: header (logo, tool title, the open
 * tool's actions, theme, source) over a full-height workspace. The tool list
 * stays a left sheet, opened with the menu button or ⌘K.
 */
export const Route = createFileRoute("/tools")({
  component: ToolsLayout,
})

function ToolsLayout() {
  const [actionsEl, setActionsEl] = useState<HTMLElement | null>(null)
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const activeKey = pathname.startsWith("/tools/")
    ? decodeURIComponent(pathname.slice("/tools/".length))
    : ""

  return (
    <HeaderActionsContext.Provider value={actionsEl}>
      <div className="flex h-dvh flex-col">
        <a
          href="#tool"
          className="sr-only z-50 rounded-md bg-foreground px-3 py-2 text-sm text-background focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
        >
          Skip to content
        </a>
        <SiteHeader
          activeKey={activeKey}
          title={findTool(activeKey)?.name ?? ""}
          setActionsEl={setActionsEl}
        />
        <main
          id="tool"
          tabIndex={-1}
          className="min-h-0 flex-1 overflow-hidden bg-card outline-none"
        >
          <Outlet />
        </main>
      </div>
    </HeaderActionsContext.Provider>
  )
}
