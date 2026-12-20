import { createFileRoute } from "@tanstack/react-router"
import { toolList as tools } from "~/tools/registry"

import { webUrl } from "~/lib/env"

// Generated from the tool registry, so new tools are listed automatically.
export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: () => {
        const site = webUrl.replace(/\/$/, "")
        const paths = [
          "/",
          "/welcome",
          "/privacy",
          "/terms",
          "/changelog",
          "/screenshots",
          ...tools.map((t) => `/tools/${t.key}`),
        ]
        const urls = paths
          .map((p) => `  <url><loc>${site}${p}</loc></url>`)
          .join("\n")
        return new Response(
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
          { headers: { "Content-Type": "application/xml; charset=utf-8" } }
        )
      },
    },
  },
})
