import { detectRendered, parseStack } from "@workspace/tools/lib/font-detect-dom"

/**
 * Outlines page text rendered in one family. Runs inside the page. The marked
 * element set is cached on the window, so repeated calls for the same family
 * are instant, and switching families re-walks only once.
 */
type HighlightState = {
  family: string
  els: Element[]
  style: HTMLStyleElement
}

const HIT_CLASS = "latebro-font-hit"

export const setFontHighlight = (family: string | null) => {
  const w = window as unknown as { __latebroFontHighlight?: HighlightState }
  const state = w.__latebroFontHighlight

  const clear = () => {
    state?.style.remove()
    state?.els.forEach((el) => el.classList.remove(HIT_CLASS))
    delete w.__latebroFontHighlight
  }

  if (!family) {
    clear()
    return
  }
  if (state && state.family === family) return
  clear()

  const SKIP = /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|HEAD|TITLE|META|LINK)$/
  const els: Element[] = []
  const MAX_ELS = 400
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  let n = 0
  while (walker.nextNode() && els.length < MAX_ELS && n++ < 20000) {
    const el = walker.currentNode.parentElement
    if (!el || SKIP.test(el.tagName)) continue
    const cs = getComputedStyle(el)
    if (cs.display === "none" || cs.visibility === "hidden") continue
    const { rendered } = detectRendered(parseStack(cs.fontFamily))
    if (rendered.toLowerCase() === family.toLowerCase()) els.push(el)
  }

  const style = document.createElement("style")
  style.textContent = `
    .${HIT_CLASS} {
      outline: 2px solid #7c3aed !important;
      outline-offset: 1px;
      border-radius: 2px;
    }`
  document.head.append(style)
  els.forEach((el) => el.classList.add(HIT_CLASS))

  w.__latebroFontHighlight = { family, els, style }
}
