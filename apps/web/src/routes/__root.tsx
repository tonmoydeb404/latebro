import {
  createRootRoute,
  HeadContent,
  Link,
  Outlet,
  Scripts,
  useNavigate,
} from "@tanstack/react-router"
import { NavContext } from "@workspace/tools/lib/nav"
import { Toaster } from "@workspace/ui/components/sonner"
import { TooltipProvider } from "@workspace/ui/components/tooltip"
import type { ReactNode } from "react"

import { ThemeProvider } from "~/components/theme-provider"
import { brand } from "~/lib/brand"
import { webUrl } from "~/lib/env"
import appCss from "~/styles.css?url"

const ogImageUrl = `${webUrl.replace(/\/$/, "")}${brand.ogImage.path}`

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: brand.title },
      { name: "description", content: brand.description.full },
      { name: "keywords", content: brand.keywords.join(", ") },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: brand.name },
      { property: "og:title", content: brand.title },
      { property: "og:description", content: brand.description.short },
      { property: "og:image", content: ogImageUrl },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: String(brand.ogImage.width) },
      { property: "og:image:height", content: String(brand.ogImage.height) },
      { property: "og:image:alt", content: brand.ogImage.alt },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/svg+xml", href: "/logo.svg" },
    ],
  }),
  component: RootComponent,
  notFoundComponent: NotFound,
})

/**
 * Global providers only. Each surface brings its own chrome: the home layout
 * (`_home.tsx`) has an inline sidebar, the tools layout (`tools.tsx`) has the
 * header with the sheet-based tool switcher.
 */
function RootComponent() {
  const navigate = useNavigate()

  return (
    // Tool-to-tool navigation keeps its handoff, so it must not clear the
    // pending input.
    <NavContext.Provider
      value={{
        openTool: (key) => navigate({ to: "/tools/$key", params: { key } }),
      }}
    >
      <RootDocument>
        <TooltipProvider delayDuration={300}>
          <Outlet />
          <Toaster />
        </TooltipProvider>
      </RootDocument>
    </NavContext.Provider>
  )
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
        <Scripts />
      </body>
    </html>
  )
}

function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-start gap-4 px-5 py-20">
      <p className="font-mono text-sm text-muted-foreground">404</p>
      <h1 className="font-display text-5xl font-semibold tracking-tight">
        Nothing here.
      </h1>
      <p className="text-muted-foreground">
        That page doesn&apos;t exist. The tools do, though.
      </p>
      <Link
        to="/"
        className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background hover:opacity-85"
      >
        Browse all tools
      </Link>
    </div>
  )
}
