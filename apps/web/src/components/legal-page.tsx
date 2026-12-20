import type { ReactNode } from "react"

import { StaticPage } from "~/components/static-page"

/** Body copy style for a static section: muted, with key phrases in foreground. */
const sectionBody =
  "mt-3 space-y-3 text-base leading-relaxed text-muted-foreground [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-foreground [&_strong]:font-medium [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5"

/**
 * A titled page on the shared static chrome (/privacy, /terms): page heading,
 * a lead paragraph and a "last updated" line, then the sections.
 */
export function LegalPage({
  title,
  lead,
  updated,
  children,
}: {
  title: string
  lead: string
  updated: string
  children: ReactNode
}) {
  return (
    <StaticPage>
      <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
        {title}
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-pretty text-muted-foreground">
        {lead}
      </p>
      <p className="mt-6 text-sm text-muted-foreground">
        Last updated {updated}
      </p>
      <div className="[&>section:first-of-type]:mt-12">{children}</div>
    </StaticPage>
  )
}

/** One titled section of static copy. */
export function Section({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <section className="mt-10 border-t pt-8">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <div className={sectionBody}>{children}</div>
    </section>
  )
}
