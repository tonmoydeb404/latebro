import { Button } from "@workspace/ui/components/button"
import { Github, Pin, Pipette, Wrench } from "lucide-react"

import { brand } from "../../lib/brand"
import { PageShell } from "../../lib/page-shell"
import { openSiteTab } from "../../lib/site-tabs"

const points = [
  {
    icon: Wrench,
    title: "Pick a tool, get it done",
    text: "The whole toolbox lives in the popup: formatters, converters, generators, viewers. Your input stays in your tab.",
  },
  {
    icon: Pipette,
    title: "Some tools read the page you're on",
    text: "Grab a color, check which font a page uses, save the page as a picture. Open the popup while you're on the page.",
  },
  {
    icon: Pin,
    title: "Pin it to the toolbar",
    text: "Click the puzzle-piece Extensions menu in your browser and pin Latebro, so it's one click away.",
  },
]

/** Shown once, right after the extension is installed (see background.ts). */
export default function WelcomePage() {
  return (
    <PageShell>
      <h2 className="text-3xl font-semibold tracking-tight">
        Welcome to {brand.appName}
      </h2>
      <p className="mt-2 text-base leading-relaxed text-muted-foreground">
        {brand.tagline}. Nothing you paste or open is ever uploaded.
      </p>

      <ul className="mt-8 space-y-5">
        {points.map((point) => (
          <li key={point.title} className="flex gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-md bg-muted text-foreground">
              <point.icon className="size-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold">{point.title}</h3>
              <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                {point.text}
              </p>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-10 flex flex-col gap-2">
        <Button size="lg" className="h-10 w-full" onClick={() => openSiteTab("/")}>
          Browse all tools
        </Button>
        <Button
          variant="outline"
          className="h-10 w-full"
          onClick={() => {
            location.href = browser.runtime.getURL("/whats-new.html")
          }}
        >
          See what&apos;s new
        </Button>
      </div>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        <a
          href={brand.repository}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 underline underline-offset-4 hover:text-foreground"
        >
          <Github className="size-3.5" aria-hidden />
          Open source on GitHub
        </a>
      </p>
    </PageShell>
  )
}
