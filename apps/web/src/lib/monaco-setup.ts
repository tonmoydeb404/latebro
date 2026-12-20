/**
 * Monaco is bundled and served from this site, never from a CDN, so the
 * "nothing leaves your device" promise holds for the editor too.
 * Import this file only from client-only code (it touches `self`).
 */
import { loader } from "@monaco-editor/react"
import * as monaco from "monaco-editor"
import EditorWorker from "monaco-editor/editor/editor.worker.js?worker"
import JsonWorker from "monaco-editor/languages/features/json/json.worker.js?worker"
import CssWorker from "monaco-editor/languages/features/css/css.worker.js?worker"
import HtmlWorker from "monaco-editor/languages/features/html/html.worker.js?worker"
import TsWorker from "monaco-editor/languages/features/typescript/ts.worker.js?worker"

self.MonacoEnvironment = {
  getWorker(_id: string, label: string) {
    switch (label) {
      case "json":
        return new JsonWorker()
      case "css":
      case "scss":
      case "less":
        return new CssWorker()
      case "html":
      case "handlebars":
      case "razor":
        return new HtmlWorker()
      case "typescript":
      case "javascript":
        return new TsWorker()
      default:
        return new EditorWorker()
    }
  },
}

loader.config({ monaco })

const mono = '"SF Mono", "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace'

monaco.editor.defineTheme("latebro-light", {
  base: "vs",
  inherit: true,
  rules: [
    { token: "string.key.json", foreground: "1f6f4a" },
    { token: "string.value.json", foreground: "9a5b13" },
    { token: "number", foreground: "2563a8" },
    { token: "keyword", foreground: "7c3aa0" },
    { token: "comment", foreground: "8a8f98", fontStyle: "italic" },
  ],
  colors: {
    "editor.background": "#fcfbf8",
    "editor.foreground": "#1d2029",
    "editorLineNumber.foreground": "#b3b0a6",
    "editorLineNumber.activeForeground": "#4b4f5a",
    "editor.lineHighlightBackground": "#f3f1ea",
    "editor.selectionBackground": "#cfe6d4",
    "editorWidget.background": "#fcfbf8",
    "editorGutter.background": "#fcfbf8",
    "scrollbarSlider.background": "#d9d5c9aa",
    "diffEditor.insertedTextBackground": "#b7e4c755",
    "diffEditor.removedTextBackground": "#f2b8b855",
  },
})

monaco.editor.defineTheme("latebro-dark", {
  base: "vs-dark",
  inherit: true,
  rules: [
    { token: "string.key.json", foreground: "b6ec4a" },
    { token: "string.value.json", foreground: "e6b673" },
    { token: "number", foreground: "7fb7f0" },
    { token: "keyword", foreground: "c9a0ee" },
    { token: "comment", foreground: "7d8493", fontStyle: "italic" },
  ],
  colors: {
    "editor.background": "#1b1f2a",
    "editor.foreground": "#ece9e0",
    "editorLineNumber.foreground": "#5b6171",
    "editorLineNumber.activeForeground": "#b5b9c4",
    "editor.lineHighlightBackground": "#222736",
    "editor.selectionBackground": "#3b4a2d",
    "editorWidget.background": "#1b1f2a",
    "editorGutter.background": "#1b1f2a",
    "diffEditor.insertedTextBackground": "#2f5a3a55",
    "diffEditor.removedTextBackground": "#6a2f3555",
  },
})

export { monaco, mono as monoFont }
