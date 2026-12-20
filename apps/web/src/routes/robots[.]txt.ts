import { createFileRoute } from "@tanstack/react-router"

import { webUrl } from "~/lib/env"

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: () =>
        new Response(
          `User-agent: *\nAllow: /\nSitemap: ${webUrl.replace(/\/$/, "")}/sitemap.xml\n`,
          { headers: { "Content-Type": "text/plain; charset=utf-8" } }
        ),
    },
  },
})
