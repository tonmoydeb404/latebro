import {
  ClientOnly,
  createFileRoute,
  Link,
  notFound,
} from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { Spinner } from "@workspace/ui/components/spinner"
import { Suspense } from "react"

import { brand } from "~/lib/brand"
import { browserLabel, isExtensionTool } from "~/lib/extension"
import { findTool, toolComponents } from "~/tools/registry"

export const Route = createFileRoute("/tools/$key")({
  beforeLoad: ({ params }) => {
    if (!findTool(params.key)) throw notFound()
  },
  head: ({ params }) => {
    const meta = findTool(params.key)
    if (!meta) return {}
    const title = `${meta.name} | ${brand.name}`
    const readsTab = (meta.permissions ?? []).includes("activeTab")
    const how =
      readsTab
        ? "It reads only the tab you click it on; nothing is uploaded."
        : "It works in your browser; nothing is uploaded."
    const description = isExtensionTool(meta)
      ? `${meta.description}, in the ${brand.name} extension for ${browserLabel(meta).join(" and ")}. ${how}`
      : `${meta.description}. Runs in your browser; nothing is uploaded.`
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    }
  },
  component: ToolPage,
  notFoundComponent: ToolNotFound,
})

function Loading() {
  return (
    <div className="grid h-full place-items-center text-muted-foreground">
      <Spinner />
    </div>
  )
}

function ToolPage() {
  const { key } = Route.useParams()
  const meta = findTool(key)
  const Component = toolComponents[key]
  if (!meta || !Component) return <ToolNotFound />

  // Extension-only tools are static landing pages: safe to server-render, so
  // crawlers see the real content.
  if (isExtensionTool(meta)) {
    return (
      <>
        <p className="sr-only">{meta.description}</p>
        <Suspense fallback={<Loading />}>
          <Component key={key} mode="page" />
        </Suspense>
      </>
    )
  }

  return (
    <>
      {/* SEO: the visible title lives in the header; the description stays readable to crawlers. */}
      <p className="sr-only">{meta.description}</p>
      {/* Tools read localStorage / window.location, so they render client-side only. */}
      <ClientOnly fallback={<Loading />}>
        <Suspense fallback={<Loading />}>
          <Component key={key} mode="page" />
        </Suspense>
      </ClientOnly>
    </>
  )
}

function ToolNotFound() {
  const { key } = Route.useParams()
  return (
    <div className="mx-auto flex max-w-xl flex-col items-start gap-4 px-5 py-20">
      <h1 className="text-4xl font-semibold tracking-tight">No such tool.</h1>
      <p className="text-muted-foreground">
        There is no tool called &quot;{key}&quot;.
      </p>
      <Button asChild>
        <Link to="/">Browse all tools</Link>
      </Button>
    </div>
  )
}
