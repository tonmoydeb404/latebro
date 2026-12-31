import { webUrl } from "~/lib/env"

const site = webUrl.replace(/\/$/, "")

/**
 * The per-page head tags: title, description, canonical URL and their Open
 * Graph twins. Site-wide tags (image, site name, card type) live in the root
 * route and are inherited.
 */
export function seo({
  title,
  description,
  path,
}: {
  title: string
  description: string
  path: string
}) {
  const url = `${site}${path}`
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
    ],
    links: [{ rel: "canonical", href: url }],
  }
}
