import { NavContext } from "@workspace/tools/lib/nav"
import { clearPendingInput, openFullView } from "@workspace/tools/lib/site"
import { Button } from "@workspace/ui/components/button"
import { useEffect, useLayoutEffect, useState } from "react"
import {
  findEntry,
  pushRecent,
  readRecent,
  type PopupEntry,
} from "../../lib/popup-tools"
import { convertActiveTab, type ConvertResult } from "../../lib/document-viewer"
import { AccessGuide } from "./access-guide"
import HeaderSection from "./header"
import ListSection from "./list"
import ToolSection from "./tool"
import { useTheme } from "./theme"

/** Once per popup open (StrictMode runs effects twice). */
let conversion: Promise<ConvertResult> | null = null

const convert = (force = false) =>
  convertActiveTab({ force }).catch((e): ConvertResult => {
    console.warn("viewer:", e)
    return "none"
  })

const NOTICES: Partial<Record<ConvertResult, string>> = {
  unreadable:
    "Your browser didn't let Latebro read this file. Its own JSON viewer may be in the way. You can paste the contents into the JSON editor below.",
}

const App = () => {
  // The popup always opens on the list; page tools continue in the tab's own
  // window after the popup closes, so nothing needs to be restored here.
  const [selected, setSelected] = useState<PopupEntry | null>(null)
  const [recent, setRecent] = useState<string[]>(readRecent)

  /** Website tools open their page in a new tab, then the popup closes. */
  const openSite = (key: string) => {
    pushRecent(key)
    openFullView(key)
    window.close()
  }

  const open = (entry: PopupEntry) => {
    clearPendingInput() // opened from the list: no handed-over input
    if (entry.kind === "site") {
      openSite(entry.key)
      return
    }
    setRecent(pushRecent(entry.key))
    setSelected(entry)
  }

  // A tool asking to open another tool (e.g. a handoff).
  const navigateTo = (key: string) => {
    const entry = findEntry(key)
    if (!entry) return
    if (entry.kind === "site") openSite(key)
    else {
      setRecent(pushRecent(key))
      setSelected(entry)
    }
  }

  const back = () => {
    clearPendingInput()
    setRecent(readRecent())
    setSelected(null)
  }

  const { theme, toggle } = useTheme()

  // Clicking the icon on a JSON or XML document turns it into an editor.
  const [conversionResult, setResult] = useState<ConvertResult | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const handle = (result: ConvertResult) => {
    if (result === "converted") window.close()
    else setResult(result)
  }
  // Until we know whether this click opens a document, draw nothing: a list
  // that appears and vanishes reads as a flash. A slow page doesn't get to
  // hold the popup hostage though.
  const [waited, setWaited] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), 400)
    conversion ??= convert()
    void conversion.then(handle)
    return () => clearTimeout(timer)
  }, [])
  const ready = conversionResult !== null || waited
  useLayoutEffect(() => {
    // The stylesheet gives the popup its size only once there is content.
    if (ready) document.documentElement.dataset.ready = ""
  }, [ready])

  const notice = conversionResult ? NOTICES[conversionResult] : undefined
  const blockedFile = conversionResult === "file-blocked" && !dismissed

  if (!ready) return null

  return (
    <NavContext.Provider value={{ openTool: navigateTo }}>
      <div className="flex h-full flex-col bg-background text-foreground">
        <HeaderSection
          tool={selected}
          theme={theme}
          onToggleTheme={toggle}
          onBack={back}
          onOpenWebsite={openSite}
        />
        {!selected && notice && (
          <p role="alert" className="border-b bg-accent px-3 py-2 text-xs">
            {notice}
          </p>
        )}
        {!selected && conversionResult === "offer" && (
          <div className="flex items-center justify-between gap-2 border-b bg-accent px-3 py-2 text-xs">
            <span>This page can open in the editor.</span>
            <Button size="xs" onClick={() => void convert(true).then(handle)}>
              Open editor
            </Button>
          </div>
        )}
        {selected ? (
          <ToolSection key={selected.key} tool={selected} />
        ) : blockedFile ? (
          <main className="scroll-thin min-h-0 flex-1 overflow-y-auto bg-card p-4">
            <AccessGuide
              access="file-blocked"
              onDismiss={() => setDismissed(true)}
              dismissLabel="Show all tools"
            />
          </main>
        ) : (
          <ListSection recent={recent} onSelect={open} />
        )}
      </div>
    </NavContext.Provider>
  )
}

export default App
