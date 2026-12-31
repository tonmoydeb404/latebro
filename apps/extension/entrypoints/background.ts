import { brand } from "../lib/brand"
import { launchColorPicker } from "../lib/color-picker"
import { stopActivePageTool } from "../lib/page-tools"
import { blobToUrl, captureTab } from "../lib/screenshot"
import { queueScratchpadNote } from "@workspace/tools/lib/scratchpad-inbox"
import { SITE_URL } from "@workspace/tools/lib/site"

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

const NOTE_MENU_ID = "latebro:add-to-note"

// Menus last for the browser session, so (re)create on every service-worker
// start; a repeat id is rejected/thrown and ignored.
const createMenus = () => {
  try {
    Promise.resolve(
      browser.contextMenus.create({
        id: NOTE_MENU_ID,
        title: "Add to note",
        contexts: ["selection"],
      })
    ).catch(() => {})
  } catch {
    // Firefox throws on a duplicate id instead of rejecting.
  }
}

export default defineBackground(() => {
  createMenus()

  // The lifecycle pages (welcome, uninstall goodbye) all live on the
  // website, so they are designed and hosted in one place. This URL only
  // sticks for the session, so (re)set it on every worker start.
  browser.runtime
    .setUninstallURL(`${SITE_URL.replace(/\/$/, "")}/uninstall`)
    .catch(() => {})

  // Right-click a selection to clip it into the popup's Notes tool. The
  // note appears next time Notes opens; the badge says the clip was kept.
  browser.contextMenus.onClicked.addListener((info) => {
    if (info.menuItemId !== NOTE_MENU_ID) return
    queueScratchpadNote(info.selectionText ?? "")
      .then(() => {
        setBadge("+1")
        setTimeout(() => setBadge(""), 1500)
      })
      .catch((e) => console.warn("add to note:", e))
  })

  browser.runtime.onInstalled.addListener((details) => {
    console.log(`${brand.appName} ${details.reason}`, details)
    // A fresh install gets the welcome page, hosted on the website so every
    // lifecycle page is designed in one place. Updates stay silent: the
    // changelog lives at /changelog for whoever wants it. The browser only
    // allows opening a tab from this event, so keep it to one page.
    const page = details.reason === "install" ? "/welcome" : undefined
    if (page) {
      browser.tabs
        .create({ url: `${SITE_URL.replace(/\/$/, "")}${page}` })
        .catch((e) => console.warn("open page:", e))
    }
  })

  // A shortcut has no window to explain itself in, so it marks the toolbar
  // icon; opening the popup on that page then says what to do.
  const shortcutFailed = (e: unknown) => {
    console.warn("shortcut:", e)
    setBadge("!")
    browser.action
      .setTitle({ title: "That didn't work on this page. Click to see why." })
      .catch(() => {})
    setTimeout(() => {
      setBadge("")
      browser.action.setTitle({ title: brand.appName }).catch(() => {})
    }, 4000)
  }

  // Keyboard shortcuts (see manifest `commands`). A command grants `activeTab`.
  browser.commands.onCommand.addListener((command) => {
    if (command === "pick-color") {
      launchColorPicker().catch(shortcutFailed)
    }
    if (command === "capture-page") {
      captureTab({ scope: "full", format: "png" }, (n) => setBadge(String(n)))
        .then(() => setBadge(""))
        .catch(shortcutFailed)
    }
  })

  // Popup -> background: the capture must outlive the popup.
  browser.runtime.onMessage.addListener((msg: unknown, sender) => {
    const m = msg as { type?: string; opts?: Parameters<typeof captureTab>[0] }
    if (m?.type === "latebro:open-document") {
      const { tabId } = m as { tabId?: number }
      if (!tabId) return
      browser.scripting
        .executeScript({ target: { tabId }, files: ["/document.js"] })
        .catch(shortcutFailed)
      return
    }
    if (m?.type === "latebro:download") {
      // From the in-page editor: a sandboxed page can't download by itself.
      const { filename, text } = m as { filename?: string; text?: string }
      if (!filename || typeof text !== "string") return
      return blobToUrl(new Blob([text], { type: "application/octet-stream" }))
        .then((url) => browser.downloads.download({ url, filename }))
        .then(() => true)
        .catch(() => false)
    }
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
      const panel = asked
        ? PANEL_FILES[asked as keyof typeof PANEL_FILES]
        : undefined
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
