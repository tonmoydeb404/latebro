import { PageToMarkdown } from "@workspace/tools/tools/page-to-markdown"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { cn } from "@workspace/ui/lib/utils"
import { useMemo, useState } from "react"
import { renderToStaticMarkup } from "react-dom/server"

import { RelatedTools } from "~/components/related-tools"
import { createMockBridge } from "~/tools/landing/mock-bridge"
import {
  FRAME,
  Headline,
  InstallActions,
  PopupFrame,
  PrivacyNote,
  SAMPLE_NOTE,
  useKeepWindowOpen,
} from "~/tools/landing/shared"

const URL_ = "https://devnotes.example/blog/why-your-cache-is-lying"
const TITLE = "Why your cache is lying to you"

// Everything on the page that is not the article. In "Main content" mode the
// popup drops it, so the page dims it to match.
const noise =
  "transition-opacity duration-300 group-data-[mode=article]/page:opacity-40"

/**
 * The made-up page. The popup converts this exact markup (rendered to HTML
 * and handed over through the mock bridge), so what is dimmed here is what
 * the converter really leaves out.
 */
function SamplePage({ mode }: { mode: string }) {
  return (
    <div
      data-mode={mode}
      className="group/page bg-background text-sm text-foreground"
    >
      <div className={cn(noise, "bg-muted px-4 py-2 text-center text-xs")}>
        Sponsored: ship faster with Acme CI. Try it free for 30 days.
      </div>
      <nav
        className={cn(
          noise,
          "flex items-center justify-between border-b px-4 py-3"
        )}
      >
        <span className="font-bold tracking-tight">devnotes</span>
        <ul className="flex gap-3 text-xs text-muted-foreground">
          <li>Articles</li>
          <li>Topics</li>
        </ul>
      </nav>
      <div
        className={cn(
          noise,
          "flex items-center gap-2 border-b bg-card px-4 py-2 text-xs"
        )}
      >
        <span className="flex-1">
          We use cookies to improve your experience.
        </span>
        <Button size="xs" tabIndex={-1}>
          Accept
        </Button>
      </div>

      <div>
        <article className="min-w-0 px-4 py-6">
          <h1 className="text-xl leading-tight font-bold tracking-tight text-balance">
            {TITLE}
          </h1>
          <p className="mt-2 text-xs text-muted-foreground">
            By Priya Raman, 6 min read
          </p>
          <p className="mt-4 leading-relaxed">
            A cache hit feels like a win. The response is fast, the database is
            quiet and the dashboard is green. But a hit only tells you that
            something was stored, not that it is still true.
          </p>
          <h2 className="mt-6 text-base font-bold tracking-tight">
            Three ways stale data sneaks in
          </h2>
          <ul className="mt-2 list-disc space-y-2 pl-6 leading-relaxed">
            <li>
              <strong>Long TTLs.</strong> A one-hour expiry means a one-hour
              window where a price change is invisible.
            </li>
            <li>
              <strong>Missed invalidation.</strong> Writes that go around the
              service never trigger the delete.
            </li>
            <li>
              <strong>Clock skew.</strong> Two servers disagree about when an
              entry expired.
            </li>
          </ul>
          <p className="mt-4 leading-relaxed">
            None of these show up as errors. The numbers look healthy right up
            until a customer asks why the page still shows last week&apos;s
            price, and by then the bad value has been served thousands of times.
          </p>
          <p className="mt-4 leading-relaxed">
            The fix is boring: tag every entry with what it depends on, and
            invalidate by tag when that thing changes.
          </p>
          <pre className="mt-3 overflow-x-auto rounded-md border bg-muted p-3 font-mono text-[11px]">
            <code className="language-ts">{`await cache.set(key, value, { ttl: 60, tags: ["product:42"] })
await cache.invalidate("product:42")`}</code>
          </pre>
          <p className="mt-4 leading-relaxed">
            Read the{" "}
            <a href="/blog/cache-invalidation">
              follow-up on invalidation strategies
            </a>{" "}
            for the trade-offs of each approach.
          </p>
        </article>

        <aside className={cn(noise, "space-y-3 border-t px-4 py-4")}>
          <p className="text-xs font-semibold">Get the weekly digest</p>
          <Input placeholder="you@example.com" tabIndex={-1} />
          <Button size="sm" className="w-full" tabIndex={-1}>
            Subscribe
          </Button>
        </aside>
      </div>
      <footer
        className={cn(
          noise,
          "border-t px-4 py-3 text-xs text-muted-foreground"
        )}
      >
        devnotes. Terms, privacy, advertise with us.
      </footer>
    </div>
  )
}

const pageHtml = () =>
  `<!doctype html><html lang="en"><head><title>${TITLE}</title></head><body>${renderToStaticMarkup(
    <SamplePage mode="full" />
  )
    // Styling classes are for the picture only; the converter reads structure.
    .replace(/ (class|style|data-mode)="[^"]*"/g, "")}</body></html>`

const MODES: Record<string, string> = {
  "Main content": "article",
  "Whole page": "full",
  Selection: "selection",
}

export function PageMarkdownLanding() {
  useKeepWindowOpen()
  const [mode, setMode] = useState("article")

  const bridge = useMemo(
    () =>
      createMockBridge(
        { tabId: 1, url: URL_, title: TITLE },
        {
          getPageHtml: async () => ({
            url: URL_,
            title: TITLE,
            html: pageHtml(),
            selectionHtml: null,
          }),
        }
      ),
    []
  )

  // The popup keeps its mode to itself; read the toggle that is on.
  const syncMode = (el: HTMLElement) =>
    setTimeout(() => {
      const on = el.querySelector(
        '[aria-label="What to convert"] [data-state="on"]'
      )
      setMode(MODES[on?.textContent?.trim() ?? ""] ?? "article")
    }, 0)

  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <header className="mx-auto flex max-w-2xl flex-col items-center text-center">
          <Headline
            title="Turn any page into clean Markdown."
            lead="Convert the main content, the whole page or just your selection, keeping headings, lists, tables and code blocks."
          />
          <InstallActions
            toolKey="page-to-markdown"
            className="mt-6 flex flex-col items-center"
          />
        </header>

        <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[minmax(0,1fr)_500px] lg:gap-8">
          <figure className="min-w-0">
            <figcaption className="mb-3 text-sm font-medium">
              Before: the page
            </figcaption>
            <div className={cn(FRAME, "relative")}>
              <div className="scroll-thin max-h-[560px] overflow-y-auto">
                <div inert>
                  <SamplePage mode={mode} />
                </div>
              </div>
              {/* The page is cropped; soften where it ends. */}
              <span
                aria-hidden
                className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-background to-transparent"
              />
            </div>
          </figure>
          <figure
            className="min-w-0"
            onClickCapture={(e) => {
              // The demo saves nothing: swallow the download button.
              const b = (e.target as Element).closest("button")
              if (b?.textContent?.includes("Download")) {
                e.preventDefault()
                e.stopPropagation()
              }
            }}
            onClick={(e) => syncMode(e.currentTarget)}
          >
            <figcaption className="mb-3 text-sm font-medium">
              After: the popup
            </figcaption>
            <PopupFrame toolKey="page-to-markdown" bridge={bridge}>
              <PageToMarkdown />
            </PopupFrame>
          </figure>
        </div>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          {SAMPLE_NOTE} Faded parts are left out in Main content mode.
        </p>

        <section aria-labelledby="pm-modes" className="mt-16 border-t pt-6">
          <h2 id="pm-modes" className="text-lg font-semibold tracking-tight">
            Three things to convert
          </h2>
          <div className="mt-4 grid gap-6 md:grid-cols-3 md:gap-8">
            <div>
              <h3 className="text-sm font-medium">Main content</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Just the article. Menus, banners and sign-up boxes are left out.
                If there is no article, it converts the whole page and tells you
                so.
              </p>
            </div>
            <div>
              <h3 className="text-sm font-medium">Whole page</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Everything on the page, headings, lists, tables and code blocks
                kept.
              </p>
            </div>
            <div>
              <h3 className="text-sm font-medium">Selection</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Only the text you have selected. Front matter and images are
                optional. Copy the result or download it as a .md file.
              </p>
            </div>
          </div>
        </section>

        <PrivacyNote className="mt-16" />
        <div className="mt-16">
          <RelatedTools
            keys={[
              "page-screenshot",
              "seo-meta-checker",
              "clipboard-scratchpad",
            ]}
          />
        </div>
      </div>
    </div>
  )
}
