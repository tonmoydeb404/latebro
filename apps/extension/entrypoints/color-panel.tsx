import { PageBridgeProvider } from "@workspace/tools/lib/page-bridge"
import { ColorPicker } from "@workspace/tools/tools/color-picker"
import { createPageBridge } from "../lib/injected/bridge"
import { mountToolPanel } from "../lib/injected/mount"

/**
 * The Color Picker window inside the page, shown after a pick (and whenever a
 * pick relaunches it). Same component as the popup, fed by the page itself.
 */
export default defineUnlistedScript(() => {
  const bridge = createPageBridge()
  mountToolPanel({
    id: "color",
    title: "Color Picker",
    children: (
      <PageBridgeProvider bridge={bridge}>
        <ColorPicker mode="page" />
      </PageBridgeProvider>
    ),
  })
})
