import { createFileRoute, Outlet } from "@tanstack/react-router"

import { HomeSidebar } from "~/components/home-sidebar"
import { HomeSearchProvider } from "~/components/home-search"

/**
 * Home-only layout: the tool list sits inline on the left, always visible and
 * not collapsible, so any tool is one click away. The page is fully on the
 * right. Tool pages keep the sheet-based chrome instead (`tools.tsx`).
 */
export const Route = createFileRoute("/_home")({
  component: HomeLayout,
})

function HomeLayout() {
  return (
    <HomeSearchProvider>
      <div className="flex h-dvh flex-col md:flex-row">
        <a
          href="#tool"
          className="sr-only z-50 rounded-md bg-foreground px-3 py-2 text-sm text-background focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
        >
          Skip to content
        </a>
        <HomeSidebar />
        <main
          id="tool"
          tabIndex={-1}
          className="min-h-0 min-w-0 flex-1 overflow-hidden bg-card outline-none"
        >
          <Outlet />
        </main>
      </div>
    </HomeSearchProvider>
  )
}
