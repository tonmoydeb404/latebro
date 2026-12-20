import { stopActivePageTool } from "./page-tools"

/**
 * Starts the on-page eyedropper in the active tab. Shared by the popup bridge
 * and the keyboard-shortcut command in the background script.
 * Needs `activeTab` (granted by a popup/toolbar click or a command).
 */
export async function launchColorPicker() {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true })
  if (!tab?.id || !tab.url || !/^https?:|^file:/.test(tab.url)) {
    throw new Error("The picker can't run on this page (browser or store page).")
  }
  // Whatever else is on the page (picked-color panel, font hover) goes first.
  await stopActivePageTool()
  const dataUrl = await browser.tabs.captureVisibleTab(tab.windowId, {
    format: "png",
  })
  await browser.scripting.executeScript({
    target: { tabId: tab.id },
    func: (d: string) => {
      ;(window as unknown as { __latebroPickerData: string }).__latebroPickerData = d
    },
    args: [dataUrl],
  })
  await browser.scripting.executeScript({
    target: { tabId: tab.id },
    files: ["/color-picker.js"],
  })
}
