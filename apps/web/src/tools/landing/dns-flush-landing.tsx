import { DnsFlush } from "@workspace/tools/tools/dns-flush"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { Lock } from "lucide-react"
import { useMemo, useState } from "react"

import { RelatedTools } from "~/components/related-tools"
import { createMockBridge, wait } from "~/tools/landing/mock-bridge"
import {
  FRAME,
  Headline,
  InstallActions,
  PopupFrame,
  SAMPLE_NOTE,
  useKeepWindowOpen,
} from "~/tools/landing/shared"

/**
 * A made-up moved site. The popup "opens" it and the demo flips to the
 * browser page the tool points at — the real component runs on the left.
 */
const MOVED_URL = "https://shop.example/"

type InternalPage = "dns" | "sockets"

const PAGE_URL: Record<InternalPage, string> = {
  dns: "chrome://net-internals/#dns",
  sockets: "chrome://net-internals/#sockets",
}

// Addresses the (fake) host resolver cache still holds for the moved domain.
const HOSTS = [
  ["shop.example", "203.0.113.10"],
  ["www.shop.example", "203.0.113.10"],
  ["cdn.shop.example", "198.51.100.7"],
]

/** The browser-internal page a step opens: cache entries and the button. */
function InternalPage({
  page,
  flushed,
  onFlush,
}: {
  page: InternalPage
  flushed: boolean
  onFlush: () => void
}) {
  return (
    <div className="bg-background text-xs text-foreground">
      <div className="flex items-center gap-2 border-b bg-muted/50 px-3 py-2 font-mono text-[11px] text-muted-foreground">
        <Lock className="size-3 shrink-0" />
        {PAGE_URL[page]}
      </div>
      <div className="px-3 py-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold tracking-tight">
            {page === "dns" ? "Host resolver cache" : "Socket pools"}
          </h3>
          <Button size="xs" variant="outline" tabIndex={-1} onClick={onFlush}>
            {page === "dns" ? "Clear host cache" : "Flush socket pools"}
          </Button>
        </div>
        {flushed ? (
          <p className="mt-4 text-muted-foreground">Nothing left in here.</p>
        ) : page === "dns" ? (
          <ul className="mt-3 divide-y border-y">
            {HOSTS.map(([host, ip]) => (
              <li key={host} className="flex justify-between gap-3 py-2">
                <span className="min-w-0 truncate font-mono">{host}</span>
                <span className="font-mono tabular-nums text-muted-foreground">
                  {ip}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 leading-relaxed text-muted-foreground">
            Six connections are still open to 203.0.113.10, the old server.
          </p>
        )}
        <p className="mt-4 text-[11px] text-muted-foreground">
          This page belongs to the browser, so the tool takes you here instead
          of pretending to press the button for you.
        </p>
      </div>
    </div>
  )
}

export function DnsFlushLanding() {
  useKeepWindowOpen()
  const [page, setPage] = useState<InternalPage | null>(null)
  const [flushed, setFlushed] = useState({
    dns: false,
    sockets: false,
  })
  const [cache, setCache] = useState<"idle" | "busy" | "done">("idle")

  const bridge = useMemo(
    () =>
      createMockBridge(
        { tabId: 1, url: MOVED_URL, title: "Old shop" },
        {
          openInternalPage: async (url) => {
            setPage(url.includes("#sockets") ? "sockets" : "dns")
            await wait(300)
          },
          clearHttpCache: async () => {
            setCache("busy")
            await wait(900)
            setCache("done")
          },
        }
      ),
    []
  )

  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <header>
          <Headline
            title="The site moved. The cache didn't notice."
            lead="After a domain changes servers, the browser can keep answering with the old address, and so can your computer. DNS Cache Flush lines up every cache that does that, each one click apart."
          />
          <InstallActions toolKey="dns-flush" className="mt-6" />
        </header>

        <section
          aria-labelledby="dns-demo"
          className="mt-12 grid gap-10 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-12"
        >
          <div className="min-w-0">
            <h2 id="dns-demo" className="text-sm font-medium">
              1. The popup, in order
            </h2>
            <p className="mt-1 mb-4 text-sm text-muted-foreground">
              {cache === "busy"
                ? "Clearing the browser cache..."
                : "Work top to bottom; the first step is usually enough."}
            </p>
            <PopupFrame toolKey="dns-flush" bridge={bridge}>
              <DnsFlush />
            </PopupFrame>
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-medium">2. The page a step opens</h3>
            <p className="mt-1 mb-4 text-sm text-muted-foreground">
              {page === null
                ? "Press Open page on the left; it lands here."
                : page === "dns"
                  ? flushed.dns
                    ? "Cache is empty. The next lookup goes to the new server."
                    : "Old addresses for the moved domain, and the button."
                  : flushed.sockets
                    ? "Connections dropped. The browser reconnects fresh."
                    : "Connections the browser still holds to the old server."}
            </p>
            <div
              className={cn(
                FRAME,
                "max-w-[480px]",
                page && "ring-2 ring-primary"
              )}
            >
              {page ? (
                <InternalPage
                  page={page}
                  flushed={flushed[page]}
                  onFlush={() =>
                    setFlushed((f) => ({ ...f, [page]: true }))
                  }
                />
              ) : (
                <div className="grid place-items-center px-6 py-16 text-center text-sm text-muted-foreground">
                  Nothing open yet. The DNS page lands here.
                </div>
              )}
            </div>
            {cache === "done" && (
              <p className="mt-4 text-sm text-muted-foreground">
                The third step cleared for real: cached files and redirects are
                gone, including a stale 301 that would keep sending the old
                address.
              </p>
            )}
          </div>
        </section>
        <p className="mt-6 text-sm text-muted-foreground">
          {SAMPLE_NOTE} Click the popup and the page; both are live in this
          demo.
        </p>

        <section aria-labelledby="dns-when" className="mt-16 border-t pt-6">
          <h2 id="dns-when" className="text-lg font-semibold tracking-tight">
            When you reach for it
          </h2>
          <ul className="mt-4 grid gap-6 text-sm leading-relaxed text-muted-foreground lg:grid-cols-3">
            <li>
              <strong className="font-medium text-foreground">
                After a site move
              </strong>{" "}
              — new server, same domain, and the browser keeps loading the old
              one or throws a connection error. Flush and reload.
            </li>
            <li>
              <strong className="font-medium text-foreground">
                A redirect that won&apos;t die
              </strong>{" "}
              — a saved 301 to the old URL lives in the HTTP cache. Clearing
              the cache removes it.
            </li>
            <li>
              <strong className="font-medium text-foreground">
                Testing DNS changes
              </strong>{" "}
              — you edited the records and want the truth now, not when the
              TTL runs out.
            </li>
          </ul>
        </section>

        <section aria-labelledby="dns-know" className="mt-16 border-t pt-6">
          <h2 id="dns-know" className="text-lg font-semibold tracking-tight">
            Good to know
          </h2>
          <ul className="mt-4 grid gap-6 text-sm leading-relaxed text-muted-foreground lg:grid-cols-3">
            <li>
              <strong className="font-medium text-foreground">
                One honest extra click
              </strong>{" "}
              — browsers give extensions no switch for their DNS cache, so the
              tool opens the page with the button rather than faking it.
            </li>
            <li>
              <strong className="font-medium text-foreground">
                Or toggle the Wi-Fi
              </strong>{" "}
              — any network change (Wi-Fi, VPN) marks every cached address
              stale at once. No button needed, and nothing is closed.
            </li>
            <li>
              <strong className="font-medium text-foreground">
                Both browsers
              </strong>{" "}
              — Chrome opens chrome://net-internals; Firefox opens
              about:networking, which has the same one-click Clear DNS cache.
            </li>
            <li>
              <strong className="font-medium text-foreground">
                Your computer caches too
              </strong>{" "}
              — the tool detects your OS and hands you the terminal command,
              ready to copy.
            </li>
          </ul>
        </section>

        <p className="mt-16 max-w-prose text-sm leading-relaxed text-muted-foreground">
          <strong className="font-medium text-foreground">
            It clears caches, nothing else.
          </strong>{" "}
          No page is read, no history or cookies are touched, nothing is
          uploaded. Clearing the cache is safe: sites just reload a touch
          slower the first time. The code is open, so you can check.
        </p>

        <div className="mt-16">
          <RelatedTools
            keys={["page-screenshot", "page-to-markdown", "seo-meta-checker"]}
          />
        </div>
      </div>
    </div>
  )
}
