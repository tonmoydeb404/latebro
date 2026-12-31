import { createFileRoute, Link } from "@tanstack/react-router"
import { toolList as tools } from "~/tools/registry"
import { clearPendingInput } from "@workspace/tools/lib/site"
import { Badge } from "@workspace/ui/components/badge"
import { Input } from "@workspace/ui/components/input"
import { Search } from "lucide-react"

import { Highlight } from "~/components/highlight"
import { useHomeSearch } from "~/components/home-search"
import { brand } from "~/lib/brand"
import { seo } from "~/lib/seo"
import { groupTools } from "~/lib/categories"
import { webUrl } from "~/lib/env"
import { isExtensionTool } from "~/lib/extension"
import { filterTools } from "~/lib/tool-search"

const BLURBS: Record<string, string> = {
  Development: "Format, decode and test the things you debug every day.",
  Data: "Open, clean and merge spreadsheets without uploading them.",
  Encoding: "Convert text to and from common encodings.",
  Security: "Passwords, hashes and signatures, generated locally.",
  Utility: "Placeholder text and a scratchpad for everything else.",
  Design: "Colors, fonts and screenshots from the page you are on.",
  Marketing: "Links, metadata and structured data for search.",
  Business: "Rates, margins, invoices and expenses.",
}

const TRUST = [
  {
    title: "Stays on your device",
    body: "Tokens, payloads and spreadsheets are processed in this tab and never sent anywhere.",
  },
  {
    title: "No account, no ads",
    body: "Open a tool and use it. There is nothing to sign up for.",
  },
  {
    title: "Open source",
    body: "The code is public, so the privacy claim is something you can check.",
  },
]

export const Route = createFileRoute("/_home/")({
  head: () => {
    const site = webUrl.replace(/\/$/, "")
    return {
      ...seo({
        title: brand.title,
        description: brand.description.full,
        path: "/",
      }),
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: `${brand.name} tools`,
            itemListElement: tools.map((t, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: t.name,
              description: t.description,
              url: `${site}/tools/${t.key}`,
            })),
          }),
        },
      ],
    }
  },
  component: Home,
})

function Home() {
  const { query, setQuery, registerInput, clearQuery } = useHomeSearch()
  const searching = query.trim() !== ""
  const groups = groupTools()
    .map(([category, list]) => [category, filterTools(list, query)] as const)
    .filter(([, list]) => list.length > 0)
  const resultCount = groups.reduce((n, [, list]) => n + list.length, 0)

  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-5xl px-6 py-12 sm:py-16">
        <header className="max-w-2xl">
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            {brand.tagline}.
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            {tools.length} small tools for formatting, decoding, converting and
            drafting. Nothing you paste or open leaves your device.
          </p>
        </header>

        <div className="mt-8">
          <div className="relative">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={(el) => registerInput("page", el)}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") clearQuery()
              }}
              placeholder="Search tools"
              aria-label="Search tools"
              title="Search tools ( / )"
              className="h-10 pl-9 text-base md:text-base"
            />
          </div>
          {searching && (
            <p
              aria-live="polite"
              className="mt-2 text-sm text-muted-foreground"
            >
              {resultCount} of {tools.length} tools{" "}
              {resultCount === 1 ? "matches" : "match"} &ldquo;
              {query.trim()}&rdquo;
            </p>
          )}
        </div>

        {searching && groups.length === 0 ? (
          <div className="mt-14 border-t pt-10">
            <p className="font-display text-2xl font-semibold tracking-tight">
              No tool matches &ldquo;{query.trim()}&rdquo;.
            </p>
            <p className="mt-2 text-muted-foreground">
              Search covers tool names, categories and descriptions. Try a
              shorter word.
            </p>
          </div>
        ) : (
          <div className="mt-14 space-y-14">
            {groups.map(([category, list]) => (
              <section
                key={category}
                aria-labelledby={`cat-${category}`}
                className="grid gap-5 border-t pt-6 md:grid-cols-[11rem_1fr] md:gap-8"
              >
                <div>
                  <h2
                    id={`cat-${category}`}
                    className="text-lg font-semibold tracking-tight"
                  >
                    <Highlight text={category} query={query} />
                  </h2>
                  <p className="mt-1 text-sm leading-snug text-muted-foreground">
                    {BLURBS[category]}
                  </p>
                </div>
                <ul className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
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
                              <span className="min-w-0">
                                <Highlight text={t.name} query={query} />
                              </span>
                              {isExtensionTool(t) && (
                                <Badge variant="secondary">Extension</Badge>
                              )}
                            </h3>
                            <p className="mt-0.5 text-sm leading-snug text-muted-foreground">
                              <Highlight text={t.description} query={query} />
                            </p>
                          </span>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}

        {!searching && (
          <>
            <section className="mt-16 grid gap-8 border-t pt-10 sm:grid-cols-3">
              {TRUST.map((t) => (
                <div key={t.title}>
                  <h2 className="font-semibold">{t.title}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {t.body}
                  </p>
                </div>
              ))}
            </section>

            <p className="mt-14 text-sm text-muted-foreground">
              {brand.name} v{brand.version} ·{" "}
              <Link
                to="/privacy"
                className="underline underline-offset-4 hover:text-foreground"
              >
                Privacy
              </Link>{" "}
              ·{" "}
              <Link
                to="/terms"
                className="underline underline-offset-4 hover:text-foreground"
              >
                Terms
              </Link>{" "}
              ·{" "}
              <Link
                to="/changelog"
                className="underline underline-offset-4 hover:text-foreground"
              >
                Changelog
              </Link>{" "}
              ·{" "}
              <a
                href={brand.social.github}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 hover:text-foreground"
              >
                Source
              </a>{" "}
              · by{" "}
              <a
                href={brand.developer.website}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 hover:text-foreground"
              >
                {brand.developer.name}
              </a>
            </p>
          </>
        )}
      </div>
    </div>
  )
}
