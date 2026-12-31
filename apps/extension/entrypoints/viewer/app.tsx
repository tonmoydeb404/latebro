import {
  isContainer,
  parseJsonTree,
  parseXmlTree,
  printJson,
  printXml,
  xmlToJson,
  type DocNode,
} from "@workspace/tools/lib/doc-tree"
import { toolUrl } from "@workspace/tools/lib/site"
import { formatXml } from "@workspace/tools/lib/xml-format"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/alert-dialog"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Input } from "@workspace/ui/components/input"
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import { Toggle } from "@workspace/ui/components/toggle"
import {
  ArrowDownAZ,
  ChevronDown,
  ChevronUp,
  ChevronsDownUp,
  ChevronsUpDown,
  Copy,
  Download,
  ExternalLink,
  Moon,
  Sun,
} from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { stringify as stringifyYaml, parse as parseYaml } from "yaml"
import { readViewerDoc, type ViewerDoc } from "../../lib/document-viewer"
import { Logo } from "../popup/logo"
import { useTheme } from "../popup/theme"
import { Code, type CodeLang } from "./code"
import { Tree } from "./tree"

/** Above this many nodes only the first levels start open. */
const EXPAND_ALL_LIMIT = 2000
/** The website editor takes input through the URL hash, which has a cap. */
const HANDOFF_LIMIT = 8000

type View = "tree" | "formatted" | "minified" | "converted" | "source"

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

/** An extension page can't link to file: addresses, so navigate the tab. */
const openOriginal = async (url: string) => {
  const tab = await browser.tabs.getCurrent()
  if (tab?.id) await browser.tabs.update(tab.id, { url })
}

const Viewer = ({ doc }: { doc: ViewerDoc }) => {
  const { theme, toggle } = useTheme()
  const parsed = useMemo(() => {
    try {
      const root =
        doc.kind === "json" ? parseJsonTree(doc.text) : parseXmlTree(doc.text)
      return { root, nodes: flatten(root), error: "" }
    } catch (e) {
      return {
        root: null,
        nodes: [] as DocNode[],
        error: e instanceof Error ? e.message : String(e),
      }
    }
  }, [doc])
  const { root, nodes } = parsed

  const defaultOpen = () => {
    const all = nodes.length <= EXPAND_ALL_LIMIT
    return new Set(
      nodes
        .filter((n) => isContainer(n) && (all || n.parent === null))
        .map((n) => n.id)
    )
  }

  const [view, setView] = useState<View>(root ? "tree" : "source")
  const [open, setOpen] = useState(defaultOpen)
  const [sort, setSort] = useState(false)
  const [query, setQuery] = useState("")
  const [cursor, setCursor] = useState(0)
  const [status, setStatus] = useState("")
  const search = useRef<HTMLInputElement>(null)

  const { title, base } = fileName(doc.url, doc.kind)
  useEffect(() => {
    document.title = title
  }, [title])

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

  // Chrome says "line 3 column 8", its XML parser "line 3 at column 8".
  const errorLine = Number(parsed.error.match(/line (\d+)/)?.[1]) || undefined

  const print = (node: DocNode, indent: number) =>
    doc.kind === "json"
      ? printJson(node, { indent, sort })
      : printXml(node, indent)

  const [text, lang] = useMemo((): [string, CodeLang] => {
    if (!root || view === "source") return [doc.text, root ? doc.kind : "plain"]
    if (view === "formatted" || view === "minified") {
      const indent = view === "formatted" ? 2 : 0
      return [
        doc.kind === "xml"
          ? formatXml(doc.text, " ".repeat(indent))
          : print(root, indent),
        doc.kind,
      ]
    }
    if (view === "converted") {
      if (doc.kind === "xml") return [xmlToJson(root), "json"]
      try {
        // JSON is valid YAML; reading it this way keeps big integers exact.
        const data = parseYaml(printJson(root, { indent: 2, sort }), {
          intAsBigInt: true,
          uniqueKeys: false,
        })
        return [stringifyYaml(data).trimEnd(), "yaml"]
      } catch (e) {
        return [String(e), "plain"]
      }
    }
    return ["", "plain"]
  }, [doc, root, view, sort])

  const flash = (message: string) => {
    setStatus(message)
    setTimeout(() => setStatus(""), 2000)
  }

  const copy = async (value: string, what: string) => {
    try {
      await navigator.clipboard.writeText(value)
      flash(`${what} copied`)
    } catch {
      flash("Could not copy")
    }
  }

  const current = () => text || (root ? print(root, 2) : doc.text)

  const download = () => {
    const ext =
      view === "converted" ? (doc.kind === "json" ? "yaml" : "json") : doc.kind
    const url = URL.createObjectURL(new Blob([current()]))
    const a = document.createElement("a")
    a.href = url
    a.download = base.replace(/\.[^.]*$/, `.${ext}`)
    a.click()
    URL.revokeObjectURL(url)
  }

  /** The full editor lives on the website; large files go by clipboard. */
  const [pasteOpen, setPasteOpen] = useState(false)
  const launchEditor = () => {
    window.open(
      toolUrl(`${doc.kind}-formatter`, doc.text),
      "_blank",
      "noopener,noreferrer"
    )
  }
  const openEditor = () => {
    if (doc.text.length > HANDOFF_LIMIT) setPasteOpen(true)
    else launchEditor()
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // The browser's own find only sees the rows on screen, so take it over.
      const find = e.key === "f" && (e.metaKey || e.ctrlKey)
      const slash = e.key === "/" && !(e.target instanceof HTMLInputElement)
      if ((!find && !slash) || !root) return
      e.preventDefault()
      setView("tree")
      requestAnimationFrame(() => search.current?.focus())
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [root])

  return (
    <div className="flex h-full flex-col bg-background text-foreground">
      <header className="flex min-h-12 shrink-0 flex-wrap items-center gap-2 border-b px-3 py-1.5">
        <Logo className="size-7 shrink-0" />
        <h1 className="shrink-0 text-sm font-semibold">
          {doc.kind.toUpperCase()} Viewer
        </h1>
        <div className="min-w-0 flex-1">
          <Button
            variant="link"
            className="block h-auto max-w-full truncate p-0 font-normal text-muted-foreground"
            title={`Back to the original: ${doc.url}`}
            onClick={() => void openOriginal(doc.url)}
          >
            {doc.url}
          </Button>
        </div>
        <span role="status" className="shrink-0 text-xs text-muted-foreground">
          {status}
        </span>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => copy(current(), "File")}
        >
          <Copy /> Copy
        </Button>
        <Button variant="ghost" size="sm" onClick={download}>
          <Download /> Download
        </Button>
        <Button variant="outline" size="sm" onClick={openEditor}>
          <ExternalLink /> Edit
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={toggle}
          aria-label={theme === "light" ? "Dark mode" : "Light mode"}
        >
          {theme === "light" ? <Moon /> : <Sun />}
        </Button>
      </header>

      <div className="flex min-h-11 shrink-0 flex-wrap items-center gap-2 border-b px-3 py-1.5">
        <Tabs value={view} onValueChange={(v) => setView(v as View)}>
          <TabsList>
            <TabsTrigger value="tree" disabled={!root}>
              Tree
            </TabsTrigger>
            <TabsTrigger value="formatted" disabled={!root}>
              Formatted
            </TabsTrigger>
            <TabsTrigger value="minified" disabled={!root}>
              Minified
            </TabsTrigger>
            <TabsTrigger value="converted" disabled={!root}>
              As {doc.kind === "json" ? "YAML" : "JSON"}
            </TabsTrigger>
            <TabsTrigger value="source">Source</TabsTrigger>
          </TabsList>
        </Tabs>
        {doc.kind === "json" && (
          <Toggle
            size="sm"
            pressed={sort}
            onPressedChange={setSort}
            disabled={!root || view === "source"}
          >
            <ArrowDownAZ /> Sort keys
          </Toggle>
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

      {parsed.error && (
        <p role="alert" className="border-b px-3 py-2 text-sm text-destructive">
          This file is not valid {doc.kind.toUpperCase()}: {parsed.error}
        </p>
      )}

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
                doc.kind === "json" && n.type === "string"
                  ? (JSON.parse(n.value) as string)
                  : n.value
              return copy(raw, "Value")
            }}
          />
        ) : (
          <Code key={view} text={text} lang={lang} errorLine={errorLine} />
        )}
      </main>

      <AlertDialog open={pasteOpen} onOpenChange={setPasteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Paste it into the editor</AlertDialogTitle>
            <AlertDialogDescription>
              This file is too large to send across automatically. Latebro will
              copy it and open the editor. Then press Paste there.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                void copy(doc.text, "File")
                launchEditor()
              }}
            >
              Copy and open editor
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

const App = () => {
  const [doc, setDoc] = useState<ViewerDoc | null | undefined>(undefined)

  useEffect(() => {
    void readViewerDoc(window.location.hash.slice(1)).then(setDoc)
  }, [])

  if (doc === undefined) return null
  if (doc === null) {
    const src = new URLSearchParams(window.location.search).get("src")
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>This document is no longer open</EmptyTitle>
          <EmptyDescription>
            The viewer keeps files in memory only, so they are gone after the
            browser restarts. Open the original, then click the Latebro icon.
          </EmptyDescription>
        </EmptyHeader>
        {src && (
          <Button onClick={() => void openOriginal(src)}>
            Open the original
          </Button>
        )}
      </Empty>
    )
  }
  return <Viewer doc={doc} />
}

export default App
