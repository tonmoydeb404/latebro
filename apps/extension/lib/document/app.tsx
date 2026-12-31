import { syntaxTree } from "@codemirror/language"
import { json } from "@codemirror/lang-json"
import { EditorState } from "@codemirror/state"
import {
  isContainer,
  parseJsonTree,
  parseXmlTree,
  printJson,
  printXml,
  xmlToJson,
  type DocKind,
  type DocNode,
} from "@workspace/tools/lib/doc-tree"
import { findXmlProblem, formatXml } from "@workspace/tools/lib/xml-format"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import { Toggle } from "@workspace/ui/components/toggle"
import { cn } from "@workspace/ui/lib/utils"
import {
  ArrowDownAZ,
  Check,
  ChevronDown,
  ChevronUp,
  ChevronsDownUp,
  ChevronsUpDown,
  Copy,
  Download,
  Minimize2,
  Moon,
  RotateCcw,
  Sun,
  TriangleAlert,
  WandSparkles,
  X,
} from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { parse as parseYaml, stringify as stringifyYaml } from "yaml"
import { Logo } from "../../entrypoints/popup/logo"
import { Editor, type Problem } from "./editor"
import { Tree } from "./tree"

/** Above this many nodes only the first levels start open. */
const EXPAND_ALL_LIMIT = 2000
const THEME_KEY = "latebro:document-theme"
const VIEW_KEY = "latebro:document-view"

type View = "tree" | "edit" | "converted"

const flatten = (root: DocNode) => {
  const all: DocNode[] = []
  const walk = (n: DocNode) => {
    all[n.id] = n
    n.children.forEach(walk)
  }
  walk(root)
  return all
}

const fileName = (url: string, kind: string) => {
  const last = url.split(/[?#]/)[0]!.split("/").filter(Boolean).pop() ?? ""
  const base = last.replace(/\.[^.]*$/, "") || "document"
  return { title: last || url, base: `${base}.${kind}` }
}

/** Where JSON breaks. V8 does not always say, so ask the editor's parser. */
const jsonProblem = (text: string): Problem | null => {
  try {
    JSON.parse(text)
    return null
  } catch (e) {
    const state = EditorState.create({ doc: text, extensions: [json()] })
    let at = text.length
    syntaxTree(state).iterate({
      enter: (n) => {
        if (n.type.isError && n.from < at) at = n.from
      },
    })
    const line = state.doc.lineAt(at)
    return {
      message: e instanceof Error ? e.message : String(e),
      line: line.number,
      column: at - line.from + 1,
    }
  }
}

const problemIn = (kind: DocKind, text: string) =>
  kind === "json" ? jsonProblem(text) : findXmlProblem(text)

/** Changes layout only: numbers, comments and text stay as written. */
const format = (kind: DocKind, text: string, indent: number, sort = false) =>
  kind === "json"
    ? printJson(parseJsonTree(text), { indent, sort })
    : formatXml(text, " ".repeat(indent))

export type Prefs = { dark: boolean; view: View }

export const readPrefs = async (): Promise<Prefs> => {
  try {
    const got = await browser.storage.local.get([
      THEME_KEY,
      VIEW_KEY,
      "latebro:popup-theme",
    ])
    return {
      dark: (got[THEME_KEY] ?? got["latebro:popup-theme"]) === "dark",
      view: got[VIEW_KEY] === "edit" ? "edit" : "tree",
    }
  } catch {
    return { dark: false, view: "tree" }
  }
}

export type DocumentProps = {
  prefs: Prefs
  kind: DocKind
  url: string
  source: string
  onClose: () => void
  onDirty: (dirty: boolean) => void
}

export const DocumentApp = ({
  prefs,
  kind,
  url,
  source,
  onClose,
  onDirty,
}: DocumentProps) => {
  const initial = useMemo(
    () => (problemIn(kind, source) ? source : format(kind, source, 2)),
    [kind, source]
  )
  const [text, setText] = useState(initial)
  const problem = useMemo(() => problemIn(kind, text), [kind, text])
  const dirty = text !== initial
  useEffect(() => onDirty(dirty), [dirty, onDirty])

  const parsed = useMemo(() => {
    if (problem) return { root: null, nodes: [] as DocNode[] }
    try {
      const root = kind === "json" ? parseJsonTree(text) : parseXmlTree(text)
      return { root, nodes: flatten(root) }
    } catch {
      return { root: null, nodes: [] as DocNode[] }
    }
  }, [kind, text, problem])
  const { root, nodes } = parsed

  const [chosen, setView] = useState<View>(prefs.view)
  // The tree and the conversion need valid text; the editor never does.
  const view: View = root ? chosen : "edit"
  const [dark, setDark] = useState(prefs.dark)

  const remember = (key: string, value: string) =>
    void browser.storage.local.set({ [key]: value }).catch(() => {})
  const changeView = (next: View) => {
    setView(next)
    remember(VIEW_KEY, next)
  }

  /** Null means "the person has not touched the tree": use the default. */
  const [openState, setOpenState] = useState<Set<number> | null>(null)
  const defaultOpen = useMemo(() => {
    const all = nodes.length <= EXPAND_ALL_LIMIT
    return new Set(
      nodes
        .filter((n) => isContainer(n) && (all || n.parent === null))
        .map((n) => n.id)
    )
  }, [nodes])
  const open = openState ?? defaultOpen
  const setOpen = (next: Set<number> | ((prev: Set<number>) => Set<number>)) =>
    setOpenState((prev) =>
      typeof next === "function" ? next(prev ?? defaultOpen) : next
    )

  const [sort, setSort] = useState(false)
  const [query, setQuery] = useState("")
  const [cursor, setCursor] = useState(0)
  const [status, setStatus] = useState("")
  const search = useRef<HTMLInputElement>(null)
  const { base } = fileName(url, kind)

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return nodes
      .filter(
        (n) =>
          n.name.toLowerCase().includes(q) || n.value.toLowerCase().includes(q)
      )
      .map((n) => n.id)
  }, [nodes, query])
  const active = matches.length ? matches[cursor % matches.length]! : null
  const matchSet = useMemo(() => new Set(matches), [matches])

  /** Open every ancestor of a match so it can be scrolled to. */
  const reveal = (id: number) =>
    setOpen((prev) => {
      const next = new Set(prev)
      for (let p = nodes[id]!.parent; p !== null; p = nodes[p]!.parent)
        next.add(p)
      return next
    })

  const goTo = (step: number) => {
    if (!matches.length) return
    const i = (cursor + step + matches.length) % matches.length
    setCursor(i)
    reveal(matches[i]!)
  }

  const onQuery = (value: string) => {
    setQuery(value)
    setCursor(0)
    const q = value.trim().toLowerCase()
    const first = q
      ? nodes.find(
          (n) =>
            n.name.toLowerCase().includes(q) ||
            n.value.toLowerCase().includes(q)
        )
      : undefined
    if (first) reveal(first.id)
  }

  const rows = useMemo(() => {
    const out: { node: DocNode; depth: number }[] = []
    const walk = (n: DocNode, depth: number) => {
      out.push({ node: n, depth })
      if (!open.has(n.id)) return
      const kids =
        sort && n.type === "object"
          ? [...n.children].sort((a, b) => (a.name < b.name ? -1 : 1))
          : n.children
      kids.forEach((c) => walk(c, depth + 1))
    }
    if (root) walk(root, 0)
    return out
  }, [root, open, sort])

  const print = (node: DocNode, indent: number) =>
    kind === "json" ? printJson(node, { indent, sort }) : printXml(node, indent)

  const converted = useMemo(() => {
    if (view !== "converted" || !root) return ""
    if (kind === "xml") return xmlToJson(root)
    try {
      // JSON is valid YAML; reading it this way keeps big integers exact.
      const data = parseYaml(text, { intAsBigInt: true, uniqueKeys: false })
      return stringifyYaml(data).trimEnd()
    } catch (e) {
      return String(e)
    }
  }, [view, root, kind, text])

  const flash = (message: string) => {
    setStatus(message)
    setTimeout(() => setStatus(""), 2000)
  }

  const current = view === "converted" ? converted : text

  const copy = async (value: string, what: string) => {
    try {
      await navigator.clipboard.writeText(value)
      flash(`${what} copied`)
    } catch {
      flash("Could not copy. Select the text and copy it instead.")
    }
  }

  // Sandboxed pages may not download, so the extension does it for them.
  const download = async () => {
    const ext =
      view === "converted" ? (kind === "json" ? "yaml" : "json") : kind
    const ok = await browser.runtime
      .sendMessage({
        type: "latebro:download",
        filename: base.replace(/\.[^.]*$/, `.${ext}`),
        text: current,
      })
      .catch(() => false)
    flash(ok ? "Saved to your downloads" : "Could not download")
  }

  const shell = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Inside a shadow root the event target is the host: look deeper.
      const target = e.composedPath()[0] as HTMLElement
      // The editor has its own find.
      if (view === "edit" || !root) return
      const find = e.key === "f" && (e.metaKey || e.ctrlKey)
      const slash = e.key === "/" && target.tagName !== "INPUT"
      if (!find && !slash) return
      e.preventDefault()
      setView("tree")
      requestAnimationFrame(() => search.current?.focus())
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [root, view])

  return (
    <div
      ref={shell}
      dir="ltr"
      className={cn(
        "flex h-full flex-col bg-background font-sans text-base leading-normal text-foreground",
        dark && "dark"
      )}
      style={{ colorScheme: dark ? "dark" : "light" }}
    >
      <header className="flex min-h-12 shrink-0 flex-wrap items-center gap-2 border-b px-3 py-1.5">
        <Logo className="size-7 shrink-0" />
        <h1 className="min-w-0 flex-1 truncate text-sm font-semibold">
          {kind.toUpperCase()} Editor
        </h1>
        <span role="status" className="text-xs text-muted-foreground">
          {status}
        </span>
        <Button variant="ghost" size="sm" onClick={() => copy(current, "Text")}>
          <Copy /> Copy
        </Button>
        <Button variant="ghost" size="sm" onClick={() => void download()}>
          <Download /> Download
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={dark ? "Light mode" : "Dark mode"}
          onClick={() => {
            setDark(!dark)
            remember(THEME_KEY, dark ? "light" : "dark")
          }}
        >
          {dark ? <Sun /> : <Moon />}
        </Button>
        <Button variant="outline" size="sm" onClick={onClose}>
          <X /> Show original
        </Button>
      </header>

      <div className="flex min-h-11 shrink-0 flex-wrap items-center gap-2 border-b px-3 py-1.5">
        <Tabs value={view} onValueChange={(v) => changeView(v as View)}>
          <TabsList>
            <TabsTrigger value="tree" disabled={!root}>
              Tree
            </TabsTrigger>
            <TabsTrigger value="edit">Edit</TabsTrigger>
            <TabsTrigger value="converted" disabled={!root}>
              As {kind === "json" ? "YAML" : "JSON"}
            </TabsTrigger>
          </TabsList>
        </Tabs>
        {view === "edit" && (
          <>
            <Button
              variant="outline"
              size="sm"
              disabled={!!problem}
              onClick={() => setText(format(kind, text, 2, sort))}
            >
              <WandSparkles /> Format
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={!!problem}
              onClick={() => setText(format(kind, text, 0, sort))}
            >
              <Minimize2 /> Minify
            </Button>
          </>
        )}
        {kind === "json" && view !== "converted" && (
          <Toggle size="sm" pressed={sort} onPressedChange={setSort}>
            <ArrowDownAZ /> Sort keys
          </Toggle>
        )}
        {view === "edit" && (
          <Button
            variant="ghost"
            size="sm"
            disabled={!dirty}
            onClick={() => setText(initial)}
          >
            <RotateCcw /> Discard changes
          </Button>
        )}
        {view === "tree" && root && (
          <div className="ml-auto flex items-center gap-1">
            <Input
              ref={search}
              value={query}
              onChange={(e) => onQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") goTo(e.shiftKey ? -1 : 1)
                if (e.key === "Escape") onQuery("")
              }}
              placeholder="Search  ( / )"
              aria-label="Search keys and values"
              className="h-8 w-56"
            />
            <span className="w-20 text-center text-xs text-muted-foreground tabular-nums">
              {query.trim() &&
                (matches.length
                  ? `${(cursor % matches.length) + 1} of ${matches.length}`
                  : "No match")}
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              onClick={() => goTo(-1)}
              disabled={!matches.length}
              aria-label="Previous match"
            >
              <ChevronUp />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              onClick={() => goTo(1)}
              disabled={!matches.length}
              aria-label="Next match"
            >
              <ChevronDown />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                setOpen(new Set(nodes.filter(isContainer).map((n) => n.id)))
              }
            >
              <ChevronsUpDown /> Expand all
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setOpen(new Set(root ? [root.id] : []))}
            >
              <ChevronsDownUp /> Collapse
            </Button>
          </div>
        )}
      </div>

      <main className="min-h-0 flex-1 bg-card">
        {view === "tree" && root ? (
          <Tree
            rows={rows}
            open={open}
            matches={matchSet}
            active={active}
            onToggle={(id) =>
              setOpen((prev) => {
                const next = new Set(prev)
                if (!next.delete(id)) next.add(id)
                return next
              })
            }
            onCopyPath={(n) => copy(n.path, "Path")}
            onCopyValue={(n) => {
              if (isContainer(n)) return copy(print(n, 2), "Value")
              // Strings are copied without their JSON quotes.
              const raw =
                kind === "json" && n.type === "string"
                  ? (JSON.parse(n.value) as string)
                  : n.value
              return copy(raw, "Value")
            }}
          />
        ) : view === "converted" ? (
          <Editor
            key="converted"
            value={converted}
            lang={kind === "json" ? "yaml" : "json"}
          />
        ) : (
          <Editor
            key="edit"
            value={text}
            lang={kind}
            onChange={setText}
            problem={problem}
          />
        )}
      </main>

      <footer className="flex min-h-8 shrink-0 items-center gap-3 border-t px-3 text-xs text-muted-foreground">
        {problem ? (
          <span
            role="alert"
            className="flex min-w-0 items-center gap-1.5 text-destructive"
          >
            <TriangleAlert className="size-3.5 shrink-0" />
            <span className="truncate">
              Line {problem.line}, column {problem.column}: {problem.message}
            </span>
          </span>
        ) : (
          <span className="flex items-center gap-1.5">
            <Check className="size-3.5" /> Valid {kind.toUpperCase()}
          </span>
        )}
        <span className="ml-auto shrink-0">
          {dirty
            ? "Edited here only. Download to keep your changes."
            : "Reload the page to see the original."}
        </span>
      </footer>
    </div>
  )
}
