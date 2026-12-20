"use client"

import {
  TSnippet,
  useScratchpad,
} from "@workspace/tools/lib/clipboard-scratchpad-store"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Textarea } from "@workspace/ui/components/textarea"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import { Check, Copy, Plus, Trash2 } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"

const SAVE_DELAY = 150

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
        <div className="flex items-center gap-2 border-b px-4 py-2">
          <Select
            value={current ? current.id : ""}
            onValueChange={(v) => open(v)}
          >
            <SelectTrigger
              className="min-w-0 flex-1"
              aria-label="Choose a note"
            >
              <SelectValue placeholder="New note" />
            </SelectTrigger>
            <SelectContent position="popper" align="start">
              {notes.map((n) => (
                <SelectItem key={n.id} value={n.id}>
                  {label(n)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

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
          <Button size="sm" onClick={newNote} disabled={!current && empty}>
            <Plus />
            New
          </Button>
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
