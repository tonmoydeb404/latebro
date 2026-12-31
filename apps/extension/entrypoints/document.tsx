import "../lib/document/xml-shim" // first: React needs it on load
import type { DocKind } from "@workspace/tools/lib/doc-tree"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { DocumentApp, readPrefs } from "../lib/document/app"
import css from "../lib/injected/panel.css?inline"

/**
 * The JSON/XML editor, drawn over the document's own tab so the address stays
 * the same. Injected on demand by lib/document-viewer.ts. Reloading the page
 * brings the original back.
 */

type Controller = { visible: boolean; show: () => void }

export default defineUnlistedScript(async () => {
  const w = window as unknown as {
    __latebroDoc?: Controller
    __latebroDocInput?: { kind: DocKind; text: string }
  }
  const input = w.__latebroDocInput
  delete w.__latebroDocInput
  if (!input || w.__latebroDoc) return

  const host = document.createElement("div")
  host.style.cssText =
    "all:initial;display:block;position:fixed;inset:0;z-index:2147483647"
  host.setAttribute("data-latebro-document", "")
  const shadow = host.attachShadow({ mode: "open" })
  const mount = document.createElement("div")
  mount.style.height = "100%"
  shadow.append(mount)

  // Constructed stylesheets are not subject to the page's CSP, which raw file
  // hosts set tightly. @property only registers at document level.
  const apply = (
    target: Document | ShadowRoot,
    text: string,
    fallback: Node
  ) => {
    try {
      const sheet = new CSSStyleSheet()
      sheet.replaceSync(text)
      target.adoptedStyleSheets = [...target.adoptedStyleSheets, sheet]
    } catch {
      const style = document.createElement("style")
      style.textContent = text
      fallback.appendChild(style)
    }
  }
  apply(shadow, css, shadow)
  apply(
    document,
    (css.match(/@property [^{]+\{[^}]*\}/g) ?? []).join("\n"),
    document.documentElement
  )

  // An XML document has no body to hide, so its root is swapped instead.
  const original = document.documentElement
  const isHtml = original instanceof HTMLHtmlElement && !!document.body
  let shell: HTMLElement | null = null
  if (!isHtml) {
    shell = document.createElement("html")
    shell.appendChild(document.createElement("body"))
  }

  const controller: Controller = {
    visible: false,
    show() {
      if (shell) {
        document.replaceChild(shell, document.documentElement)
        shell.lastElementChild!.appendChild(host)
      } else {
        document.body.style.display = "none"
        original.appendChild(host)
      }
      controller.visible = true
    },
  }
  const hide = () => {
    host.remove()
    if (shell) document.replaceChild(original, shell)
    else document.body.style.display = ""
    controller.visible = false
  }

  let dirty = false
  window.addEventListener("beforeunload", (e) => {
    if (dirty) e.preventDefault()
  })

  // Everything is drawn before the page is covered, so it never flashes blank
  // or in the wrong theme.
  w.__latebroDoc = controller
  const prefs = await readPrefs()
  const root = createRoot(mount)
  flushSync(() =>
    root.render(
      <DocumentApp
        prefs={prefs}
        kind={input.kind}
        url={location.href}
        source={input.text}
        onClose={hide}
        onDirty={(d) => {
          dirty = d
        }}
      />
    )
  )
  controller.show()
})
