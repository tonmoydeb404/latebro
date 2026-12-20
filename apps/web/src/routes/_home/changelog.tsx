import { createFileRoute } from "@tanstack/react-router"
import { changelog } from "@workspace/tools/lib/changelog"

import { brand } from "~/lib/brand"
import { StaticPage } from "~/components/static-page"

export const Route = createFileRoute("/_home/changelog")({
  head: () => {
    const title = `Changelog | ${brand.name}`
    const description = `What changed in each version of ${brand.name}, newest first. After every update the extension opens this page.`
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    }
  },
  component: ChangelogPage,
})

/** Inline `code` spans from the markdown, rendered as real <code>. */
const inline = (text: string) =>
  text
    .split(/(`[^`]+`)/g)
    .map((part, i) =>
      part.startsWith("`") && part.endsWith("`") && part.length > 2 ? (
        <code
          key={i}
          className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em] text-foreground"
        >
          {part.slice(1, -1)}
        </code>
      ) : (
        part
      ),
    )

function ChangelogPage() {
  return (
    <StaticPage>
      <header className="max-w-2xl">
        <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Changelog
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-pretty text-muted-foreground">
          What changed in each version of {brand.name}, newest first. After
          every update the extension opens this page — the newest entry is on
          top.
        </p>
      </header>

      {changelog.length === 0 && (
        <p className="mt-14 text-muted-foreground">No entries yet.</p>
      )}

      {changelog.map((entry, i) => (
        <section
          key={entry.version}
          className="mt-14 grid gap-5 border-t pt-6 md:grid-cols-[11rem_1fr] md:gap-8"
        >
          <div>
            <h2 className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-lg font-semibold tracking-tight">
              {entry.version}
              {i === 0 && (
                <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
                  Latest
                </span>
              )}
            </h2>
            <p className="mt-1 font-mono text-sm text-muted-foreground">
              {entry.date}
            </p>
          </div>

          <div className="space-y-5">
            {entry.groups.map((group) => (
              <div key={group.title}>
                <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {group.title}
                </h3>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground [&_code]:text-foreground">
                  {group.items.map((item, j) => (
                    <li key={j}>{inline(item)}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      ))}

      <p className="mt-14 text-sm text-muted-foreground">
        The code behind every version is public on{" "}
        <a
          href={`${brand.social.github}/releases`}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-4 hover:text-foreground"
        >
          GitHub Releases
        </a>
        .
      </p>
    </StaticPage>
  )
}
