import { createFileRoute } from "@tanstack/react-router"
import { changelog } from "@workspace/tools/lib/changelog"

import { brand } from "~/lib/brand"
import { StaticPage } from "~/components/static-page"

export const Route = createFileRoute("/changelog")({
  head: () => {
    const title = `Changelog | ${brand.name}`
    const description = `What changed in each version of ${brand.name}, newest first. The extension opens its own "What's new" page after every update.`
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
      <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
        Changelog
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-pretty text-muted-foreground">
        What changed in each version of {brand.name}, newest first. The
        extension shows its newest entry on its own &ldquo;What&apos;s
        new&rdquo; page after every update.
      </p>

      {changelog.length === 0 && (
        <p className="mt-10 text-muted-foreground">No entries yet.</p>
      )}

      {changelog.map((entry, i) => (
        <section key={entry.version} className="mt-10 border-t pt-8">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="text-xl font-semibold tracking-tight">
              {entry.version}
            </h2>
            {i === 0 && (
              <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
                Latest
              </span>
            )}
            <span className="ml-auto font-mono text-sm text-muted-foreground">
              {entry.date}
            </span>
          </div>

          {entry.groups.map((group) => (
            <div key={group.title} className="mt-5">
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
        </section>
      ))}

      <p className="mt-12 text-sm text-muted-foreground">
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
