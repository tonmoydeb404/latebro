import { openFullView } from "@workspace/tools/lib/site"
import { Button } from "@workspace/ui/components/button"
import { ExternalLink, FileLock2, ShieldBan } from "lucide-react"
import type { ReactNode } from "react"
import {
  isFirefox,
  openExtensionSettings,
  type PageAccess,
} from "../../lib/page-access"

const Step = ({ n, children }: { n: number; children: ReactNode }) => (
  <li className="flex gap-3">
    <span className="grid size-6 shrink-0 place-items-center rounded-full border text-xs font-medium tabular-nums">
      {n}
    </span>
    <span className="pt-0.5 leading-snug">{children}</span>
  </li>
)

type Props = {
  access: Exclude<PageAccess, "ok">
  /** A way out that does not need the page. */
  onDismiss?: () => void
  dismissLabel?: string
}

/** Says what is blocked, why, and exactly what to do about it. */
export const AccessGuide = ({ access, onDismiss, dismissLabel }: Props) => {
  const file = access === "file-blocked"
  const firefox = isFirefox()
  const Icon = file ? FileLock2 : ShieldBan

  return (
    <section role="alert" className="space-y-4 text-sm">
      <div className="space-y-2">
        <Icon className="size-6 text-muted-foreground" aria-hidden />
        <h2 className="text-base font-semibold tracking-tight">
          {!file
            ? "Extensions can’t work on this page"
            : firefox
              ? "Firefox keeps local files private"
              : "Allow Latebro to open local files"}
        </h2>
        <p className="leading-relaxed text-muted-foreground">
          {!file
            ? "Your browser blocks every extension on its own pages, such as settings, new tab and the extension store. Switch to a normal website, then click Latebro again."
            : firefox
              ? "Firefox doesn't let extensions read files on your computer. You can open or paste the file in the website editor instead. It stays in your browser."
              : "This file is on your computer, and your browser keeps it private until you allow access. You only need to do this once."}
        </p>
      </div>

      {file && !firefox && (
        <>
          <ol className="space-y-3">
            <Step n={1}>Open Latebro’s settings with the button below.</Step>
            <Step n={2}>
              Turn on <strong>Allow access to file URLs</strong>.
            </Step>
            <Step n={3}>Go back to your file and click Latebro again.</Step>
          </ol>
          <Button className="w-full" onClick={() => openExtensionSettings()}>
            <ExternalLink /> Open Latebro settings
          </Button>
        </>
      )}
      {file && firefox && (
        <Button
          className="w-full"
          onClick={() => openFullView("json-formatter")}
        >
          <ExternalLink /> Open the website editor
        </Button>
      )}
      {onDismiss && (
        <Button variant="ghost" className="w-full" onClick={onDismiss}>
          {dismissLabel}
        </Button>
      )}
    </section>
  )
}
