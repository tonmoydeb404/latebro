import { Button } from "@workspace/ui/components/button"
import {
  changelogEntryFor,
  latestChangelogEntry,
  type TChangelogEntry,
} from "@workspace/tools/lib/changelog"

import { brand } from "../../lib/brand"
import { PageShell } from "../../lib/page-shell"
import { closeCurrentTab, openSiteTab } from "../../lib/site-tabs"

const EntryBody = ({ entry }: { entry: TChangelogEntry }) =>
  entry.groups.map((group) => (
    <div key={group.title} className="mt-6 first:mt-8">
      <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {group.title}
      </h3>
      <ul className="mt-2 space-y-2">
        {group.items.map((item, i) => (
          <li
            key={i}
            className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground"
          >
            <span
              aria-hidden
              className="mt-[0.55rem] size-1.5 shrink-0 rounded-full bg-muted-foreground/50"
            />
            <span className="min-w-0">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  ))

/** Shown once, right after the extension updates (see background.ts). */
export default function WhatsNewPage() {
  // The version that just arrived; falls back to the newest entry when the
  // changelog has no entry for this release yet.
  const entry = changelogEntryFor(brand.version) ?? latestChangelogEntry()

  return (
    <PageShell>
      <p className="text-sm text-muted-foreground">
        {entry
          ? `Version ${entry.version} · ${entry.date}`
          : `Version ${brand.version}`}
      </p>
      <h2 className="mt-1 text-3xl font-semibold tracking-tight">
        What&apos;s new in {brand.appName}
      </h2>

      {entry ? (
        <EntryBody entry={entry} />
      ) : (
        <p className="mt-8 text-sm leading-relaxed text-muted-foreground">
          No notes for this release yet — the tools all work the way they did.
        </p>
      )}

      <div className="mt-10 flex flex-col gap-2">
        <Button
          size="lg"
          className="h-10 w-full"
          onClick={() => openSiteTab("/changelog")}
        >
          Full changelog on the website
        </Button>
        <Button variant="ghost" className="h-10 w-full" onClick={closeCurrentTab}>
          Close this page
        </Button>
      </div>
    </PageShell>
  )
}
