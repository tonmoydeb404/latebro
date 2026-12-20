import { Link } from "@tanstack/react-router"
import { clearPendingInput } from "@workspace/tools/lib/site"
import { Button } from "@workspace/ui/components/button"
import { Github } from "lucide-react"

import { Logo } from "~/components/logo"
import { ThemeButton } from "~/components/theme-button"
import { ToolSwitcher } from "~/components/tool-switcher"
import { brand } from "~/lib/brand"

/**
 * Minimal chrome: tool switcher, logo, the open tool's title, then whatever
 * actions that tool contributes, then theme and source.
 */
export function SiteHeader({
  activeKey,
  title,
  setActionsEl,
}: {
  activeKey: string
  /** Open tool's name; empty on the home page. */
  title: string
  setActionsEl: (el: HTMLElement | null) => void
}) {
  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b bg-background px-2">
      <ToolSwitcher activeKey={activeKey} />
      <Link
        to="/"
        onClick={clearPendingInput}
        aria-label={`${brand.name} home`}
        className="flex items-center gap-2 rounded-md focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <span className="text-signal grid size-7 place-items-center rounded-md bg-foreground">
          <Logo className="w-4" />
        </span>
        {!title && (
          <span className="font-semibold tracking-tight">{brand.name}</span>
        )}
      </Link>
      {title && (
        <>
          <span aria-hidden className="text-muted-foreground/60">
            /
          </span>
          <h1 className="truncate text-sm font-semibold">{title}</h1>
        </>
      )}
      <div ref={setActionsEl} className="ml-auto flex items-center gap-1.5" />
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
    </header>
  )
}
