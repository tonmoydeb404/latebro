/**
 * Keyboard-shortcut hints that follow the user's OS. The manifest commands use
 * "Alt+Shift+X" for everyone; macOS renders that as "⌥⇧X" in its own UI, so
 * the buttons should show the same. Windows and Linux keep the written form.
 */

const isMac = () =>
  typeof navigator !== "undefined" && /Mac|iPhone|iPad/i.test(navigator.userAgent)

const MAC_GLYPH: Record<string, string> = {
  alt: "⌥",
  option: "⌥",
  shift: "⇧",
  control: "⌃",
  ctrl: "⌃",
  command: "⌘",
  cmd: "⌘",
  meta: "⌘",
  enter: "↩",
  escape: "Esc",
  arrowleft: "←",
  arrowright: "→",
  arrowup: "↑",
  arrowdown: "↓",
}

/** "Alt+Shift+C" -> "⌥⇧C" on macOS; unchanged everywhere else. */
export const shortcutHint = (combo: string): string => {
  if (!isMac()) return combo
  return combo
    .split("+")
    .map((part) => MAC_GLYPH[part.trim().toLowerCase()] ?? part.trim().toUpperCase())
    .join("")
}
