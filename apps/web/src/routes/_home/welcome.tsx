import { createFileRoute, Link } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { ArrowRight } from "lucide-react"

import { brand } from "~/lib/brand"
import { EXTENSION_URL, isExtensionTool } from "~/lib/extension"
import { StaticPage } from "~/components/static-page"
import { toolList as tools } from "~/tools/registry"

export const Route = createFileRoute("/_home/welcome")({
  head: () => {
    const title = `Welcome | ${brand.name}`
    const description = `${brand.name} is installed and ready: a popup toolbox, five tools that read the page you are on, and nothing that ever leaves your device.`
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    }
  },
  component: WelcomePage,
})

const pageTools = tools.filter(isExtensionTool)

/** Sections follow the home page's layout: title in a fixed left column. */
const sectionGrid =
  "mt-14 grid gap-5 border-t pt-6 md:grid-cols-[11rem_1fr] md:gap-8"

/** Opened in a new tab right after the extension is installed, and linked from the sidebar. */
function WelcomePage() {
  return (
    <StaticPage>
      <header className="max-w-2xl">
        <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Welcome to {brand.name}
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-pretty text-muted-foreground">
          The extension is installed and ready. Everything it does happens on
          your device: nothing you paste, pick or open is ever uploaded.
        </p>
      </header>

      <div className="mt-8 flex flex-wrap gap-2">
        <Button size="lg" className="h-10" asChild>
          <Link to="/">
            Browse all tools
            <ArrowRight aria-hidden />
          </Link>
        </Button>
        <Button size="lg" variant="outline" className="h-10" asChild>
          <Link to="/changelog">See what&rsquo;s new</Link>
        </Button>
      </div>

      <section className={sectionGrid}>
        <h2 className="text-lg font-semibold tracking-tight">
          Start with the popup
        </h2>
        <p className="text-base leading-relaxed text-muted-foreground">
          Click the {brand.name} icon and the whole toolbox is there:
          formatters, converters, generators, viewers. Type, get the answer,
          move on. Your input stays in your tab, and anything you start on the
          popup can be handed to the full-size tool on this website.
        </p>
      </section>

      <section className={sectionGrid}>
        <h2 className="text-lg font-semibold tracking-tight">
          Five tools read the page you&rsquo;re on
        </h2>
        <div>
          <p className="text-base leading-relaxed text-muted-foreground">
            These work only in the extension, because they look at the page in
            front of you. Open the popup while you are on the page:
          </p>
          <ul className="mt-4 grid gap-1 sm:grid-cols-2">
            {pageTools.map((t) => {
              const Icon = t.icon
              return (
                <li key={t.key}>
                  <Link
                    to="/tools/$key"
                    params={{ key: t.key }}
                    className="group flex items-start gap-3 rounded-lg p-3 transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-md border bg-background text-primary transition-colors group-hover:border-primary/40">
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <h3 className="text-sm font-medium">{t.name}</h3>
                      <p className="mt-0.5 text-sm leading-snug text-muted-foreground">
                        {t.description}
                      </p>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      <section className={sectionGrid}>
        <h2 className="text-lg font-semibold tracking-tight">
          Pin it to the toolbar
        </h2>
        <p className="text-base leading-relaxed text-muted-foreground">
          Click the puzzle-piece Extensions menu in your browser and pin{" "}
          {brand.name}, so the popup is one click away. Two keyboard shortcuts
          come set up: pick a color on the page, and capture a full-page
          screenshot.
        </p>
      </section>

      <section className={sectionGrid}>
        <h2 className="text-lg font-semibold tracking-tight">
          Private by construction
        </h2>
        <p className="text-base leading-relaxed text-muted-foreground">
          There is no account, no analytics and no server in the loop —{" "}
          <Link
            to="/privacy"
            className="underline underline-offset-4 hover:text-foreground"
          >
            the privacy policy
          </Link>{" "}
          is short because there is nothing to collect. The code is public on{" "}
          <a
            href={EXTENSION_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:text-foreground"
          >
            GitHub
          </a>
          , so you can check every claim.
        </p>
      </section>
    </StaticPage>
  )
}
