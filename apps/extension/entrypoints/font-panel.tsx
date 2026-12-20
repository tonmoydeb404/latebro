import { PageBridgeProvider } from "@workspace/tools/lib/page-bridge"
import { FontInspector } from "@workspace/tools/tools/font-inspector"
import { createPageBridge } from "../lib/injected/bridge"
import { mountToolPanel } from "../lib/injected/mount"

/**
 * The Font Finder window inside the page: the family list, and an inspect
 * mode where hovering shows a tooltip and clicking selects the font. It opens
 * already inspecting when the launch asks for it (the popup's Inspect button).
 */
export default defineUnlistedScript(() => {
  const w = window as unknown as { __latebroFontPanelInspect?: boolean }
  const inspectOnOpen = w.__latebroFontPanelInspect === true
  delete w.__latebroFontPanelInspect

  const bridge = createPageBridge()
  mountToolPanel({
    id: "font",
    title: "Font Finder",
    children: (
      <PageBridgeProvider bridge={bridge}>
        <FontInspector mode="page" initialInspect={inspectOnOpen} />
      </PageBridgeProvider>
    ),
  })
})
