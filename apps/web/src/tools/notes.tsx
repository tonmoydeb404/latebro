import {
  normalizeSnippets,
  SCRATCHPAD_KEY,
  type TSnippet,
} from "@workspace/tools/lib/clipboard-scratchpad-store"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Input } from "@workspace/ui/components/input"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import { Textarea } from "@workspace/ui/components/textarea"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import {
  ClipboardPaste,
  Download,
  PanelLeft,
  Pin,
  PinOff,
  Plus,
  Search,
  Trash2,
} from "lucide-react"
import { useMemo, useState } from "react"
import { toast } from "sonner"

import { HeaderActions } from "~/components/header-actions"
import { downloadText } from "~/lib/download"
import { usePersisted } from "~/lib/use-persisted"

const KEY = "latebro:notes"

const newId = () => crypto.randomUUID()

function readLegacy(): TSnippet[] {
  try {
    if (localStorage.getItem(KEY) !== null) return []
    const raw = localStorage.getItem(SCRATCHPAD_KEY)
    return raw ? normalizeSnippets(JSON.parse(raw)) : []
  } catch {
    return []
  }
}

const sortNotes = (list: TSnippet[]) =>
  [...list].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt
  )

const titleOf = (n: TSnippet) =>
  n.title.trim() || n.text.trim().split("\n")[0]?.slice(0, 60) || "Untitled"

const fmt = (t: number) =>
  new Date(t).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  })

function NoteList({
  notes,
  total,
  activeId,
  query,
  onQuery,
  onSelect,
  onNew,
}: {
  notes: TSnippet[]
  total: number
  activeId: string | null
  query: string
  onQuery: (q: string) => void
  onSelect: (id: string) => void
  onNew: () => void
}) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex gap-2 p-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search notes"
            placeholder="Search notes"
            className="pl-8"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
          />
        </div>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              aria-label="New note"
              onClick={onNew}
            >
              <Plus />
            </Button>
          </TooltipTrigger>
          <TooltipContent>New note</TooltipContent>
        </Tooltip>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        {notes.length === 0 ? (
          <p className="px-4 py-6 text-sm text-muted-foreground">
            {total === 0 ? "No notes yet." : "No notes match your search."}
          </p>
        ) : (
          <ul className="space-y-0.5 px-2 pb-3">
            {notes.map((n) => (
              <li key={n.id}>
                <Button
                  variant={n.id === activeId ? "secondary" : "ghost"}
                  className="h-auto w-full flex-col items-start gap-0.5 py-2 text-left font-normal"
                  aria-current={n.id === activeId}
                  onClick={() => onSelect(n.id)}
                >
                  <span className="flex w-full items-center gap-1.5">
                    {n.pinned && (
                      <Pin className="size-3 shrink-0 text-primary" />
                    )}
                    <span className="truncate text-sm font-medium">
                      {titleOf(n)}
                    </span>
                  </span>
                  <span className="w-full truncate text-xs text-muted-foreground">
                    {fmt(n.updatedAt)}
                    {n.text.trim()
                      ? ` · ${n.text.trim().replace(/\s+/g, " ").slice(0, 40)}`
                      : ""}
                  </span>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </ScrollArea>
    </div>
  )
}

export function NotesTool() {
  const [legacy] = useState(readLegacy)
  const [stored, setStored] = usePersisted<TSnippet[]>(KEY, legacy)
  const notes = stored
  const [activeId, setActiveId] = useState<string | null>(
    () => sortNotes(legacy.length ? legacy : stored)[0]?.id ?? null
  )
  const [query, setQuery] = useState("")
  const [listOpen, setListOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const sorted = useMemo(() => sortNotes(notes), [notes])
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q
      ? sorted.filter((n) =>
          (n.title + "\n" + n.text).toLowerCase().includes(q)
        )
      : sorted
  }, [sorted, query])
  const active = notes.find((n) => n.id === activeId) ?? null

  const create = (text = "") => {
    const now = Date.now()
    const note: TSnippet = {
      id: newId(),
      title: "",
      text,
      pinned: false,
      createdAt: now,
      updatedAt: now,
    }
    setStored([note, ...notes])
    setActiveId(note.id)
    setQuery("")
    setListOpen(false)
  }

  const patch = (id: string, p: Partial<TSnippet>, touch = true) =>
    setStored(
      notes.map((n) =>
        n.id === id
          ? { ...n, ...p, updatedAt: touch ? Date.now() : n.updatedAt }
          : n
      )
    )

  const remove = () => {
    if (!active) return
    const rest = sortNotes(notes.filter((n) => n.id !== active.id))
    setStored(rest)
    setActiveId(rest[0]?.id ?? null)
    setConfirmDelete(false)
    toast.success("Note deleted")
  }

  const fromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText()
      if (!text.trim()) return toast.error("The clipboard is empty.")
      create(text)
    } catch {
      toast.error(
        "Allow clipboard access to paste, or create a note and press Ctrl/Cmd+V."
      )
    }
  }

  const exportJson = () =>
    downloadText(
      "latebro-notes.json",
      JSON.stringify(
        { app: "latebro-notes", version: 1, notes: sorted },
        null,
        2
      ),
      "application/json"
    )

  const exportMarkdown = () =>
    downloadText(
      "latebro-notes.md",
      sorted
        .map(
          (n) =>
            `## ${titleOf(n)}\n\n_Updated ${fmt(n.updatedAt)}_\n\n${n.text}\n`
        )
        .join("\n---\n\n"),
      "text/markdown"
    )

  const list = (
    <NoteList
      notes={visible}
      total={notes.length}
      activeId={activeId}
      query={query}
      onQuery={setQuery}
      onNew={() => create()}
      onSelect={(id) => {
        setActiveId(id)
        setListOpen(false)
      }}
    />
  )

  return (
    <div className="flex h-full min-h-0">
      <HeaderActions>
        <Button variant="ghost" size="sm" onClick={fromClipboard}>
          <ClipboardPaste />{" "}
          <span className="hidden sm:inline">From clipboard</span>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" disabled={!notes.length}>
              <Download /> Export
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={exportJson}>
              All notes as JSON
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={exportMarkdown}>
              All notes as Markdown
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </HeaderActions>

      <aside
        className="hidden w-72 shrink-0 border-r md:block"
        aria-label="Notes"
      >
        {list}
      </aside>

      <Sheet open={listOpen} onOpenChange={setListOpen}>
        <SheetContent side="left" className="w-80 p-0">
          <SheetHeader className="pb-0">
            <SheetTitle>Notes</SheetTitle>
            <SheetDescription className="sr-only">
              Choose a note to edit.
            </SheetDescription>
          </SheetHeader>
          {list}
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        {active ? (
          <>
            <div className="flex items-center gap-2 border-b p-2">
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                aria-label="Show notes list"
                onClick={() => setListOpen(true)}
              >
                <PanelLeft />
              </Button>
              <Input
                aria-label="Note title"
                placeholder="Untitled"
                className="min-w-0 flex-1 border-0 text-base font-medium shadow-none focus-visible:ring-0"
                value={active.title}
                onChange={(e) => patch(active.id, { title: e.target.value })}
              />
              <span className="hidden text-xs whitespace-nowrap text-muted-foreground sm:inline">
                Saved · {fmt(active.updatedAt)}
              </span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={active.pinned ? "Unpin note" : "Pin note"}
                    aria-pressed={active.pinned}
                    onClick={() =>
                      patch(active.id, { pinned: !active.pinned }, false)
                    }
                  >
                    {active.pinned ? <PinOff /> : <Pin />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  {active.pinned ? "Unpin" : "Pin to top"}
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Delete note"
                    onClick={() => setConfirmDelete(true)}
                  >
                    <Trash2 />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Delete</TooltipContent>
              </Tooltip>
            </div>
            <Textarea
              aria-label="Note text"
              autoFocus
              placeholder="Start typing. Changes save automatically in this browser."
              className="min-h-0 flex-1 resize-none rounded-none border-0 p-4 text-base leading-relaxed shadow-none focus-visible:ring-0"
              value={active.text}
              onChange={(e) => patch(active.id, { text: e.target.value })}
            />
            <div className="border-t px-4 py-1.5 text-xs text-muted-foreground tabular-nums">
              {active.text.length} characters · created {fmt(active.createdAt)}
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col">
            <div className="p-2 md:hidden">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Show notes list"
                onClick={() => setListOpen(true)}
              >
                <PanelLeft />
              </Button>
            </div>
            <Empty className="flex-1">
              <EmptyHeader>
                <EmptyTitle>
                  {notes.length ? "Pick a note" : "No notes yet"}
                </EmptyTitle>
                <EmptyDescription>
                  Notes stay in this browser and save as you type. Nothing is
                  uploaded.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent className="flex-row justify-center">
                <Button onClick={() => create()}>
                  <Plus /> New note
                </Button>
                <Button variant="outline" onClick={fromClipboard}>
                  <ClipboardPaste /> From clipboard
                </Button>
              </EmptyContent>
            </Empty>
          </div>
        )}
      </div>

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this note?</DialogTitle>
            <DialogDescription>
              {active ? `'${titleOf(active)}'` : ""} will be removed from this
              browser. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={remove}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
