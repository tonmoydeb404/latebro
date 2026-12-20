import { Link } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { Github } from "lucide-react"
import type { ReactNode } from "react"

import { brand } from "~/lib/brand"
import { Logo } from "~/components/logo"
import { ThemeButton } from "~/components/theme-button"

const homeLink =
  "flex items-center gap-2 rounded-md focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"

const footerLink =
  "underline underline-offset-4 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"

/** Body copy style for a legal section: muted, with key phrases in foreground. */
const sectionBody =
  "mt-3 space-y-3 text-base leading-relaxed text-muted-foreground [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-foreground [&_strong]:font-medium [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5"

/**
 * Chrome for the static legal pages (/privacy, /terms): the slim header the
 * home chrome uses, a narrow reading column, and a footer cross-linking the
 * other static pages. The copy itself stays per page.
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
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="flex h-12 shrink-0 items-center gap-2 border-b px-4">
        <Link to="/" aria-label={`${brand.name} home`} className={homeLink}>
          <Logo className="size-7 shrink-0" />
          <span className="font-semibold tracking-tight">{brand.name}</span>
        </Link>
        <div className="ml-auto flex items-center gap-1.5">
          <ThemeButton />
          <Button variant="ghost" size="icon" asChild>
            <a
              href={brand.social.github}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Source on GitHub"
            >
              <Github />
            </a>
          </Button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-12 sm:py-16">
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
      </main>

      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-2xl flex-wrap items-center gap-x-4 gap-y-1 px-6 py-6 text-sm text-muted-foreground">
          <Link to="/privacy" className={footerLink}>
            Privacy
          </Link>
          <Link to="/terms" className={footerLink}>
            Terms
          </Link>
          <a
            href={brand.social.github}
            target="_blank"
            rel="noopener noreferrer"
            className={footerLink}
          >
            Source
          </a>
          <span className="ml-auto">
            © {new Date().getFullYear()} {brand.developer.name}
          </span>
        </div>
      </footer>
    </div>
  )
}

/** One titled section of legal copy. */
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
