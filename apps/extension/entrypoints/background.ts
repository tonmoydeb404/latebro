import { brand } from "../lib/brand"
import { launchColorPicker } from "../lib/color-picker"
import { stopActivePageTool } from "../lib/page-tools"
import { captureTab } from "../lib/screenshot"

/** Bundled page-window scripts, injected on demand (one tool at a time). */
const PANEL_FILES = {
  color: "/color-panel.js",
  font: "/font-panel.js",
} as const

const setBadge = (text: string) => {
  browser.action.setBadgeText({ text }).catch(() => {})
  if (text)
    browser.action.setBadgeBackgroundColor({ color: "#e11d48" }).catch(() => {})
}

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener((details) => {
    console.log(`${brand.appName} installed`, details)
  })

  // Keyboard shortcuts (see manifest `commands`). A command grants `activeTab`.
  browser.commands.onCommand.addListener((command) => {
    if (command === "pick-color") {
      launchColorPicker().catch((e) => console.warn("color picker:", e))
    }
    if (command === "capture-page") {
      captureTab({ scope: "full", format: "png" }, (n) => setBadge(String(n)))
        .catch((e) => console.warn("capture:", e))
        .finally(() => setBadge(""))
    }
  })

  // Popup -> background: the capture must outlive the popup.
  browser.runtime.onMessage.addListener((msg: unknown, sender) => {
    const m = msg as { type?: string; opts?: Parameters<typeof captureTab>[0] }
    if (m?.type === "latebro:pick-color") {
      // "Pick again" from the in-page tool window. The popup is closed by now;
      // activeTab is still granted while the panel click is fresh.
      launchColorPicker().catch((e) => console.warn("color picker:", e))
      return
    }
    if (m?.type === "latebro:open-panel") {
      // Open one of the in-page tool windows in the tab the message came from
      // (or the active tab, when the popup asks). Never stacks on top of an
      // open window.
      const asked = (m as { panel?: string }).panel
      const inspect = (m as { inspect?: boolean }).inspect === true
      const panel = asked ? PANEL_FILES[asked as keyof typeof PANEL_FILES] : undefined
      if (!panel) return
      const tabId = sender.tab?.id
      const target = tabId
        ? Promise.resolve({ tabId })
        : browser.tabs
            .query({ active: true, currentWindow: true })
            .then(([t]) => ({ tabId: t?.id }))
      target
        .then(async (t) => {
          if (!t.tabId) return
          await stopActivePageTool()
          // Window-level options travel through a handoff variable (file
          // injections can't take args).
          if (panel === PANEL_FILES.font) {
            await browser.scripting.executeScript({
              target: { tabId: t.tabId },
              func: (inspect: boolean) => {
                ;(
                  window as unknown as { __latebroFontPanelInspect?: boolean }
                ).__latebroFontPanelInspect = inspect
              },
              args: [inspect],
            })
          }
          await browser.scripting.executeScript({
            target: { tabId: t.tabId },
            files: [panel],
          })
        })
        .catch((e) => console.warn("open panel:", e))
      return
    }
    if (m?.type !== "latebro:capture" || !m.opts) return
    return captureTab(m.opts, (n, total) => {
      setBadge(String(n))
      browser.runtime
        .sendMessage({ type: "latebro:capture-progress", screens: n, total })
        .catch(() => {})
    })
      .then((result) => ({ ok: true as const, result }))
      .catch((e) => ({
        ok: false as const,
        error: e instanceof Error ? e.message : "Capture failed",
      }))
      .finally(() => setBadge(""))
  })
})
