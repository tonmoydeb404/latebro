"use client"

import {
  TSnippet,
  useScratchpad,
} from "@workspace/tools/lib/clipboard-scratchpad-store"
import { takeScratchpadInbox } from "@workspace/tools/lib/scratchpad-inbox"
import { useCopy } from "@workspace/tools/lib/use-copy"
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
import { cn } from "@workspace/ui/lib/utils"
import { Textarea } from "@workspace/ui/components/textarea"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import { Check, Copy, FileText, Pin, Plus, Trash2 } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"

const SAVE_DELAY = 150

/** Same row style as the popup's tool list: muted icon, label, no chrome. */
const rowClass =
  "h-8 w-full justify-start gap-2.5 rounded-md px-2 font-normal text-foreground"

const titleOf = (n: TSnippet) =>
  n.title.trim() || n.text.trim().split("\n")[0]?.slice(0, 60) || "Empty note"

const sortNotes = (list: TSnippet[]) =>
  [...list].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt
  )

const countWords = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0)

const plural = (n: number, one: string) =>
  `${n.toLocaleString()} ${one}${n === 1 ? "" : "s"}`

export const ClipboardScratchpad = () => {
  const sp = useScratchpad()
  const notes = useMemo(() => sortNotes(sp.snippets), [sp.snippets])

  // Open the most recent note; with none, start on a blank page that only
  // becomes a note once something is typed.
  const [activeId, setActiveId] = useState<string | null>(
    () => notes[0]?.id ?? null
  )
  const [draft, setDraft] = useState(() => notes[0]?.text ?? "")
  const [saving, setSaving] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const { copied, copy } = useCopy()

  const area = useRef<HTMLTextAreaElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const dirty = useRef(false)
  const latest = useRef({ sp, activeId, draft })
  useEffect(() => {
    latest.current = { sp, activeId, draft }
  })

  /** Writes the draft now if it has unsaved changes. */
  const flush = () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    if (!dirty.current) return
    dirty.current = false
    const { sp: s, activeId: id, draft: text } = latest.current
    if (id) s.update(id, { text })
    else if (text) setActiveId(s.add(text))
    setSaving(false)
  }

  // Save when the popup is closed or hidden, and on unmount.
  useEffect(() => {
    const onHide = () => flush()
    window.addEventListener("pagehide", onHide)
    document.addEventListener("visibilitychange", onHide)
    return () => {
      window.removeEventListener("pagehide", onHide)
      document.removeEventListener("visibilitychange", onHide)
      flush()
    }
  }, [])

  const onType = (text: string) => {
    setDraft(text)
    latest.current = { ...latest.current, draft: text }
    dirty.current = true
    setSaving(true)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(flush, SAVE_DELAY)
  }

  // Notes queued by the right-click menu land here the first time Notes
  // opens after a clip, which then becomes the open note.
  const mergeRef = useRef(sp.mergeIncoming)
  useEffect(() => {
    mergeRef.current = sp.mergeIncoming
  })
  useEffect(() => {
    let live = true
    takeScratchpadInbox().then((queued) => {
      if (!live || !queued.length) return
      mergeRef.current(queued)
      const newest = queued.reduce((a, b) =>
        b.updatedAt >= a.updatedAt ? b : a
      )
      setActiveId(newest.id)
      setDraft(newest.text)
    })
    return () => {
      live = false
    }
  }, [])

  const open = (id: string | null) => {
    flush()
    const note = notes.find((n) => n.id === id)
    setActiveId(note ? note.id : null)
    setDraft(note?.text ?? "")
    requestAnimationFrame(() => area.current?.focus())
  }

  const newNote = () => open(null)

  const remove = () => {
    if (!activeId) return
    dirty.current = false
    const rest = notes.filter((n) => n.id !== activeId)
    sp.remove(activeId)
    setActiveId(rest[0]?.id ?? null)
    setDraft(rest[0]?.text ?? "")
    setSaving(false)
    requestAnimationFrame(() => area.current?.focus())
  }

  // Alt+N starts a new note.
  const newRef = useRef(newNote)
  useEffect(() => {
    newRef.current = newNote
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.code === "KeyN") {
        e.preventDefault()
        newRef.current()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const empty = draft === ""
  const isCopied = copied === draft && !empty

  // The open note, kept in the list while it is only a draft.
  const current = notes.find((n) => n.id === activeId)
  const label = (n: TSnippet) =>
    n.id === activeId ? titleOf({ ...n, text: draft }) : titleOf(n)

  // A started-but-unsaved note shows as the "New note" row.
  const drafting = !current && !empty
  const showList = notes.length > 0 || drafting

  const status = sp.error ? (
    <span className="text-destructive">Not saved</span>
  ) : !current && empty ? null : saving ? (
    <span>Saving</span>
  ) : (
    <span className="inline-flex items-center gap-1">
      <Check className="size-3" aria-hidden />
      Saved
    </span>
  )

  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex h-[32rem] flex-col">
        {showList && (
          <nav
            aria-label="Saved notes"
            className="scroll-thin max-h-44 shrink-0 overflow-y-auto border-b px-2 py-2"
          >
            <ul>
              {drafting && (
                <li>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={newNote}
                    className={cn(rowClass, "bg-accent text-accent-foreground")}
                    aria-current="true"
                  >
                    <Plus className="text-muted-foreground" aria-hidden />
                    <span className="min-w-0 flex-1 truncate text-left">
                      New note
                    </span>
                  </Button>
                </li>
              )}
              {notes.map((n) => (
                <li key={n.id}>
                  <Button
                    type="button"
                    variant="ghost"
                    title={titleOf(n)}
                    onClick={() => open(n.id)}
                    className={cn(
                      rowClass,
                      n.id === activeId && "bg-accent text-accent-foreground"
                    )}
                    aria-current={n.id === activeId ? "true" : undefined}
                  >
                    <FileText className="text-muted-foreground" aria-hidden />
                    <span className="min-w-0 flex-1 truncate text-left">
                      {label(n)}
                    </span>
                    {n.pinned && (
                      <Pin
                        className="size-3.5 shrink-0 text-muted-foreground"
                        fill="currentColor"
                        aria-label="Pinned"
                      />
                    )}
                  </Button>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <div className="flex h-9 shrink-0 items-center gap-1 border-b px-2">
          <Button size="sm" onClick={newNote} disabled={!current && empty}>
            <Plus />
            New
          </Button>
          <span className="flex-1" aria-hidden />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => copy(draft)}
                disabled={empty}
                aria-label="Copy note"
              >
                {isCopied ? <Check /> : <Copy />}
              </Button>
            </TooltipTrigger>
            <TooltipContent>{isCopied ? "Copied" : "Copy note"}</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setConfirmOpen(true)}
                disabled={!current}
                aria-label="Delete note"
              >
                <Trash2 />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Delete note</TooltipContent>
          </Tooltip>
        </div>

        <Textarea
          ref={area}
          autoFocus
          value={draft}
          onChange={(e) => onType(e.target.value)}
          placeholder="Start typing. Notes are saved on this device."
          aria-label="Note"
          spellCheck
          className="min-h-0 flex-1 resize-none rounded-none border-0 bg-transparent px-4 py-4 text-base leading-7 shadow-none focus-visible:ring-0 md:text-base dark:bg-transparent"
        />

        <div className="flex items-center justify-between border-t px-4 py-2 text-xs text-muted-foreground tabular-nums">
          {sp.error ? (
            <span className="min-w-0 flex-1 pr-4 text-destructive">
              Storage is full or unavailable, so this stays only while the popup
              is open.
            </span>
          ) : (
            <span>
              {plural(draft.length, "character")} ·{" "}
              {plural(countWords(draft), "word")}
            </span>
          )}
          <span className="flex w-24 justify-end" aria-live="polite">
            {status}
          </span>
        </div>
      </div>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this note?</AlertDialogTitle>
            <AlertDialogDescription>
              {current ? `"${label(current)}"` : "This note"} will be removed
              from this device. You can't undo this.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={remove}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </TooltipProvider>
  )
}
