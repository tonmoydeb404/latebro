import { SITE_URL } from "@workspace/tools/lib/site"

const siteUrl = (path: string) => `${SITE_URL.replace(/\/$/, "")}${path}`

/**
 * Opens a website page in a new tab, then closes this extension page's tab.
 * window.close() can't close a tab the browser opened; tabs.remove can.
 */
export const openSiteTab = (path: string) => {
  void browser.tabs
    .create({ url: siteUrl(path) })
    .then(() => browser.tabs.getCurrent())
    .then((tab) => {
      if (tab?.id) return browser.tabs.remove(tab.id)
    })
    .catch(() => {})
}

/** Closes the tab this extension page runs in. */
export const closeCurrentTab = () => {
  void browser.tabs
    .getCurrent()
    .then((tab) => {
      if (tab?.id) return browser.tabs.remove(tab.id)
    })
    .catch(() => {})
}
