import type { ReactNode } from "react"

import { StaticPage } from "~/components/static-page"

/** Body copy style for a static section: muted, with key phrases in foreground. */
const sectionBody =
  "space-y-3 text-base leading-relaxed text-muted-foreground [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-foreground [&_strong]:font-medium [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5"

/**
 * A titled page on the shared static chrome (/privacy, /terms): page heading
 * and a lead paragraph — capped at the same width as the home page's header —
 * then the sections.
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
      <header className="max-w-2xl">
        <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          {title}
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-pretty text-muted-foreground">
          {lead}
        </p>
        <p className="mt-6 text-sm text-muted-foreground">
          Last updated {updated}
        </p>
      </header>
      {children}
    </StaticPage>
  )
}

/**
 * One titled section of static copy, laid out like the home page's sections:
 * the title in a fixed left column, the body taking the rest.
 */
export function Section({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <section className="mt-14 grid gap-5 border-t pt-6 md:grid-cols-[11rem_1fr] md:gap-8">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <div className={sectionBody}>{children}</div>
    </section>
  )
}
