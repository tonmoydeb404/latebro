import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete"
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
} from "@codemirror/commands"
import { json } from "@codemirror/lang-json"
import { xml } from "@codemirror/lang-xml"
import { yaml } from "@codemirror/lang-yaml"
import {
  bracketMatching,
  foldGutter,
  foldKeymap,
  HighlightStyle,
  indentOnInput,
  syntaxHighlighting,
} from "@codemirror/language"
import { lintGutter, setDiagnostics } from "@codemirror/lint"
import { highlightSelectionMatches, searchKeymap } from "@codemirror/search"
import { Compartment, EditorState } from "@codemirror/state"
import {
  drawSelection,
  EditorView,
  highlightActiveLine,
  keymap,
  lineNumbers,
} from "@codemirror/view"
import { tags as t } from "@lezer/highlight"
import { useEffect, useRef } from "react"

export type EditorLang = "json" | "xml" | "yaml"
export type Problem = { message: string; line: number; column: number }

const LANG = { json, xml, yaml }

const colors = HighlightStyle.define([
  { tag: [t.propertyName, t.tagName], color: "var(--primary)" },
  { tag: [t.string, t.attributeValue], color: "var(--info)" },
  { tag: [t.number, t.bool, t.null], color: "var(--warning)" },
  { tag: [t.comment, t.meta], color: "var(--muted-foreground)" },
  { tag: t.attributeName, color: "var(--foreground)", fontStyle: "italic" },
])

const theme = EditorView.theme({
  "&": {
    height: "100%",
    fontSize: "13px",
    color: "var(--foreground)",
    backgroundColor: "var(--card)",
  },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": { fontFamily: "var(--font-mono)", lineHeight: "20px" },
  ".cm-gutters": {
    backgroundColor: "var(--card)",
    color: "var(--muted-foreground)",
    border: "none",
  },
  ".cm-activeLine": {
    backgroundColor: "color-mix(in oklab, var(--muted) 60%, transparent)",
  },
  ".cm-cursor": { borderLeftColor: "var(--foreground)" },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": {
    backgroundColor: "var(--accent)",
  },
  ".cm-panels, .cm-tooltip": {
    backgroundColor: "var(--popover)",
    color: "var(--popover-foreground)",
    border: "1px solid var(--border)",
  },
})

type Props = {
  value: string
  lang: EditorLang
  onChange?: (value: string) => void
  problem?: Problem | null
}

/** CodeMirror, which (unlike Monaco) lives happily inside a shadow root. */
export const Editor = ({ value, lang, onChange, problem }: Props) => {
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const changed = useRef(onChange)
  const language = useRef(new Compartment())
  const readOnly = !onChange

  useEffect(() => {
    changed.current = onChange
  })

  useEffect(() => {
    const parent = host.current!
    view.current = new EditorView({
      parent,
      root: parent.getRootNode() as ShadowRoot,
      state: EditorState.create({
        doc: value,
        extensions: [
          lineNumbers(),
          foldGutter(),
          lintGutter(),
          history(),
          drawSelection(),
          indentOnInput(),
          bracketMatching(),
          closeBrackets(),
          highlightActiveLine(),
          highlightSelectionMatches(),
          keymap.of([
            ...closeBracketsKeymap,
            ...defaultKeymap,
            ...searchKeymap,
            ...historyKeymap,
            ...foldKeymap,
            indentWithTab,
          ]),
          language.current.of(LANG[lang]()),
          syntaxHighlighting(colors),
          theme,
          EditorState.readOnly.of(readOnly),
          EditorView.contentAttributes.of({
            "aria-label": `${lang.toUpperCase()} text`,
          }),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) changed.current?.(u.state.doc.toString())
          }),
        ],
      }),
    })
    return () => view.current?.destroy()
    // The editor is created once per language; text flows in below.
  }, [lang, readOnly])

  useEffect(() => {
    const v = view.current
    if (!v || v.state.doc.toString() === value) return
    v.dispatch({
      changes: { from: 0, to: v.state.doc.length, insert: value },
    })
  }, [value])

  useEffect(() => {
    const v = view.current
    if (!v) return
    const diagnostics = []
    if (problem) {
      const line = v.state.doc.line(
        Math.min(Math.max(problem.line, 1), v.state.doc.lines)
      )
      const from = Math.min(line.from + problem.column - 1, line.to)
      diagnostics.push({
        from,
        to: Math.min(from + 1, v.state.doc.length),
        severity: "error" as const,
        message: problem.message,
      })
    }
    v.dispatch(setDiagnostics(v.state, diagnostics))
  }, [problem, value])

  return <div ref={host} className="h-full min-h-0" />
}
