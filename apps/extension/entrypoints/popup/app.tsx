import { NavContext } from "@workspace/tools/lib/nav"
import { clearPendingInput, openFullView } from "@workspace/tools/lib/site"
import { useState } from "react"
import {
  findEntry,
  pushRecent,
  readRecent,
  type PopupEntry,
} from "../../lib/popup-tools"
import HeaderSection from "./header"
import ListSection from "./list"
import ToolSection from "./tool"
import { useTheme } from "./theme"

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
        {selected ? (
          <ToolSection key={selected.key} tool={selected} />
        ) : (
          <ListSection recent={recent} onSelect={open} />
        )}
      </div>
    </NavContext.Provider>
  )
}

export default App
