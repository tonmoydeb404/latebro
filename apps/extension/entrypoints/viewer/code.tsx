import { useVirtualizer } from "@tanstack/react-virtual"
import type { DocKind } from "@workspace/tools/lib/doc-tree"
import { cn } from "@workspace/ui/lib/utils"
import { useEffect, useMemo, useRef, type ReactNode } from "react"

export type CodeLang = DocKind | "yaml" | "plain"

const PATTERNS: Record<Exclude<CodeLang, "plain">, RegExp> = {
  json: /(?<key>"(?:[^"\\]|\\.)*"(?=\s*:))|(?<string>"(?:[^"\\]|\\.)*")|(?<literal>-?\b\d[\d.eE+-]*|\b(?:true|false|null)\b)/g,
  xml: /(?<comment><!--.*?-->)|(?<key><\/?[\w:.-]+|\/?>)|(?<string>"[^"]*")/g,
  yaml: /(?<key>^\s*(?:- )?[^\s:#"'][^:#]*(?=:(?:\s|$)))|(?<string>"(?:[^"\\]|\\.)*")|(?<literal>\b(?:true|false|null)\b|-?\b\d[\d.]*\b)/g,
}

export const TOKEN_CLASS: Record<string, string> = {
  key: "text-primary",
  string: "text-info",
  literal: "text-warning",
  comment: "text-muted-foreground italic",
}

const highlight = (line: string, lang: CodeLang): ReactNode => {
  // Very long lines (minified output) stay plain so scrolling stays smooth.
  if (lang === "plain" || line.length > 2000) return line
  const out: ReactNode[] = []
  let last = 0
  for (const m of line.matchAll(PATTERNS[lang])) {
    const group = Object.entries(m.groups ?? {}).find(([, v]) => v)?.[0]
    out.push(line.slice(last, m.index))
    out.push(
      <span key={m.index} className={TOKEN_CLASS[group ?? ""]}>
        {m[0]}
      </span>
    )
    last = m.index + m[0].length
  }
  out.push(line.slice(last))
  return out
}

/** Read-only, virtualized source view with line numbers. */
export const Code = ({
  text,
  lang,
  errorLine,
}: {
  text: string
  lang: CodeLang
  /** 1-based line to mark and scroll to. */
  errorLine?: number
}) => {
  const lines = useMemo(() => {
    // Break very long lines so a minified file doesn't become one huge node.
    return text.split("\n").flatMap((l) => l.match(/.{1,5000}/g) ?? [""])
  }, [text])
  const scroller = useRef<HTMLDivElement>(null)
  const rows = useVirtualizer({
    count: lines.length,
    getScrollElement: () => scroller.current,
    estimateSize: () => 20,
    overscan: 30,
  })
  useEffect(() => {
    if (errorLine) rows.scrollToIndex(errorLine - 1, { align: "center" })
  }, [errorLine, rows])
  const gutter = `${String(lines.length).length + 2}ch`

  return (
    <div
      ref={scroller}
      className="scroll-thin h-full overflow-auto font-mono text-[13px] leading-5"
    >
      <div
        className="relative min-w-max"
        style={{ height: rows.getTotalSize() }}
      >
        {rows.getVirtualItems().map((row) => (
          <div
            key={row.key}
            className={cn(
              "absolute left-0 flex h-5 min-w-full whitespace-pre",
              row.index + 1 === errorLine && "bg-destructive/15"
            )}
            style={{ top: row.start }}
          >
            <span
              className="shrink-0 pr-4 text-right text-muted-foreground/60 select-none"
              style={{ width: gutter }}
            >
              {row.index + 1}
            </span>
            <span className="pr-4">{highlight(lines[row.index]!, lang)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
