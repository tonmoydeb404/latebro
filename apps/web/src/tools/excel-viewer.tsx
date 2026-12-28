import type { TToolProps } from "@workspace/tools/types/tool"
import { Button } from "@workspace/ui/components/button"
import { DropdownMenuItem } from "@workspace/ui/components/dropdown-menu"
import { Label } from "@workspace/ui/components/label"
import { Switch } from "@workspace/ui/components/switch"
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import { Download, FolderOpen, X } from "lucide-react"
import Papa from "papaparse"
import { useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import * as XLSX from "xlsx"

import {
  DataEmpty,
  FileDropArea,
  useFilePicker,
  usePasteInput,
} from "~/components/data-empty"
import {
  baseName,
  columnLetter,
  formatBytes,
  GridWorkspace,
  type Matrix,
} from "~/components/data-grid"
import { downloadText } from "~/lib/download"
import { usePersisted } from "~/lib/use-persisted"

const BIG_FILE = 50 * 1024 * 1024
const MAX_MERGE_CELLS = 50_000

type Book = { id: number; name: string; size: number; wb: XLSX.WorkBook }

/** One sheet as text rows. Merged areas can repeat their top-left value. */
function sheetMatrix(ws: XLSX.WorkSheet | undefined, fillMerges: boolean) {
  if (!ws?.["!ref"]) return [] as Matrix
  const range = XLSX.utils.decode_range(ws["!ref"])
  const raw = XLSX.utils.sheet_to_json<unknown[]>(ws, {
    header: 1,
    raw: false,
    defval: "",
    blankrows: true,
  })
  const m: Matrix = raw.map((r) => r.map((c) => (c == null ? "" : String(c))))

  if (fillMerges && ws["!merges"]) {
    for (const g of ws["!merges"]) {
      const r0 = g.s.r - range.s.r
      const c0 = g.s.c - range.s.c
      const area = (g.e.r - g.s.r + 1) * (g.e.c - g.s.c + 1)
      // Only vertical merges (grouped rows) are repeated; wide title banners stay in one cell.
      if (g.e.c !== g.s.c || r0 < 0 || c0 < 0 || area > MAX_MERGE_CELLS) continue
      const v = m[r0]?.[c0]
      if (!v) continue
      for (let r = r0; r <= g.e.r - range.s.r; r++) {
        if (!m[r]) continue
        for (let c = c0; c <= g.e.c - range.s.c; c++) m[r][c] = v
      }
    }
  }

  // Sheets often declare far more blank rows and columns than they use.
  let lastRow = -1
  let lastCol = -1
  for (let r = 0; r < m.length; r++) {
    for (let c = m[r].length - 1; c >= 0; c--) {
      if (m[r][c] !== "") {
        lastRow = r
        if (c > lastCol) lastCol = c
        break
      }
    }
  }
  if (lastRow < 0) return [] as Matrix
  return m.slice(0, lastRow + 1).map((r) => r.slice(0, lastCol + 1))
}

function sampleWorkbook(bigRows?: number): XLSX.WorkBook {
  let seed = 11
  const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)]
  const regions = ["North", "South", "East", "West"]
  const reps = ["Ada Lovelace", "Grace Hopper", "Alan Turing", "Hedy Lamarr", "Linus Torvalds"]
  const items = ["Standing desk", "Monitor arm", "USB-C dock", "Keyboard", "Webcam"]
  const rowsN = bigRows ?? 1000
  const sales: unknown[][] = [["Date", "Region", "Rep", "Item", "Units", "Revenue"]]
  for (let i = 0; i < rowsN; i++) {
    const units = 1 + Math.floor(rnd() * 12)
    sales.push([
      new Date(Date.UTC(2025, 0, 1) + Math.floor(rnd() * 365) * 86400000),
      pick(regions),
      pick(reps),
      pick(items),
      units,
      Math.round(units * (40 + rnd() * 400) * 100) / 100,
    ])
  }
  const summary: unknown[][] = [
    ["Quarterly summary 2025"],
    [],
    ["Region", "Q1", "Q2", "Q3", "Q4"],
    ...regions.map((r) => [r, ...[0, 1, 2, 3].map(() => Math.round(rnd() * 90000))]),
  ]
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(sales, { cellDates: true }), "Sales")
  const s = XLSX.utils.aoa_to_sheet(summary)
  s["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 4 } }]
  XLSX.utils.book_append_sheet(wb, s, "Summary")
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet([["This sheet has no data."]].slice(0, 0)),
    "Empty"
  )
  return wb
}

const readError = (e: unknown, name: string) => {
  const msg = e instanceof Error ? e.message : String(e)
  if (/password|encrypt/i.test(msg))
    return `${name} is password-protected. Remove the password in Excel and open it again.`
  return `${name} is corrupt or in a format this viewer cannot read (${msg}).`
}

export const ExcelViewerTool = (_props: TToolProps) => {
  void _props
  const [book, setBook] = useState<Book | null>(null)
  const [active, setActive] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [hasHeader, setHasHeader] = usePersisted("latebro:excel-viewer:header", true)
  const [fill, setFill] = usePersisted("latebro:excel-viewer:fill-merges", true)
  // Edits made in the grid, kept per sheet so switching tabs preserves them.
  const [edits, setEdits] = useState<Record<string, Matrix>>({})
  const ids = useRef(0)

  const derived = useMemo(
    () => (book ? sheetMatrix(book.wb.Sheets[active], fill) : []),
    [book, active, fill]
  )
  const matrix = useMemo(
    () => (book && edits[active] ? edits[active] : derived),
    [book, active, edits, derived]
  )

  const load = (read: () => Promise<XLSX.WorkBook> | XLSX.WorkBook, name: string, size: number) => {
    setBusy(true)
    setError("")
    // Let the loading state paint before the synchronous parse.
    setTimeout(async () => {
      try {
        const wb = await read()
        if (!wb.SheetNames.length) throw new Error("the workbook has no sheets")
        setBook({ id: ++ids.current, name, size, wb })
        setActive(wb.SheetNames[0])
        setEdits({})
      } catch (e) {
        setError(readError(e, name))
      } finally {
        setBusy(false)
      }
    }, 30)
  }

  const openFile = (file: File) => {
    if (file.size > BIG_FILE)
      toast.warning(
        `${formatBytes(file.size)} is large. Reading it may take a while and use a lot of memory.`
      )
    load(
      async () =>
        XLSX.read(await file.arrayBuffer(), {
          type: "array",
          cellDates: true,
          dense: true,
        }),
      file.name,
      file.size
    )
  }

  const picker = useFilePicker(".xlsx,.xlsm,.xlsb,.xls,.ods,.fods,.csv,.tsv", openFile)
  usePasteInput(
    () => toast.info("Paste works for files. Copy a spreadsheet file and paste it here."),
    openFile
  )

  const samples = [
    {
      label: "Sales workbook (3 sheets)",
      onSelect: () => load(() => sampleWorkbook(), "sales-sample.xlsx", 0),
    },
    {
      label: "Large sheet (100,000 rows)",
      onSelect: () => load(() => sampleWorkbook(100_000), "sales-100k-sample.xlsx", 0),
    },
  ]

  const hiddenSheets = new Set(
    book?.wb.Workbook?.Sheets?.filter((s) => s.Hidden).map((s) => s.name)
  )
  const merges = book?.wb.Sheets[active]?.["!merges"]?.length ?? 0

  return (
    <FileDropArea onFile={openFile} label="Drop a spreadsheet to open it">
      {picker.input}
      {!book ? (
        <DataEmpty
          title="Drop a spreadsheet here"
          description="Open an Excel or OpenDocument file and browse every sheet as a fast, sortable table."
          formats="Reads .xlsx, .xls, .xlsm, .xlsb and .ods."
          busy={busy}
          error={error}
          onChoose={picker.open}
          samples={samples}
        />
      ) : (
        <GridWorkspace
          key={`${book.id}:${active}:${fill}`}
          matrix={matrix}
          hasHeader={hasHeader}
          onHasHeaderChange={setHasHeader}
          fileName={`${book.name} / ${active}`}
          toolKey="excel-viewer"
          columnName={columnLetter}
          onMatrixChange={(next) =>
            setEdits((e) => ({ ...e, [active]: next }))
          }
          headerExtra={
            <>
              <Button variant="ghost" size="sm" onClick={picker.open}>
                <FolderOpen /> Open
              </Button>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Close file"
                    onClick={() => setBook(null)}
                  >
                    <X />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Close file</TooltipContent>
              </Tooltip>
            </>
          }
          exportItems={
            <DropdownMenuItem
              disabled={!matrix.length}
              onSelect={() => {
                downloadText(
                  `${baseName(book.name)}-${active}.csv`,
                  Papa.unparse(matrix),
                  "text/csv;charset=utf-8"
                )
                toast.success(`Exported sheet "${active}" as CSV`)
              }}
            >
              <Download /> Whole sheet &quot;{active}&quot; as CSV
            </DropdownMenuItem>
          }
          toolbarExtra={
            merges > 0 ? (
              <div className="flex items-center gap-2">
                <Switch
                id="excel-fill"
                checked={fill}
                onCheckedChange={(v) => {
                  setFill(v)
                  setEdits({})
                }}
              />
                <Label htmlFor="excel-fill" className="text-sm">
                  Repeat grouped cells
                </Label>
              </div>
            ) : null
          }
          bottomBar={
            <div className="shrink-0 overflow-x-auto border-t bg-muted/30 px-2 py-1">
              <Tabs value={active} onValueChange={setActive}>
                <TabsList className="h-8">
                  {book.wb.SheetNames.map((n) => (
                    <TabsTrigger key={n} value={n} className="flex-none px-3">
                      {n}
                      {hiddenSheets.has(n) && (
                        <span className="text-xs text-muted-foreground">
                          hidden
                        </span>
                      )}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </div>
          }
          statusExtra={
            <>
              {merges > 0 && <span>{merges} merged ranges</span>}
              {book.size > 0 && <span>{formatBytes(book.size)}</span>}
            </>
          }
          emptyMessage={{
            title: "This sheet is empty",
            description: "Pick another sheet below, or open a different file.",
          }}
        />
      )}
      {book && error && (
        <p className="absolute bottom-12 left-1/2 z-40 -translate-x-1/2 rounded-md border bg-card px-3 py-1.5 text-sm text-destructive shadow-md">
          {error}
        </p>
      )}
    </FileDropArea>
  )
}
