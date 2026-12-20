import { setFontHighlight } from "@workspace/tools/lib/font-highlight-dom"

/**
 * Injected by the bridge's highlightFont(); the family to show (or null to
 * clear) is handed over in `__latebroFontHighlightFamily`. The injected window
 * calls setFontHighlight directly instead of going through here.
 */
export default defineUnlistedScript(() => {
  const w = window as unknown as { __latebroFontHighlightFamily?: string | null }
  const family = w.__latebroFontHighlightFamily
  delete w.__latebroFontHighlightFamily
  setFontHighlight(family ?? null)
})
