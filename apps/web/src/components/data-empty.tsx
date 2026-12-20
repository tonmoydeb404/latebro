import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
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
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Spinner } from "@workspace/ui/components/spinner"
import {
  ClipboardPaste,
  FolderOpen,
  Sparkles,
  TriangleAlert,
  Upload,
} from "lucide-react"
import {
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type ReactNode,
} from "react"

import { CodeEditor } from "~/components/code-editor"

/** A hidden file input opened from a shadcn Button. */
export function useFilePicker(accept: string, onFile: (file: File) => void) {
  const ref = useRef<HTMLInputElement>(null)
  const input = (
    <input
      ref={ref}
      type="file"
      accept={accept}
      className="sr-only"
      tabIndex={-1}
      aria-hidden
      onChange={(e) => {
        const f = e.target.files?.[0]
        if (f) onFile(f)
        e.target.value = ""
      }}
    />
  )
  return { open: () => ref.current?.click(), input }
}

/** Wraps a tool so a file can be dropped anywhere on it. */
export function FileDropArea({
  onFile,
  children,
  label = "Drop a file to open it",
}: {
  onFile: (file: File) => void
  children: ReactNode
  label?: string
}) {
  const [dragging, setDragging] = useState(false)
  const depth = useRef(0)
  const hasFiles = (e: DragEvent) => e.dataTransfer.types.includes("Files")
  return (
    <div
      className="relative h-full min-h-0"
      onDragEnter={(e) => {
        if (!hasFiles(e)) return
        depth.current++
        setDragging(true)
      }}
      onDragOver={(e) => {
        if (hasFiles(e)) e.preventDefault()
      }}
      onDragLeave={(e) => {
        if (!hasFiles(e)) return
        depth.current = Math.max(0, depth.current - 1)
        if (!depth.current) setDragging(false)
      }}
      onDrop={(e) => {
        if (!hasFiles(e)) return
        e.preventDefault()
        depth.current = 0
        setDragging(false)
        const f = e.dataTransfer.files[0]
        if (f) onFile(f)
      }}
    >
      {children}
      {dragging && (
        <div className="pointer-events-none absolute inset-2 z-50 grid place-items-center rounded-lg border-2 border-dashed border-primary bg-background/90 text-primary">
          <div className="flex items-center gap-2 text-lg font-medium">
            <Upload className="size-5" /> {label}
          </div>
        </div>
      )}
    </div>
  )
}

/** Ctrl/Cmd+V anywhere outside a field: open pasted files or text. */
export function usePasteInput(
  onText: (text: string) => void,
  onFile: (file: File) => void
) {
  const text = useRef(onText)
  const file = useRef(onFile)
  useEffect(() => {
    text.current = onText
    file.current = onFile
  })
  useEffect(() => {
    const handler = (e: ClipboardEvent) => {
      const t = e.target as HTMLElement | null
      if (
        t?.closest("input, textarea, [contenteditable='true'], .monaco-editor")
      )
        return
      const f = e.clipboardData?.files[0]
      if (f) {
        e.preventDefault()
        file.current(f)
        return
      }
      const s = e.clipboardData?.getData("text")
      if (s?.trim()) {
        e.preventDefault()
        text.current(s)
      }
    }
    window.addEventListener("paste", handler)
    return () => window.removeEventListener("paste", handler)
  }, [])
}

export function PasteDialog({
  open,
  onOpenChange,
  title,
  description,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  onSubmit: (text: string) => void
}) {
  const [text, setText] = useState("")
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="h-72 overflow-hidden rounded-md border">
          <CodeEditor
            value={text}
            onChange={setText}
            language="plaintext"
            placeholder="Paste text here"
          />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={!text.trim()}
            onClick={() => {
              onSubmit(text)
              setText("")
              onOpenChange(false)
            }}
          >
            Open
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export type Sample = { label: string; onSelect: () => void }

export function DataEmpty({
  title,
  description,
  formats,
  busy,
  error,
  onChoose,
  onPaste,
  samples,
}: {
  title: string
  description: string
  formats: string
  busy?: boolean
  error?: string
  onChoose: () => void
  onPaste?: () => void
  samples: Sample[]
}) {
  return (
    <div className="flex size-full flex-col gap-3 p-4">
      <Empty className="min-h-0 flex-1 rounded-xl border-2 bg-muted/20">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            {busy ? <Spinner /> : <Upload />}
          </EmptyMedia>
          <EmptyTitle className="text-lg">
            {busy ? "Reading file" : title}
          </EmptyTitle>
          <EmptyDescription>
            {busy
              ? "Parsing everything locally. Large files can take a few seconds."
              : description}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent className="flex-row flex-wrap justify-center">
          <Button onClick={onChoose} disabled={busy}>
            <FolderOpen /> Choose file
          </Button>
          {onPaste && (
            <Button variant="outline" onClick={onPaste} disabled={busy}>
              <ClipboardPaste /> Paste text
            </Button>
          )}
          {samples.length === 1 ? (
            <Button
              variant="ghost"
              onClick={samples[0].onSelect}
              disabled={busy}
            >
              <Sparkles /> Load a sample
            </Button>
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" disabled={busy}>
                  <Sparkles /> Load a sample
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                {samples.map((s) => (
                  <DropdownMenuItem key={s.label} onSelect={s.onSelect}>
                    {s.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </EmptyContent>
        <p className="text-xs text-muted-foreground">
          {formats} Nothing is uploaded: the file is read in this tab.
        </p>
      </Empty>
      {error && (
        <Alert variant="destructive">
          <TriangleAlert />
          <AlertTitle>Could not open that file</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  )
}
