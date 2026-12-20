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

/**
 * Chrome shared by the static pages (/privacy, /terms, /changelog,
 * /uninstall): the slim header the home chrome uses, a narrow reading
 * column, and a footer cross-linking the other static pages. The copy
 * itself stays per page.
 */
export function StaticPage({ children }: { children: ReactNode }) {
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
        {children}
      </main>

      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-2xl flex-wrap items-center gap-x-4 gap-y-1 px-6 py-6 text-sm text-muted-foreground">
          <Link to="/privacy" className={footerLink}>
            Privacy
          </Link>
          <Link to="/terms" className={footerLink}>
            Terms
          </Link>
          <Link to="/changelog" className={footerLink}>
            Changelog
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
