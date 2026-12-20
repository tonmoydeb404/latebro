import { Link } from "@tanstack/react-router"
import type { ReactNode } from "react"

import { brand } from "~/lib/brand"

const footerLink =
  "underline underline-offset-4 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"

/**
 * Reading column shared by the static pages (/welcome, /changelog,
 * /privacy, /terms, /uninstall). They render inside the home chrome
 * (`_home`), whose sidebar already carries the logo, theme toggle and GitHub
 * link, so this is only the scrolling column — sized exactly like the home
 * page's container — plus a footer that cross-links the other pages. The
 * copy itself stays per page.
 */
export function StaticPage({ children }: { children: ReactNode }) {
  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-5xl px-6 py-12 sm:py-16">
        {children}

        <footer className="mt-16 border-t pt-6">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <Link to="/welcome" className={footerLink}>
              Welcome
            </Link>
            <Link to="/changelog" className={footerLink}>
              Changelog
            </Link>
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
    </div>
  )
}
