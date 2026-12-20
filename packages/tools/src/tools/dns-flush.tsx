import { usePageBridge } from "@workspace/tools/lib/page-bridge"
import { useCopy } from "@workspace/tools/lib/use-copy"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { cn } from "@workspace/ui/lib/utils"
import { CircleAlert, CircleCheck, Copy, RefreshCw } from "lucide-react"
import { useState } from "react"
import { Spinner } from "@workspace/ui/components/spinner"

type StepState =
  | { kind: "idle" }
  | { kind: "busy" }
  | { kind: "ok"; note: string }
  | { kind: "error"; note: string }

const IDLE: StepState = { kind: "idle" }

/** Commands that flush the computer's own DNS cache, per OS. */
const OS_FLUSH = {
  macos: {
    label: "macOS",
    command: "sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder",
  },
  windows: { label: "Windows", command: "ipconfig /flushdns" },
  linux: { label: "Linux", command: "sudo resolvectl flush-caches" },
} as const

type OsId = keyof typeof OS_FLUSH

/** The OS whose command shows; unknown platforms fall back to Linux. */
const detectOs = (): OsId => {
  const ua = typeof navigator === "undefined" ? "" : navigator.userAgent
  if (ua.includes("Mac")) return "macos"
  if (ua.includes("Win")) return "windows"
  return "linux"
}

const messageOf = (e: unknown, fallback: string) =>
  e instanceof Error && e.message ? e.message : fallback

const StepNote = ({ state }: { state: StepState }) => {
  if (state.kind === "idle" || state.kind === "busy") return null
  const Icon = state.kind === "ok" ? CircleCheck : CircleAlert
  const { note } = state
  return (
    <p
      className={cn(
        "flex items-start gap-1.5 text-xs leading-snug",
        state.kind === "ok" ? "text-muted-foreground" : "text-destructive"
      )}
    >
      <Icon className="mt-0.5 size-3.5 shrink-0" />
      {note}
    </p>
  )
}

export const DnsFlush = () => {
  const bridge = usePageBridge()
  const { copied, copy } = useCopy()
  const [dns, setDns] = useState<StepState>(IDLE)
  const [sockets, setSockets] = useState<StepState>(IDLE)
  const [cache, setCache] = useState<StepState>(IDLE)
  const [os, setOs] = useState<OsId>(detectOs)

  if (!bridge) {
    return (
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <RefreshCw />
          </EmptyMedia>
          <EmptyTitle>Needs the Latebro extension</EmptyTitle>
          <EmptyDescription>
            Flushing the browser's caches is done by the extension.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  // Firefox has its own internal page, with no socket flush to point at.
  const isFirefox = navigator.userAgent.includes("Firefox")
  const dnsUrl = isFirefox
    ? "about:networking#dns"
    : "chrome://net-internals/#dns"
  const flushButton = isFirefox ? "Clear DNS cache" : "Clear host cache"

  const openDns = async () => {
    setDns({ kind: "busy" })
    try {
      await bridge.openInternalPage(dnsUrl)
      setDns({
        kind: "ok",
        note: `Opened. Click "${flushButton}" there, then reload your site.`,
      })
    } catch (e) {
      setDns({
        kind: "error",
        note: messageOf(e, "Could not open the page."),
      })
    }
  }

  const openSockets = async () => {
    setSockets({ kind: "busy" })
    try {
      await bridge.openInternalPage("chrome://net-internals/#sockets")
      setSockets({
        kind: "ok",
        note: 'Opened. Click "Flush socket pools" there.',
      })
    } catch (e) {
      setSockets({
        kind: "error",
        note: messageOf(e, "Could not open the page."),
      })
    }
  }

  const clearCache = async () => {
    setCache({ kind: "busy" })
    try {
      await bridge.clearHttpCache()
      setCache({
        kind: "ok",
        note: "Cleared. Cached files and redirects are gone.",
      })
    } catch (e) {
      setCache({
        kind: "error",
        note: messageOf(e, "Could not clear the cache."),
      })
    }
  }

  const command = OS_FLUSH[os].command

  return (
    <div className="space-y-3">
      <p className="text-xs leading-relaxed text-muted-foreground">
        A domain moved but the old site still loads? The browser kept its old
        address. Clear each cache below, then reload the site.
      </p>

      <section className="rounded-xl border bg-card p-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold">Browser DNS cache</h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Extensions get no switch for this cache, so the page with the
              button opens in a new tab.
            </p>
          </div>
          <Button size="sm" onClick={openDns} disabled={dns.kind === "busy"}>
            Open DNS page
          </Button>
        </div>
        <div className="min-h-4 pt-2">
          <StepNote state={dns} />
        </div>
      </section>

      {!isFirefox && (
        <section className="rounded-xl border bg-card p-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold">Old connections</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Sockets kept open to the old server can keep serving old
                pages. Flushing the pools forces fresh connections.
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={openSockets}
              disabled={sockets.kind === "busy"}
            >
              Open sockets page
            </Button>
          </div>
          <div className="min-h-4 pt-2">
            <StepNote state={sockets} />
          </div>
        </section>
      )}

      <section className="rounded-xl border bg-card p-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold">
              Cached files and redirects
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Old redirects and saved copies the browser keeps. Safe to clear;
              pages reload a touch slower the first time.
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={clearCache}
            disabled={cache.kind === "busy"}
          >
            {cache.kind === "busy" ? (
              <Spinner className="size-3.5" />
            ) : (
              "Clear"
            )}
          </Button>
        </div>
        <div className="min-h-4 pt-2">
          <StepNote state={cache} />
        </div>
      </section>

      <section className="rounded-xl border bg-card p-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold">
              Your computer's DNS cache
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              The operating system caches DNS too. Run this in a terminal,
              then reload the site.
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="shrink-0"
            onClick={() => copy(command)}
          >
            {copied === command ? (
              <CircleCheck className="size-3.5" />
            ) : (
              <Copy className="size-3.5" />
            )}
            {copied === command ? "Copied" : "Copy"}
          </Button>
        </div>
        <ToggleGroup
          type="single"
          size="sm"
          variant="outline"
          value={os}
          onValueChange={(v) => v && setOs(v as OsId)}
          aria-label="Your operating system"
          className="mt-2"
        >
          {(Object.keys(OS_FLUSH) as OsId[]).map((id) => (
            <ToggleGroupItem key={id} value={id} className="px-2.5">
              {OS_FLUSH[id].label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <code className="mt-2 block rounded-md border bg-muted px-2 py-1.5 font-mono text-[11px] leading-snug break-words">
          {command}
        </code>
      </section>
    </div>
  )
}
