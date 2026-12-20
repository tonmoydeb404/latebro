import type { TTool } from "@workspace/tools/types/tool"

import { brand } from "~/lib/brand"

/**
 * Where "Get the extension" points. No store listings exist yet, so this is
 * the GitHub Releases page, which hosts the Chrome and Firefox builds.
 * Swap in the store URLs here once they are published.
 */
export const EXTENSION_URL = `${brand.social.github}/releases`

/** Tools that read the active tab and only work inside the extension. */
export const isExtensionTool = (t: Pick<TTool, "runtime">) =>
  t.runtime === "page"

export const browserLabel = (t: Pick<TTool, "browsers">) =>
  (t.browsers ?? ["chrome", "firefox"]).map((b) =>
    b === "chrome" ? "Chrome" : "Firefox"
  )
