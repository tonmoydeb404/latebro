import Editor, { DiffEditor, type OnMount } from "@monaco-editor/react"
import { Spinner } from "@workspace/ui/components/spinner"
import { useTheme } from "next-themes"
import { useEffect, useRef, useState } from "react"

import "~/lib/monaco-setup"
import { monaco, monoFont } from "~/lib/monaco-setup"

type Marker = {
  message: string
  line: number
  column: number
  severity?: "error" | "warning"
}

const baseOptions = {
  fontFamily: monoFont,
  fontSize: 13,
  lineHeight: 20,
  minimap: { enabled: false },
  scrollBeyondLastLine: false,
  automaticLayout: true,
  padding: { top: 12, bottom: 12 },
  renderLineHighlight: "line" as const,
  smoothScrolling: true,
  tabSize: 2,
  fixedOverflowWidgets: true,
  overviewRulerLanes: 0,
  hideCursorInOverviewRuler: true,
  scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10 },
}

function useMonacoTheme() {
  const { resolvedTheme } = useTheme()
  return resolvedTheme === "dark" ? "latebro-dark" : "latebro-light"
}

const Loading = () => (
  <div className="grid h-full place-items-center text-muted-foreground">
    <Spinner />
  </div>
)

export type CodeEditorProps = {
  value: string
  onChange?: (value: string) => void
  language?: string
  readOnly?: boolean
  /** Problems to underline, e.g. a JSON parse error. */
  markers?: Marker[]
  /** Shown while the editor is empty. */
  placeholder?: string
  minimap?: boolean
  wordWrap?: boolean
  tabSize?: number
  onMount?: OnMount
}

/** The VS Code editor, themed to match the site. */
export function CodeEditor({
  value,
  onChange,
  language = "plaintext",
  readOnly,
  markers,
  placeholder,
  minimap,
  wordWrap,
  tabSize = 2,
  onMount,
}: CodeEditorProps) {
  const theme = useMonacoTheme()
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const model = editorRef.current?.getModel()
    if (!model || !ready) return
    monaco.editor.setModelMarkers(
      model,
      "latebro",
      (markers ?? []).map((m) => ({
        message: m.message,
        startLineNumber: m.line,
        startColumn: m.column,
        endLineNumber: m.line,
        endColumn: m.column + 1,
        severity:
          m.severity === "warning"
            ? monaco.MarkerSeverity.Warning
            : monaco.MarkerSeverity.Error,
      }))
    )
  }, [markers, ready, value])

  return (
    <div className="relative h-full min-h-0">
      <Editor
        value={value}
        language={language}
        theme={theme}
        loading={<Loading />}
        onChange={(v) => onChange?.(v ?? "")}
        onMount={(editor, m) => {
          editorRef.current = editor
          setReady(true)
          onMount?.(editor, m)
        }}
        options={{
          ...baseOptions,
          readOnly,
          tabSize,
          minimap: { enabled: !!minimap },
          wordWrap: wordWrap ? "on" : "off",
          domReadOnly: readOnly,
        }}
      />
      {placeholder && !value && (
        <p className="pointer-events-none absolute top-3 left-[68px] font-mono text-[13px] text-muted-foreground/70">
          {placeholder}
        </p>
      )}
    </div>
  )
}

/** Side-by-side or inline diff of two texts, with the same theme. */
export function CodeDiffEditor({
  original,
  modified,
  language = "plaintext",
  onModifiedChange,
  onOriginalChange,
  inline,
  ignoreWhitespace,
  onReady,
}: {
  original: string
  modified: string
  language?: string
  onModifiedChange?: (v: string) => void
  onOriginalChange?: (v: string) => void
  inline?: boolean
  /** Ignore leading/trailing whitespace changes when computing the diff. */
  ignoreWhitespace?: boolean
  /** Called once with the Monaco diff editor, for navigation and stats. */
  onReady?: (editor: monaco.editor.IStandaloneDiffEditor) => void
}) {
  const theme = useMonacoTheme()
  return (
    <DiffEditor
      original={original}
      modified={modified}
      language={language}
      theme={theme}
      loading={<Loading />}
      onMount={(editor) => {
        const o = editor.getOriginalEditor()
        const m = editor.getModifiedEditor()
        o.onDidChangeModelContent(() => onOriginalChange?.(o.getValue()))
        m.onDidChangeModelContent(() => onModifiedChange?.(m.getValue()))
        onReady?.(editor)
      }}
      options={{
        ...baseOptions,
        renderSideBySide: !inline,
        originalEditable: true,
        renderOverviewRuler: false,
        enableSplitViewResizing: true,
        ignoreTrimWhitespace: !!ignoreWhitespace,
        useInlineViewWhenSpaceIsLimited: false,
      }}
    />
  )
}
