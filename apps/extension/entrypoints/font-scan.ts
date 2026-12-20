import { scanFonts } from "@workspace/tools/lib/font-detect-dom"

/** Injected by the bridge; result is read back from `__latebroFontScan`. */
export default defineUnlistedScript(() => {
  ;(window as unknown as { __latebroFontScan: unknown }).__latebroFontScan =
    scanFonts()
})
