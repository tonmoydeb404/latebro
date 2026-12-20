import {
  copyCanvas,
  copySelection as copyPngSelection,
  downloadCanvas,
  downloadSelection,
  fitAll,
  ui,
  zoom100,
  zoomToSelection,
} from "./actions"
import {
  align,
  applyCrop,
  cancelCrop,
  copySelection,
  cutSelection,
  cycleSelection,
  deleteSelection,
  duplicate,
  getState,
  nudge,
  patchNodes,
  redo,
  reorder,
  select,
  selectAll,
  setRenaming,
  toggleSidebar,
  setEditingText,
  setTool,
  toggleToolLock,
  undo,
} from "./store"
import type { ToolId } from "./types"
import { zoomBy } from "./view"

export interface Shortcut {
  id: string
  group: "Tools" | "Edit" | "Arrange" | "View" | "Export" | "Mouse"
  label: string
  /** "mod" = Ctrl on Windows/Linux, Cmd on Mac. */
  keys: string[]
  /** Handled elsewhere (paste event, pointer logic); listed for discovery. */
  native?: boolean
  run?: (e: KeyboardEvent) => void
}

const tool = (t: ToolId) => () => {
  const s = getState()
  // Pressing the active tool's key again keeps it for several marks.
  if (s.tool === t && t !== "select" && t !== "crop") toggleToolLock()
  else setTool(t)
}

const sel = () => getState().selection
const one = () => {
  const s = getState()
  return s.selection.length === 1
    ? s.scene.nodes.find((n) => n.id === s.selection[0])
    : undefined
}

export const SHORTCUTS: Shortcut[] = [
  { id: "t-select", group: "Tools", label: "Select", keys: ["v"], run: tool("select") },
  { id: "t-crop", group: "Tools", label: "Crop", keys: ["c"], run: tool("crop") },
  { id: "t-arrow", group: "Tools", label: "Arrow", keys: ["a"], run: tool("arrow") },
  { id: "t-rect", group: "Tools", label: "Rectangle", keys: ["r"], run: tool("rect") },
  { id: "t-ellipse", group: "Tools", label: "Ellipse", keys: ["o"], run: tool("ellipse") },
  { id: "t-line", group: "Tools", label: "Line", keys: ["l"], run: tool("line") },
  { id: "t-text", group: "Tools", label: "Text", keys: ["t"], run: tool("text") },
  { id: "t-step", group: "Tools", label: "Step number", keys: ["n"], run: tool("step") },
  { id: "t-pen", group: "Tools", label: "Pen", keys: ["p"], run: tool("pen") },
  { id: "t-hl", group: "Tools", label: "Highlighter", keys: ["h"], run: tool("highlight") },
  { id: "t-blur", group: "Tools", label: "Blur / hide sensitive info", keys: ["b"], run: tool("pixelate") },
  { id: "t-image", group: "Tools", label: "Add image", keys: ["i", "mod+o"], run: () => ui.openImage() },
  { id: "t-lock", group: "Tools", label: "Keep tool active (press a tool key twice)", keys: [], native: true },
  { id: "t-space", group: "Tools", label: "Pan temporarily", keys: ["space"], native: true },

  { id: "undo", group: "Edit", label: "Undo", keys: ["mod+z"], run: undo },
  { id: "redo", group: "Edit", label: "Redo", keys: ["mod+shift+z", "mod+y"], run: redo },
  { id: "copy", group: "Edit", label: "Copy layers", keys: ["mod+c"], run: copySelection },
  { id: "cut", group: "Edit", label: "Cut layers", keys: ["mod+x"], run: cutSelection },
  { id: "paste", group: "Edit", label: "Paste layers or image", keys: ["mod+v"], native: true },
  { id: "dup", group: "Edit", label: "Duplicate", keys: ["mod+d"], run: () => duplicate() },
  { id: "del", group: "Edit", label: "Delete", keys: ["delete", "backspace"], run: deleteSelection },
  { id: "all", group: "Edit", label: "Select all", keys: ["mod+a"], run: selectAll },
  {
    id: "esc",
    group: "Edit",
    label: "Deselect or cancel tool",
    keys: ["escape"],
    run: () => {
      const s = getState()
      if (s.tool === "crop") cancelCrop()
      else if (s.tool !== "select") setTool("select")
      else select([])
    },
  },
  {
    id: "enter",
    group: "Edit",
    label: "Apply crop, or edit selected text",
    keys: ["enter"],
    run: () => {
      const s = getState()
      if (s.tool === "crop") return applyCrop()
      const n = one()
      if (n?.kind === "text") setEditingText(n.id)
    },
  },
  { id: "rename", group: "Edit", label: "Rename layer", keys: ["f2"], run: () => sel()[0] && setRenaming(sel()[0]!) },
  { id: "tab", group: "Edit", label: "Next layer", keys: ["tab"], run: () => cycleSelection(1) },
  { id: "stab", group: "Edit", label: "Previous layer", keys: ["shift+tab"], run: () => cycleSelection(-1) },
  { id: "nl", group: "Edit", label: "Nudge 1px (Shift: 10px)", keys: ["arrowleft"], run: (e) => nudge(e.shiftKey ? -10 : -1, 0) },
  { id: "nr", group: "Edit", label: "Nudge right", keys: ["arrowright"], run: (e) => nudge(e.shiftKey ? 10 : 1, 0) },
  { id: "nu", group: "Edit", label: "Nudge up", keys: ["arrowup"], run: (e) => nudge(0, e.shiftKey ? -10 : -1) },
  { id: "nd", group: "Edit", label: "Nudge down", keys: ["arrowdown"], run: (e) => nudge(0, e.shiftKey ? 10 : 1) },

  { id: "fwd", group: "Arrange", label: "Bring forward", keys: ["mod+]"], run: () => reorder("forward") },
  { id: "bwd", group: "Arrange", label: "Send backward", keys: ["mod+["], run: () => reorder("backward") },
  { id: "front", group: "Arrange", label: "Bring to front", keys: ["mod+shift+]"], run: () => reorder("front") },
  { id: "back", group: "Arrange", label: "Send to back", keys: ["mod+shift+["], run: () => reorder("back") },
  {
    id: "lock",
    group: "Arrange",
    label: "Lock / unlock",
    keys: ["mod+l"],
    run: () => {
      const ids = sel()
      const first = one() ?? getState().scene.nodes.find((n) => n.id === ids[0])
      if (first) patchNodes(ids, { locked: !first.locked })
    },
  },
  {
    id: "hide",
    group: "Arrange",
    label: "Hide / show",
    keys: ["mod+shift+h"],
    run: () => {
      const ids = sel()
      const first = getState().scene.nodes.find((n) => n.id === ids[0])
      if (first) patchNodes(ids, { visible: !first.visible })
    },
  },
  { id: "al", group: "Arrange", label: "Align left", keys: ["alt+a"], run: () => align("left") },
  { id: "ac", group: "Arrange", label: "Align horizontal centres", keys: ["alt+h"], run: () => align("hcenter") },
  { id: "ar", group: "Arrange", label: "Align right", keys: ["alt+d"], run: () => align("right") },
  { id: "at", group: "Arrange", label: "Align top", keys: ["alt+w"], run: () => align("top") },
  { id: "am", group: "Arrange", label: "Align vertical centres", keys: ["alt+v"], run: () => align("vcenter") },
  { id: "ab", group: "Arrange", label: "Align bottom", keys: ["alt+s"], run: () => align("bottom") },

  { id: "fit", group: "View", label: "Zoom to fit", keys: ["shift+1"], run: fitAll },
  { id: "zsel", group: "View", label: "Zoom to selection", keys: ["shift+2"], run: zoomToSelection },
  { id: "z100", group: "View", label: "Zoom to 100%", keys: ["mod+0"], run: zoom100 },
  { id: "zin", group: "View", label: "Zoom in", keys: ["mod+=", "mod++", "="], run: () => zoomBy(1.25) },
  { id: "zout", group: "View", label: "Zoom out", keys: ["mod+-", "-"], run: () => zoomBy(0.8) },
  { id: "zwheel", group: "Mouse", label: "Zoom (also pinch)", keys: ["mod+wheel"], native: true },
  { id: "pan", group: "Mouse", label: "Pan (also two-finger scroll, middle mouse)", keys: ["space+drag"], native: true },
  { id: "dupdrag", group: "Mouse", label: "Duplicate while dragging", keys: ["alt+drag"], native: true },
  { id: "shiftd", group: "Mouse", label: "Constrain to square, circle or 45 degrees", keys: ["shift+drag"], native: true },
  { id: "altd", group: "Mouse", label: "Resize from the centre", keys: ["alt+resize"], native: true },
  { id: "dbl", group: "Mouse", label: "Edit text / rename layer", keys: ["double-click"], native: true },
  { id: "sidebar", group: "View", label: "Toggle sidebar", keys: ["mod+\\"], run: toggleSidebar },

  { id: "dl", group: "Export", label: "Download image", keys: ["mod+shift+e", "mod+s"], run: () => (sel().length ? downloadSelection() : downloadCanvas()) },
  { id: "cp", group: "Export", label: "Copy as PNG", keys: ["mod+shift+c"], run: () => (sel().length ? copyPngSelection() : copyCanvas()) },
  { id: "help", group: "View", label: "Keyboard shortcuts", keys: ["?", "mod+/"], run: () => ui.openShortcuts() },
]

export const IS_MAC =
  typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform)

/** Pretty key parts for a combo, per platform. */
export function keyParts(combo: string): string[] {
  const parts = combo === "+" ? ["+"] : combo.replace("++", "+plus").split("+")
  return parts.map((p) => {
    const l = p.toLowerCase()
    if (l === "mod") return IS_MAC ? "⌘" : "Ctrl"
    if (l === "shift") return IS_MAC ? "⇧" : "Shift"
    if (l === "alt") return IS_MAC ? "⌥" : "Alt"
    if (l === "plus") return "+"
    if (l === "escape") return "Esc"
    if (l === "delete") return "Del"
    if (l === "backspace") return "⌫"
    if (l === "enter") return "Enter"
    if (l === "space") return "Space"
    if (l.startsWith("arrow")) return { arrowleft: "←", arrowright: "→", arrowup: "↑", arrowdown: "↓" }[l] ?? l
    return l.length === 1 ? l.toUpperCase() : p
  })
}

function eventKey(e: KeyboardEvent): string {
  const c = e.code
  if (c.startsWith("Digit")) return c.slice(5)
  if (c === "BracketLeft") return "["
  if (c === "BracketRight") return "]"
  if (c === "Backslash") return "\\"
  if (c === "Slash") return e.shiftKey && !(e.ctrlKey || e.metaKey) ? "?" : "/"
  if (c === "Minus") return "-"
  if (c === "Equal") return e.shiftKey ? "+" : "="
  if (c === "Space") return "space"
  if (e.altKey && c.startsWith("Key")) return c.slice(3).toLowerCase()
  return e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase()
}

function matches(e: KeyboardEvent, combo: string): boolean {
  const parts = combo === "+" ? ["+"] : combo.replace("++", "+plus").split("+")
  const key = parts[parts.length - 1]!.replace("plus", "+")
  const mods = new Set(parts.slice(0, -1))
  const mod = e.ctrlKey || e.metaKey
  if (mods.has("mod") !== mod) return false
  if (mods.has("alt") !== e.altKey) return false
  const k = eventKey(e)
  // Symbols that need Shift to type are matched on the key alone.
  const symbol = key === "?" || key === "+"
  if (!symbol && mods.has("shift") !== e.shiftKey) return false
  if (key === "+" && mods.has("mod")) return k === "+" || k === "="
  return k === key
}

export function isTyping(t: EventTarget | null) {
  const el = t as HTMLElement | null
  if (!el || !el.tagName) return false
  if (el.isContentEditable) return true
  const tag = el.tagName
  if (tag === "TEXTAREA" || tag === "SELECT") return true
  if (tag === "INPUT") return (el as HTMLInputElement).type !== "checkbox"
  return el.getAttribute("role") === "combobox" || el.getAttribute("role") === "slider"
}

/** Returns true when a shortcut handled the event. */
export function handleKey(e: KeyboardEvent): boolean {
  if (e.defaultPrevented || e.repeat && !/^arrow/i.test(e.key)) return false
  if (isTyping(e.target)) return false
  const el = e.target as HTMLElement | null
  // Let focused buttons, links and menu items keep Enter, Space and Tab.
  if (
    el?.closest?.('button, a, [role="button"], [role="tab"], [role="switch"], [role="menuitem"], [role="option"]') &&
    (e.key === "Enter" || e.key === " " || e.key === "Tab")
  )
    return false
  if (document.querySelector('[role="dialog"], [role="menu"]')) return false
  for (const s of SHORTCUTS) {
    if (!s.run || s.native) continue
    if (s.keys.some((k) => matches(e, k))) {
      // Bare "=" and "-" should not hijack text-free typing, but nothing else is focused here.
      e.preventDefault()
      s.run(e)
      return true
    }
  }
  return false
}
