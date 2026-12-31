import { useNavigate } from "@tanstack/react-router"
import { sortDeep } from "@workspace/tools/lib/data"
import { parseXmlTree, xmlToJson } from "@workspace/tools/lib/doc-tree"
import { readHandoff, setPendingInput } from "@workspace/tools/lib/site"
import { findXmlProblem, formatXml } from "@workspace/tools/lib/xml-format"
import type { TToolProps } from "@workspace/tools/types/tool"
import { Button } from "@workspace/ui/components/button"
import { Label } from "@workspace/ui/components/label"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@workspace/ui/components/resizable"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Switch } from "@workspace/ui/components/switch"
import { Toggle } from "@workspace/ui/components/toggle"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import {
  ArrowRightLeft,
  Check,
  ClipboardPaste,
  Copy,
  Download,
  Minimize2,
  Settings2,
  SquareSplitHorizontal,
  TriangleAlert,
  WandSparkles,
} from "lucide-react"
import { useMemo, useState } from "react"
import { toast } from "sonner"
import { parseDocument, stringify as stringifyYaml } from "yaml"

import { CodeEditor } from "~/components/code-editor"
import { HeaderActions } from "~/components/header-actions"
import { downloadText } from "~/lib/download"
import { usePersisted } from "~/lib/use-persisted"

type Lang = "json" | "yaml" | "xml"

/** What each editor previews and hands over to. */
const PREVIEW: Record<Lang, "json" | "yaml"> = {
  json: "yaml",
  yaml: "json",
  xml: "json",
}
const MIME: Record<Lang, string> = {
  json: "application/json",
  yaml: "text/yaml",
  xml: "application/xml",
}
type Problem = { message: string; line: number; column: number }
type Analysis =
  { ok: true; value: unknown } | { ok: false; error: Problem } | { ok: null }

const SAMPLES: Record<Lang, string> = {
  json: '{"name":"Ada","roles":["admin","editor"],"active":true,"profile":{"age":36,"city":"London"}}',
  yaml: "name: Ada\nroles:\n  - admin\n  - editor\nactive: true\nprofile:\n  age: 36\n  city: London\n",
  xml: '<?xml version="1.0"?><user active="true"><name>Ada</name><roles><role>admin</role><role>editor</role></roles></user>',
}

/** Turn a JSON.parse failure into a line and column, for V8 and Firefox. */
function jsonProblem(text: string, err: unknown): Problem {
  const message = err instanceof Error ? err.message : String(err)
  const lc = message.match(/line (\d+) column (\d+)/)
  if (lc) return { message, line: Number(lc[1]), column: Number(lc[2]) }
  const pos = message.match(/position (\d+)/)
  if (pos) {
    const before = text.slice(0, Number(pos[1])).split("\n")
    return {
      message,
      line: before.length,
      column: before[before.length - 1].length + 1,
    }
  }
  return { message, line: 1, column: 1 }
}

function analyze(lang: Lang, text: string): Analysis {
  if (!text.trim()) return { ok: null }
  if (lang === "json") {
    try {
      return { ok: true, value: JSON.parse(text) }
    } catch (e) {
      return { ok: false, error: jsonProblem(text, e) }
    }
  }
  if (lang === "xml") {
    const error = findXmlProblem(text)
    // XML stays text: it is reformatted from the source, never from a value.
    return error ? { ok: false, error } : { ok: true, value: text }
  }
  const doc = parseDocument(text)
  if (doc.errors.length) {
    const e = doc.errors[0]
    return {
      ok: false,
      error: {
        message: e.message.split("\n")[0],
        line: e.linePos?.[0].line ?? 1,
        column: e.linePos?.[0].col ?? 1,
      },
    }
  }
  return { ok: true, value: doc.toJS() }
}

const indentValue = (indent: string) =>
  indent === "tab" ? "\t" : Number(indent)

function render(
  lang: Lang,
  value: unknown,
  indent: string,
  sort: boolean,
  min = false
) {
  if (lang === "xml") {
    const unit = indent === "tab" ? "\t" : " ".repeat(Number(indent))
    return formatXml(value as string, min ? "" : unit)
  }
  const data = sort ? sortDeep(value) : value
  if (lang === "json")
    return JSON.stringify(data, null, min ? 0 : indentValue(indent))
  return stringifyYaml(data, { indent: indent === "tab" ? 2 : Number(indent) })
}

function DataEditor({ lang }: TToolProps & { lang: Lang }) {
  const navigate = useNavigate()
  const other = PREVIEW[lang]
  const LABEL = lang.toUpperCase()
  const OTHER = other.toUpperCase()

  const [text, setText] = usePersisted<string>(`latebro:editor:${lang}`, "")
  const [indent, setIndent] = usePersisted("latebro:editor:indent", "2")
  const [sort, setSort] = usePersisted("latebro:editor:sort", false)
  const [wrap, setWrap] = usePersisted("latebro:editor:wrap", false)
  const [preview, setPreview] = useState(false)
  const [cursor, setCursor] = useState({ line: 1, column: 1 })
  const [copied, setCopied] = useState(false)

  // A value handed over from the extension popup or another tool wins once.
  const [handoff] = useState(() => readHandoff())
  const [seeded, setSeeded] = useState(false)
  if (handoff && !seeded) {
    setSeeded(true)
    setText(handoff)
  }

  const result = useMemo(() => analyze(lang, text), [lang, text])
  const valid = result.ok === true
  const markers = result.ok === false ? [result.error] : []

  const converted = useMemo(() => {
    if (!valid) return ""
    try {
      if (lang === "xml") return xmlToJson(parseXmlTree(text))
      return render(other, result.value, indent, sort)
    } catch (e) {
      return String(e)
    }
  }, [valid, result, lang, text, other, indent, sort])

  const lines = text ? text.split("\n").length : 0
  const bytes = new Blob([text]).size
  const size = bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`

  const apply = (min: boolean) => {
    if (result.ok !== true) return
    setText(render(lang, result.value, indent, sort, min))
  }

  const copy = async (value: string) => {
    await navigator.clipboard.writeText(value)
    setCopied(true)
    toast.success("Copied")
    setTimeout(() => setCopied(false), 1500)
  }

  const paste = async () => {
    try {
      const clip = await navigator.clipboard.readText()
      if (clip) setText(clip)
    } catch {
      toast.error(
        "Allow clipboard access to paste, or press Ctrl/Cmd+V in the editor."
      )
    }
  }

  const iconBtn = (
    label: string,
    onClick: () => void,
    icon: React.ReactNode,
    disabled?: boolean
  ) => (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClick}
          disabled={disabled}
          aria-label={label}
        >
          {icon}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )

  return (
    <div className="flex h-full min-h-0 flex-col">
      <HeaderActions>
        <Button variant="ghost" size="sm" onClick={paste}>
          <ClipboardPaste /> Paste
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => apply(false)}
          disabled={!valid}
        >
          <WandSparkles /> Format
        </Button>
        {lang !== "yaml" && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => apply(true)}
            disabled={!valid}
          >
            <Minimize2 /> Minify
          </Button>
        )}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Editor settings">
              <Settings2 />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-64 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="indent">Indent</Label>
              <Select value={indent} onValueChange={setIndent}>
                <SelectTrigger id="indent" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="2">2 spaces</SelectItem>
                  <SelectItem value="4">4 spaces</SelectItem>
                  {lang !== "yaml" && <SelectItem value="tab">Tab</SelectItem>}
                </SelectContent>
              </Select>
            </div>
            {lang !== "xml" && (
              <div className="flex items-center justify-between">
                <Label htmlFor="sort">Sort keys on format</Label>
                <Switch id="sort" checked={sort} onCheckedChange={setSort} />
              </div>
            )}
            <div className="flex items-center justify-between">
              <Label htmlFor="wrap">Wrap long lines</Label>
              <Switch id="wrap" checked={wrap} onCheckedChange={setWrap} />
            </div>
          </PopoverContent>
        </Popover>
        <Tooltip>
          <TooltipTrigger asChild>
            <Toggle
              size="sm"
              pressed={preview}
              onPressedChange={setPreview}
              aria-label={`Show as ${OTHER}`}
              disabled={!valid && !preview}
            >
              <SquareSplitHorizontal />
              <span className="hidden lg:inline">As {OTHER}</span>
            </Toggle>
          </TooltipTrigger>
          <TooltipContent>Live preview as {OTHER}</TooltipContent>
        </Tooltip>
        {iconBtn(
          `Copy ${LABEL}`,
          () => copy(text),
          copied ? <Check /> : <Copy />,
          !text
        )}
        {iconBtn(
          "Download",
          () => downloadText(`data.${lang}`, text, MIME[lang]),
          <Download />,
          !text
        )}
      </HeaderActions>

      <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
        <ResizablePanel defaultSize={preview ? 55 : 100} minSize={25}>
          <CodeEditor
            value={text}
            onChange={setText}
            language={lang}
            markers={markers}
            wordWrap={wrap}
            tabSize={indent === "4" ? 4 : 2}
            placeholder={`Paste or type ${LABEL} here`}
            onMount={(editor) =>
              editor.onDidChangeCursorPosition((e) =>
                setCursor({
                  line: e.position.lineNumber,
                  column: e.position.column,
                })
              )
            }
          />
        </ResizablePanel>
        {preview && (
          <>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize={45} minSize={20}>
              <div className="flex h-full flex-col border-l">
                <div className="flex h-9 shrink-0 items-center justify-between border-b px-3 text-sm">
                  <span className="font-medium">{OTHER}</span>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="xs"
                      disabled={!converted}
                      onClick={() => copy(converted)}
                    >
                      <Copy /> Copy
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      disabled={!converted}
                      onClick={() => {
                        setPendingInput(converted)
                        navigate({
                          to: "/tools/$key",
                          params: {
                            key:
                              other === "json"
                                ? "json-formatter"
                                : "yaml-formatter",
                          },
                        })
                      }}
                    >
                      <ArrowRightLeft /> Open in {OTHER} editor
                    </Button>
                  </div>
                </div>
                <div className="min-h-0 flex-1">
                  <CodeEditor
                    value={converted}
                    language={other}
                    readOnly
                    wordWrap={wrap}
                    placeholder={
                      valid
                        ? undefined
                        : `Valid ${LABEL} appears here as ${OTHER}`
                    }
                  />
                </div>
              </div>
            </ResizablePanel>
          </>
        )}
      </ResizablePanelGroup>

      <footer className="flex h-8 shrink-0 items-center gap-4 border-t bg-background px-3 text-xs text-muted-foreground">
        {result.ok === null && <span>Empty</span>}
        {result.ok === true && (
          <span className="flex items-center gap-1.5 text-primary">
            <Check className="size-3.5" /> Valid {LABEL}
          </span>
        )}
        {result.ok === false && (
          <span className="flex min-w-0 items-center gap-1.5 text-destructive">
            <TriangleAlert className="size-3.5 shrink-0" />
            <span className="truncate">
              Line {result.error.line}, column {result.error.column}:{" "}
              {result.error.message}
            </span>
          </span>
        )}
        {result.ok === null && (
          <Button
            variant="link"
            size="xs"
            className="h-auto p-0 text-xs"
            onClick={() => setText(SAMPLES[lang])}
          >
            Try a sample
          </Button>
        )}
        <span className="ml-auto">
          Ln {cursor.line}, Col {cursor.column}
        </span>
        <span>{lines} lines</span>
        <span>{size}</span>
      </footer>
    </div>
  )
}

export const JsonEditorTool = (props: TToolProps) => (
  <DataEditor lang="json" {...props} />
)
export const XmlEditorTool = (props: TToolProps) => (
  <DataEditor lang="xml" {...props} />
)
export const YamlEditorTool = (props: TToolProps) => (
  <DataEditor lang="yaml" {...props} />
)
