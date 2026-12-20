import { readHandoff } from "@workspace/tools/lib/site"
import { Button } from "@workspace/ui/components/button"
import { Combobox } from "@workspace/ui/components/combobox"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Separator } from "@workspace/ui/components/separator"
import { Toggle } from "@workspace/ui/components/toggle"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Check,
  Copy,
  FileUp,
  Rows2,
  Columns2,
  WholeWord,
} from "lucide-react"
import type { editor } from "monaco-editor"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { CodeDiffEditor } from "~/components/code-editor"
import { HeaderActions } from "~/components/header-actions"
import { usePersisted } from "~/lib/use-persisted"

const LANGUAGES = [
  ["plaintext", "Plain text"],
  ["json", "JSON"],
  ["yaml", "YAML"],
  ["javascript", "JavaScript"],
  ["typescript", "TypeScript"],
  ["html", "HTML"],
  ["css", "CSS"],
  ["markdown", "Markdown"],
  ["sql", "SQL"],
  ["xml", "XML"],
  ["python", "Python"],
  ["shell", "Shell"],
].map(([value, label]) => ({ value, label }))

const EXT: Record<string, string> = {
  json: "json",
  yaml: "yaml",
  yml: "yaml",
  js: "javascript",
  mjs: "javascript",
  jsx: "javascript",
  ts: "typescript",
  tsx: "typescript",
  html: "html",
  css: "css",
  md: "markdown",
  sql: "sql",
  xml: "xml",
  py: "python",
  sh: "shell",
}

const SAMPLE_A = `{
  "name": "latebro",
  "version": "1.2.0",
  "private": true,
  "scripts": {
    "dev": "vite",
    "build": "vite build"
  }
}
`
const SAMPLE_B = `{
  "name": "latebro",
  "version": "1.3.0",
  "private": true,
  "scripts": {
    "dev": "vite --open",
    "build": "vite build",
    "lint": "eslint ."
  }
}
`

type Stats = { added: number; removed: number; changed: number }

function computeStats(changes: editor.ILineChange[] | null): Stats {
  let added = 0
  let removed = 0
  let changed = 0
  for (const c of changes ?? []) {
    const mod =
      c.modifiedEndLineNumber === 0
        ? 0
        : c.modifiedEndLineNumber - c.modifiedStartLineNumber + 1
    const orig =
      c.originalEndLineNumber === 0
        ? 0
        : c.originalEndLineNumber - c.originalStartLineNumber + 1
    const both = Math.min(mod, orig)
    changed += both
    added += mod - both
    removed += orig - both
  }
  return { added, removed, changed }
}

export function DiffTool() {
  const [original, setOriginal] = usePersisted("latebro:diff:original", "")
  const [modified, setModified] = usePersisted("latebro:diff:modified", "")
  const [language, setLanguage] = usePersisted("latebro:diff:language", "plaintext")
  const [inline, setInline] = usePersisted("latebro:diff:inline", false)
  const [ignoreWs, setIgnoreWs] = usePersisted("latebro:diff:ignore-ws", false)
  const [stats, setStats] = useState<Stats>({ added: 0, removed: 0, changed: 0 })
  const [copied, setCopied] = useState(false)
  const diffRef = useRef<editor.IStandaloneDiffEditor | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const targetRef = useRef<"original" | "modified">("original")

  const [handoff] = useState(() => readHandoff())
  const [seeded, setSeeded] = useState(false)
  if (handoff && !seeded) {
    setSeeded(true)
    setOriginal(handoff)
  }

  const empty = !original && !modified
  const identical = !empty && original === modified
  const total = stats.added + stats.removed + stats.changed

  useEffect(() => {
    const t = setTimeout(() => setCopied(false), 1500)
    return () => clearTimeout(t)
  }, [copied])

  const onReady = (ed: editor.IStandaloneDiffEditor) => {
    diffRef.current = ed
    setStats(computeStats(ed.getLineChanges()))
    ed.onDidUpdateDiff(() => setStats(computeStats(ed.getLineChanges())))
  }

  const pickFile = (side: "original" | "modified") => {
    targetRef.current = side
    fileRef.current?.click()
  }

  const onFile = async (file: File | undefined) => {
    if (!file) return
    try {
      const text = await file.text()
      if (targetRef.current === "original") setOriginal(text)
      else setModified(text)
      const ext = file.name.split(".").pop()?.toLowerCase() ?? ""
      if (EXT[ext]) setLanguage(EXT[ext])
      toast.success(`Loaded ${file.name}`)
    } catch {
      toast.error("Could not read that file as text.")
    }
  }

  const copyModified = async () => {
    await navigator.clipboard.writeText(modified)
    setCopied(true)
    toast.success("Copied the modified side")
  }

  const go = (dir: "next" | "previous") => diffRef.current?.goToDiff(dir)

  const sideBar = (side: "original" | "modified", label: string) => (
    <div className="flex h-9 min-w-0 flex-1 items-center justify-between gap-2 px-3 text-sm">
      <span className="font-medium">{label}</span>
      <Button variant="ghost" size="xs" onClick={() => pickFile(side)}>
        <FileUp /> Open file
      </Button>
    </div>
  )

  return (
    <div className="flex h-full min-h-0 flex-col">
      <HeaderActions>
        <Combobox
          id="diff-language"
          className="h-8 w-36"
          options={LANGUAGES}
          value={language}
          onValueChange={setLanguage}
          searchPlaceholder="Search languages"
        />
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={inline ? "inline" : "split"}
          onValueChange={(v) => v && setInline(v === "inline")}
          aria-label="Diff layout"
        >
          <ToggleGroupItem value="split" aria-label="Side by side">
            <Columns2 />
          </ToggleGroupItem>
          <ToggleGroupItem value="inline" aria-label="Inline">
            <Rows2 />
          </ToggleGroupItem>
        </ToggleGroup>
        <Tooltip>
          <TooltipTrigger asChild>
            <Toggle
              size="sm"
              pressed={ignoreWs}
              onPressedChange={setIgnoreWs}
              aria-label="Ignore whitespace"
            >
              <WholeWord />
              <span className="hidden xl:inline">Ignore whitespace</span>
            </Toggle>
          </TooltipTrigger>
          <TooltipContent>Ignore leading and trailing whitespace</TooltipContent>
        </Tooltip>
        <Separator orientation="vertical" className="h-5" />
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Previous change"
              disabled={total === 0}
              onClick={() => go("previous")}
            >
              <ArrowUp />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Previous change</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Next change"
              disabled={total === 0}
              onClick={() => go("next")}
            >
              <ArrowDown />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Next change</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Swap sides"
              disabled={empty}
              onClick={() => {
                setOriginal(modified)
                setModified(original)
              }}
            >
              <ArrowLeftRight />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Swap sides</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Copy modified side"
              disabled={!modified}
              onClick={copyModified}
            >
              {copied ? <Check /> : <Copy />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>Copy the modified side</TooltipContent>
        </Tooltip>
      </HeaderActions>

      <input
        ref={fileRef}
        type="file"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          void onFile(e.target.files?.[0])
          e.target.value = ""
        }}
      />

      <div className="flex shrink-0 border-b bg-muted/40">
        {sideBar("original", "Original")}
        {!inline && <Separator orientation="vertical" className="h-9" />}
        {sideBar("modified", "Modified")}
      </div>

      <div className="relative min-h-0 flex-1">
        <CodeDiffEditor
          original={original}
          modified={modified}
          language={language}
          inline={inline}
          ignoreWhitespace={ignoreWs}
          onOriginalChange={setOriginal}
          onModifiedChange={setModified}
          onReady={onReady}
        />
        {empty && (
          <div className="pointer-events-none absolute inset-x-0 top-8 flex justify-center">
            <Empty className="pointer-events-auto w-80 flex-none rounded-lg border bg-card p-6 shadow-sm">
              <EmptyHeader>
                <EmptyTitle>Compare two versions</EmptyTitle>
                <EmptyDescription>
                  Paste text into both sides, or open a file on each. Nothing
                  is uploaded.
                </EmptyDescription>
              </EmptyHeader>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setOriginal(SAMPLE_A)
                  setModified(SAMPLE_B)
                  setLanguage("json")
                }}
              >
                Try a sample
              </Button>
            </Empty>
          </div>
        )}
      </div>

      <footer className="flex h-8 shrink-0 items-center gap-4 border-t bg-background px-3 text-xs text-muted-foreground">
        {empty ? (
          <span>Empty</span>
        ) : identical || total === 0 ? (
          <span className="flex items-center gap-1.5 text-primary">
            <Check className="size-3.5" /> No differences
          </span>
        ) : (
          <>
            <span className="text-primary">+{stats.added} added</span>
            <span className="text-destructive">-{stats.removed} removed</span>
            <span>{stats.changed} changed</span>
          </>
        )}
      </footer>
    </div>
  )
}
