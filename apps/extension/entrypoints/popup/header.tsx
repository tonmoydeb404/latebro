import { Button } from "@workspace/ui/components/button"
import { SITE_URL } from "@workspace/tools/lib/site"
import { ArrowLeft, ExternalLink, Globe, Moon, Sun } from "lucide-react"
import { brand } from "../../lib/brand"
import type { PopupEntry } from "../../lib/popup-tools"
import { Logo } from "./logo"
import type { Theme } from "./theme"

type Props = {
  tool: PopupEntry | null
  theme: Theme
  onToggleTheme: () => void
  onBack: () => void
  onOpenWebsite: (key: string) => void
}

/** The website's header chrome, scaled to the popup: 48px, hairline below. */
const HeaderSection = ({
  tool,
  theme,
  onToggleTheme,
  onBack,
  onOpenWebsite,
}: Props) => (
  <header className="flex h-12 shrink-0 items-center gap-2 border-b bg-background px-2">
    {tool ? (
      <>
        <Button variant="ghost" size="icon" onClick={onBack} title="All tools">
          <ArrowLeft />
          <span className="sr-only">Back to all tools</span>
        </Button>
        <span
          aria-hidden
          className="text-signal grid size-7 shrink-0 place-items-center rounded-md bg-foreground"
        >
          <Logo className="w-4" />
        </span>
        <span aria-hidden className="shrink-0 text-muted-foreground/60">
          /
        </span>
        <h1 className="min-w-0 flex-1 truncate text-sm font-semibold">
          {tool.name}
        </h1>
        {tool.hasWebsiteVersion && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onOpenWebsite(tool.key)}
            title="Open the bigger version in a new tab"
          >
            <ExternalLink />
            <span className="sr-only">Open the bigger version in a new tab</span>
          </Button>
        )}
      </>
    ) : (
      <>
        <span className="text-signal grid size-7 shrink-0 place-items-center rounded-md bg-foreground">
          <Logo className="w-4" />
        </span>
        <h1 className="flex-1 font-semibold tracking-tight">{brand.appName}</h1>
      </>
    )}
    <Button
      variant="ghost"
      size="icon"
      onClick={onToggleTheme}
      title={theme === "light" ? "Dark mode" : "Light mode"}
    >
      {theme === "light" ? <Moon /> : <Sun />}
      <span className="sr-only">
        {theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
      </span>
    </Button>
    {!tool && (
      <Button variant="ghost" size="icon" asChild>
        <a
          href={SITE_URL}
          target="_blank"
          rel="noopener noreferrer"
          title="Open the website"
        >
          <Globe />
          <span className="sr-only">Open the website</span>
        </a>
      </Button>
    )}
  </header>
)

export default HeaderSection
