import {
  Badge,
} from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import { Label } from "@workspace/ui/components/label"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@workspace/ui/components/resizable"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Switch } from "@workspace/ui/components/switch"
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import { Toggle } from "@workspace/ui/components/toggle"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import { cn } from "@workspace/ui/lib/utils"
import {
  Copy,
  Download,
  FileX2,
  ListFilter,
  PanelRight,
  Plus,
  Redo2,
  Search,
  Undo2,
  X,
} from "lucide-react"
import Papa from "papaparse"
import {
  DataGrid,
  renderSortIcon,
  renderSortPriority,
} from "react-data-grid"
import type {
  CellCopyArgs,
  CellPasteArgs,
  Column,
  FillEvent,
  PositionChangeArgs,
  RenderCellContentProps,
  RenderEditCellContentProps,
  RenderHeaderCellContentProps,
  SortColumn,
} from "react-data-grid"
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type ReactNode,
  type RefObject,
} from "react"
import { toast } from "sonner"

import "react-data-grid/lib/styles.css"
import "./data-grid.css"

import { HeaderActions } from "~/components/header-actions"
import { downloadText } from "~/lib/download"
import { usePersisted } from "~/lib/use-persisted"

/* ------------------------------------------------------------------ */
/* Data helpers                                                        */
/* ------------------------------------------------------------------ */

export type Matrix = string[][]
export type Sort = { col: number; dir: "asc" | "desc" } | null
export type Selection = { row: number; col: number } | null

const NUMBER_RE = /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i
const INT_RE = /^[-+]?\d+$/
const DATE_RE =
  /^(\d{4}-\d{1,2}-\d{1,2}([T ]\d{1,2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[-+]\d{2}:?\d{2})?)?|\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4})$/
const BOOL_RE = /^(true|false|yes|no)$/i

export const formatBytes = (bytes: number) =>
  bytes < 1024
    ? `${bytes} B`
    : bytes < 1048576
      ? `${(bytes / 1024).toFixed(1)} KB`
      : `${(bytes / 1048576).toFixed(1)} MB`

const fmt = (n: number) => n.toLocaleString("en-US")

export const baseName = (name: string) => name.replace(/\.[^.]+$/, "") || name

const cellAt = (row: string[], c: number) => row[c] ?? ""

/** Pad a row with empty cells so it is exactly `width` wide. */
const padRow = (row: string[], width: number) =>
  row.length >= width ? row : row.concat(Array<string>(width - row.length).fill(""))

/** Longest row, so ragged CSV files still get a column for every value. */
export const columnCountOf = (matrix: Matrix) => {
  let max = 0
  for (const r of matrix) if (r.length > max) max = r.length
  return max
}

export const columnLetter = (i: number) => {
  let s = ""
  let n = i + 1
  while (n > 0) {
    const m = (n - 1) % 26
    s = String.fromCharCode(65 + m) + s
    n = Math.floor((n - 1) / 26)
  }
  return s
}

/** Cheap type guess for the first rows of a column, used for alignment. */
function sampleIsNumeric(rows: Matrix, c: number) {
  let seen = 0
  for (let i = 0; i < rows.length && seen < 200; i++) {
    const v = cellAt(rows[i], c).trim()
    if (!v) continue
    seen++
    if (!NUMBER_RE.test(v)) return false
  }
  return seen > 0
}

const collator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: "base",
})

const haystackCache = new WeakMap<Matrix, string[]>()
function haystackFor(rows: Matrix) {
  let h = haystackCache.get(rows)
  if (!h) {
    h = rows.map((r) => r.join("\u0001").toLowerCase())
    haystackCache.set(rows, h)
  }
  return h
}

function computeOrder(
  rows: Matrix,
  search: string,
  filters: Record<number, string>,
  sort: Sort
) {
  const q = search.trim().toLowerCase()
  const active = Object.entries(filters)
    .filter(([, v]) => v.trim())
    .map(([c, v]) => [Number(c), v.trim().toLowerCase()] as const)

  let order: number[]
  if (!q && !active.length) {
    order = Array.from({ length: rows.length }, (_, i) => i)
  } else {
    const hay = q ? haystackFor(rows) : null
    order = []
    for (let i = 0; i < rows.length; i++) {
      if (hay && !hay[i].includes(q)) continue
      let ok = true
      for (const [c, v] of active) {
        if (!cellAt(rows[i], c).toLowerCase().includes(v)) {
          ok = false
          break
        }
      }
      if (ok) order.push(i)
    }
  }

  if (sort) {
    const { col, dir } = sort
    const sign = dir === "asc" ? 1 : -1
    let numeric = true
    const nums = new Float64Array(rows.length)
    for (let i = 0; i < rows.length; i++) {
      const v = cellAt(rows[i], col).trim()
      if (!v) {
        nums[i] = NaN
        continue
      }
      if (!NUMBER_RE.test(v)) {
        numeric = false
        break
      }
      nums[i] = Number(v)
    }
    // Empty cells always sort last, whichever way the column goes.
    order.sort((a, b) => {
      if (numeric) {
        const x = nums[a]
        const y = nums[b]
        const xn = Number.isNaN(x)
        const yn = Number.isNaN(y)
        if (xn || yn) return xn === yn ? 0 : xn ? 1 : -1
        return (x - y) * sign
      }
      const x = cellAt(rows[a], col)
      const y = cellAt(rows[b], col)
      if (!x || !y) return !x === !y ? 0 : !x ? 1 : -1
      return collator.compare(x, y) * sign
    })
  }
  return order
}

export type ColumnKind =
  "empty" | "boolean" | "integer" | "number" | "date" | "text"

export type ColumnStats = {
  kind: ColumnKind
  total: number
  empty: number
  distinct: number
  distinctCapped: boolean
  top: { value: string; count: number }[]
  min?: number
  max?: number
  mean?: number
  minLen: number
  maxLen: number
}

const DISTINCT_CAP = 200_000

export function analyzeColumn(
  rows: Matrix,
  order: number[],
  c: number
): ColumnStats {
  const counts = new Map<string, number>()
  let capped = false
  let empty = 0
  let nBool = 0
  let nInt = 0
  let nNum = 0
  let nDate = 0
  let min = Infinity
  let max = -Infinity
  let sum = 0
  let minLen = Infinity
  let maxLen = 0
  for (const i of order) {
    const v = cellAt(rows[i], c)
    const t = v.trim()
    if (!t) {
      empty++
      continue
    }
    if (v.length < minLen) minLen = v.length
    if (v.length > maxLen) maxLen = v.length
    const hit = counts.get(v)
    if (hit !== undefined) counts.set(v, hit + 1)
    else if (counts.size < DISTINCT_CAP) counts.set(v, 1)
    else capped = true
    if (BOOL_RE.test(t)) nBool++
    if (NUMBER_RE.test(t)) {
      nNum++
      if (INT_RE.test(t)) nInt++
      const n = Number(t)
      if (n < min) min = n
      if (n > max) max = n
      sum += n
    } else if (DATE_RE.test(t)) nDate++
  }
  const filled = order.length - empty
  const most = (n: number) => filled > 0 && n / filled >= 0.95
  let kind: ColumnKind = "text"
  if (filled === 0) kind = "empty"
  else if (most(nBool)) kind = "boolean"
  else if (most(nInt)) kind = "integer"
  else if (most(nNum)) kind = "number"
  else if (most(nDate)) kind = "date"
  const numeric = kind === "integer" || kind === "number"
  const top = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([value, count]) => ({ value, count }))
  return {
    kind,
    total: order.length,
    empty,
    distinct: counts.size,
    distinctCapped: capped,
    top,
    min: numeric ? min : undefined,
    max: numeric ? max : undefined,
    mean: numeric && nNum ? sum / nNum : undefined,
    minLen: Number.isFinite(minLen) ? minLen : 0,
    maxLen,
  }
}

const uniqueNames = (names: string[]) => {
  const seen = new Map<string, number>()
  return names.map((n) => {
    const hit = seen.get(n) ?? 0
    seen.set(n, hit + 1)
    return hit ? `${n}_${hit + 1}` : n
  })
}

const prettyValue = (v: string) => {
  const t = v.trim()
  if (t.length > 1 && (t[0] === "{" || t[0] === "[")) {
    try {
      return JSON.stringify(JSON.parse(t), null, 2)
    } catch {
      return v
    }
  }
  return v
}

/* ------------------------------------------------------------------ */
/* The editable grid (react-data-grid)                                 */
/* ------------------------------------------------------------------ */

/** A grid row: stable `id` = its index in the current data rows. */
type GridRow = { id: number; cells: string[] }

/** Excel-style TSV from the clipboard; quoted multiline cells included. */
const parseTsv = (text: string): string[][] => {
  const res = Papa.parse<string[]>(text.trim(), { delimiter: "\t" })
  return res.data
}

const MENU_ITEM =
  "ed-menu-item text-left disabled:cursor-default disabled:opacity-50"

/**
 * Text editor for `{ id, cells[] }` rows. RDG's built-in renderTextEditor
 * reads `row[column.key]`, which does not exist on array-cell rows, so the
 * editor would always open (and commit) on a ghost key.
 */
function CellsTextEditor({
  row,
  column,
  numeric,
  onRowChange,
  onClose,
}: RenderEditCellContentProps<GridRow> & { numeric?: boolean }) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    ref.current?.focus()
    ref.current?.select()
  }, [])
  const key = Number(column.key)
  return (
    <input
      ref={ref}
      className="ed-cell-editor"
      aria-label={typeof column.name === "string" ? column.name : undefined}
      value={row.cells[key] ?? ""}
      style={numeric ? { textAlign: "right" } : undefined}
      onChange={(e) =>
        onRowChange({
          ...row,
          cells: padRow(row.cells, key + 1).map((v, i) => (i === key ? e.target.value : v)),
        })
      }
      onBlur={() => onClose(true, false)}
    />
  )
}

/** Column header: editable name (or plain name) over the filter input. */
function HeaderCell({
  col,
  name,
  hasHeader,
  filterValue,
  sortDirection,
  priority,
  cbs,
}: {
  col: number
  name: string
  hasHeader: boolean
  filterValue: string | undefined
  sortDirection: RenderHeaderCellContentProps<GridRow>["sortDirection"]
  priority: RenderHeaderCellContentProps<GridRow>["priority"]
  cbs: RefObject<{
    onRenameHeader: (col: number, value: string) => void
    onFilter: (col: number, value: string) => void
    onColMenu: (x: number, y: number, col: number) => void
  }>
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const close = () => {
    if (draft !== null && draft !== name) cbs.current?.onRenameHeader(col, draft)
    setDraft(null)
  }
  return (
    <div
      className="ed-head"
      onContextMenu={(e) => {
        e.preventDefault()
        cbs.current?.onColMenu(e.clientX, e.clientY, col)
      }}
    >
      <div className="ed-head-name">
        {hasHeader ? (
          <input
            className="ed-head-input"
            value={draft ?? name}
            aria-label={`Rename ${name}`}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={close}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              e.stopPropagation()
              if (e.key === "Enter") e.currentTarget.blur()
              if (e.key === "Escape") setDraft(null)
            }}
          />
        ) : (
          <span className="min-w-0 flex-1 truncate px-1" title={name}>
            {name}
          </span>
        )}
        {renderSortIcon({ sortDirection })}
        {renderSortPriority({ priority })}
      </div>
      {filterValue !== undefined && (
        <input
          className="ed-head-filter rounded-none outline-none"
          value={filterValue}
          aria-label={`Filter ${name}`}
          placeholder="Filter"
          onChange={(e) => cbs.current?.onFilter(col, e.target.value)}
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        />
      )}
    </div>
  )
}

type EditGridProps = {
  fileName: string
  /** Display names of the data columns (row-number column excluded). */
  columns: string[]
  /** View rows: filtered and sorted, `id` = index into the data rows. */
  rows: GridRow[]
  colCount: number
  /** Initial widths per data column. */
  widths: number[]
  numeric: boolean[]
  sortColumns: readonly SortColumn[]
  onSortColumnsChange: (cols: SortColumn[]) => void
  showFilters: boolean
  filters: Record<number, string>
  onFilter: (col: number, value: string) => void
  hasHeader: boolean
  onSelect: (s: Selection) => void
  dimmed?: boolean
  /** Commit cell edits and fills (view rows with replaced entries). */
  onRowsCommit: (rows: GridRow[]) => void
  /** Spread a pasted TSV block from the active cell over the view. */
  onPasteSpread: (anchorId: number, anchorCol: number, tsv: string[][]) => void
  /** Clear one cell (Delete/Backspace on an active cell). */
  onClearCell: (rowId: number, col: number) => void
  onRenameHeader: (col: number, value: string) => void
  onColMenu: (x: number, y: number, col: number) => void
  onRowMenu: (x: number, y: number, rowId: number) => void
}

function EditGrid({
  fileName,
  columns,
  rows,
  colCount,
  widths,
  numeric,
  sortColumns,
  onSortColumnsChange,
  showFilters,
  filters,
  onFilter,
  hasHeader,
  onSelect,
  dimmed,
  onRowsCommit,
  onPasteSpread,
  onClearCell,
  onRenameHeader,
  onColMenu,
  onRowMenu,
}: EditGridProps) {
  // Latest callbacks for the memoized column definitions.
  const cbs = useRef({ onRenameHeader, onFilter, onColMenu })
  useEffect(() => {
    cbs.current = { onRenameHeader, onFilter, onColMenu }
  })
  // Paste context stashed in onCellPaste, applied in onRowsChange: RDG only
  // re-delivers the active row, but the TSV may span many rows and columns.
  const paste = useRef<{
    tsv: string[][]
    anchorId: number
    anchorCol: number
  } | null>(null)

  const numW = Math.max(48, String(rows.length).length * 8 + 24)

  /** Data-column index of a calculated column, or -1 for the number column. */
  const dataCol = (column: { key: string }) => {
    const c = Number(column.key)
    return Number.isNaN(c) || column.key === "#" ? -1 : c
  }

  const track = useCallback(
    (args: { rowIdx: number; column?: { key: string } | undefined }) => {
      const c = args.column ? dataCol(args.column) : -1
      onSelect(args.column && c >= 0 ? { row: args.rowIdx, col: c } : null)
    },
    [onSelect]
  )

  const gridColumns = useMemo<Column<GridRow>[]>(() => {
    const numberColumn: Column<GridRow> = {
      key: "#",
      name: "#",
      frozen: "start",
      width: numW,
      resizable: false,
      sortable: false,
      renderCell: ({ row }) => (
        <div className="flex h-full items-center justify-end bg-muted/60 px-2 text-xs text-muted-foreground tabular-nums">
          {row.id + 1}
        </div>
      ),
      renderHeaderCell: () => (
        <div className="flex h-full items-center justify-end px-2 text-xs text-muted-foreground">
          {showFilters ? <ListFilter className="size-3.5" /> : "#"}
        </div>
      ),
    }

    const data = columns.map((name, c) => {
      const column: Column<GridRow> = {
        key: String(c),
        name,
        width: widths[c],
        renderEditCell: (props) => (
          <CellsTextEditor {...props} numeric={numeric[c]} />
        ),
        renderCell: ({ row, column }: RenderCellContentProps<GridRow>) => {
          const value = row.cells[Number(column.key)] ?? ""
          return (
            <div
              className={cn(
                "h-full w-full truncate",
                numeric[c] && "text-right tabular-nums"
              )}
              title={value}
            >
              {value.replace(/\n/g, " ⏎ ")}
            </div>
          )
        },
        renderHeaderCell: (props: RenderHeaderCellContentProps<GridRow>) => (
          <HeaderCell
            col={c}
            name={name}
            hasHeader={hasHeader}
            filterValue={showFilters ? filters[c] ?? "" : undefined}
            sortDirection={props.sortDirection}
            priority={props.priority}
            cbs={cbs}
          />
        ),
      }
      return column
    })
    return [numberColumn, ...data]
  }, [columns, widths, numeric, hasHeader, showFilters, filters, numW, cbs])

  const handleCellCopy = ({ row, column }: CellCopyArgs<GridRow>, event: ClipboardEvent) => {
    // A text selection inside the cell (partial copy) wins over the whole cell.
    if (globalThis.getSelection()?.isCollapsed === false) return
    const value = row.cells[Number(column.key)] ?? ""
    if (!value) return
    event.clipboardData.setData("text/plain", value)
    event.preventDefault()
  }

  const handleCellPaste = ({ row, column }: CellPasteArgs<GridRow>, event: ClipboardEvent) => {
    const text = event.clipboardData.getData("text/plain")
    paste.current = {
      tsv: text ? parseTsv(text) : [],
      anchorId: row.id,
      anchorCol: Number(column.key),
    }
    return { ...row }
  }

  const handleFill = ({ columnKey, sourceRow, targetRow }: FillEvent<GridRow>): GridRow => ({
    ...targetRow,
    cells: padRow(targetRow.cells, colCount).map((v, i) =>
      i === Number(columnKey) ? (sourceRow.cells[Number(columnKey)] ?? "") : v
    ),
  })

  const handleRowsChange = (nextRows: GridRow[]) => {
    const pending = paste.current
    paste.current = null
    if (pending) {
      onPasteSpread(pending.anchorId, pending.anchorCol, pending.tsv)
      return
    }
    onRowsCommit(nextRows)
  }

  const handleKeyDown = (
    args: {
      mode: string
      row: GridRow
      column?: { key: string } | undefined
    },
    event: { key: string; preventDefault: () => void }
  ) => {
    if (args.mode !== "ACTIVE" || !args.column) return
    const col = dataCol(args.column)
    if (col < 0) return
    if (event.key === "Delete" || event.key === "Backspace") {
      if (args.row.cells[col] === "") return
      event.preventDefault()
      onClearCell(args.row.id, col)
    }
  }

  return (
    <div
      className={cn("relative size-full", dimmed && "opacity-60 transition-opacity")}
    >
      <DataGrid<GridRow, unknown, number>
        className="ed-data-grid size-full"
        columns={gridColumns}
        rows={rows}
        getRowKey={(r) => r.id}
        rowHeight={28}
        headerRowHeight={showFilters ? 58 : 34}
        defaultColumnOptions={{ resizable: true }}
        sortColumns={sortColumns}
        onSortColumnsChange={onSortColumnsChange}
        onRowsChange={handleRowsChange}
        onFill={handleFill}
        onCellCopy={handleCellCopy}
        onCellPaste={handleCellPaste}
        onCellMouseDown={(args) => track(args)}
        onActivePositionChange={(args: PositionChangeArgs<GridRow>) => track(args)}
        onCellContextMenu={(args, event) => {
          event.preventDefault()
          onRowMenu(event.clientX, event.clientY, args.row.id)
        }}
        onCellKeyDown={handleKeyDown}
        renderers={{
          noRowsFallback: (
            <div className="flex h-24 items-center justify-center text-sm text-muted-foreground">
              Nothing to show.
            </div>
          ),
        }}
        aria-label={`${fileName} table`}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Inspector: cell and column details                                  */
/* ------------------------------------------------------------------ */

const KIND_LABEL: Record<ColumnKind, string> = {
  empty: "Empty",
  boolean: "Boolean",
  integer: "Integer",
  number: "Number",
  date: "Date",
  text: "Text",
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="truncate text-right tabular-nums">{value}</dd>
    </div>
  )
}

const num = (n: number | undefined) =>
  n === undefined
    ? "-"
    : n.toLocaleString("en-US", { maximumFractionDigits: 4 })

type InspectorProps = {
  columns: string[]
  rows: Matrix
  order: number[]
  selected: Selection
  onSelect: (s: Selection) => void
  onFilterValue: (col: number, value: string) => void
}

function Inspector({
  columns,
  rows,
  order,
  selected,
  onSelect,
  onFilterValue,
}: InspectorProps) {
  const [tab, setTab] = useState("cell")
  const [picked, setPicked] = useState(0)
  const col = Math.min(selected ? selected.col : picked, columns.length - 1)

  const stats = useMemo(
    () => (tab === "column" ? analyzeColumn(rows, order, col) : null),
    [tab, rows, order, col]
  )

  const srcRow = selected ? rows[order[selected.row]] : undefined
  const value = srcRow ? cellAt(srcRow, selected!.col) : ""

  const copy = (text: string, what: string) =>
    navigator.clipboard
      .writeText(text)
      .then(() => toast.success(`${what} copied`))

  return (
    <div className="flex h-full min-h-0 flex-col border-l bg-background">
      <Tabs value={tab} onValueChange={setTab} className="gap-0">
        <TabsList className="m-2 grid grid-cols-2">
          <TabsTrigger value="cell">Cell</TabsTrigger>
          <TabsTrigger value="column">Column</TabsTrigger>
        </TabsList>
      </Tabs>
      <ScrollArea className="min-h-0 flex-1">
        <div className="space-y-4 p-3 pt-1">
          {tab === "cell" &&
            (!srcRow ? (
              <p className="text-sm text-muted-foreground">
                Click a cell to read its full value. Double-click or press
                Enter to edit it.
              </p>
            ) : (
              <>
                <div>
                  <p className="text-xs text-muted-foreground">
                    Row {fmt(order[selected!.row] + 1)} ·{" "}
                    {columns[selected!.col]}
                  </p>
                  <div className="mt-1.5 max-h-72 overflow-auto rounded-md border bg-muted/40 p-2 font-mono text-xs break-words whitespace-pre-wrap">
                    {value === "" ? (
                      <span className="text-muted-foreground">(empty)</span>
                    ) : (
                      prettyValue(value)
                    )}
                  </div>
                  <div className="mt-2 flex gap-1.5">
                    <Button
                      size="xs"
                      variant="outline"
                      onClick={() => copy(value, "Value")}
                    >
                      <Copy /> Copy value
                    </Button>
                    <Button
                      size="xs"
                      variant="outline"
                      onClick={() =>
                        copy(
                          JSON.stringify(
                            Object.fromEntries(
                              uniqueNames(columns).map((n, i) => [
                                n,
                                cellAt(srcRow, i),
                              ])
                            ),
                            null,
                            2
                          ),
                          "Row"
                        )
                      }
                    >
                      <Copy /> Row as JSON
                    </Button>
                  </div>
                </div>
                <div>
                  <p className="mb-1 text-xs font-medium text-muted-foreground">
                    All fields in this row
                  </p>
                  <dl className="divide-y rounded-md border">
                    {columns.map((name, i) => (
                      <Button
                        key={i}
                        variant="ghost"
                        onClick={() => onSelect({ row: selected!.row, col: i })}
                        className={cn(
                          "h-auto w-full flex-col items-start gap-0 rounded-none px-2 py-1.5 text-left font-normal whitespace-normal",
                          i === selected!.col && "bg-accent"
                        )}
                      >
                        <span className="text-xs text-muted-foreground">
                          {name}
                        </span>
                        <span className="line-clamp-2 w-full text-sm break-words">
                          {cellAt(srcRow, i) || (
                            <span className="text-muted-foreground">
                              (empty)
                            </span>
                          )}
                        </span>
                      </Button>
                    ))}
                  </dl>
                </div>
              </>
            ))}

          {tab === "column" && stats && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="stats-col">Column</Label>
                <Select
                  value={String(col)}
                  onValueChange={(v) => {
                    setPicked(Number(v))
                    if (selected) onSelect({ ...selected, col: Number(v) })
                  }}
                >
                  <SelectTrigger id="stats-col" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {columns.map((n, i) => (
                      <SelectItem key={i} value={String(i)}>
                        {n}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <dl className="divide-y rounded-md border px-2">
                <Stat
                  label="Type guess"
                  value={
                    <Badge variant="secondary">{KIND_LABEL[stats.kind]}</Badge>
                  }
                />
                <Stat label="Rows in view" value={fmt(stats.total)} />
                <Stat
                  label="Distinct"
                  value={`${fmt(stats.distinct)}${stats.distinctCapped ? "+" : ""}`}
                />
                <Stat
                  label="Empty"
                  value={`${fmt(stats.empty)}${
                    stats.total
                      ? ` (${((stats.empty / stats.total) * 100).toFixed(1)}%)`
                      : ""
                  }`}
                />
                {stats.min !== undefined && (
                  <>
                    <Stat label="Min" value={num(stats.min)} />
                    <Stat label="Max" value={num(stats.max)} />
                    <Stat label="Mean" value={num(stats.mean)} />
                  </>
                )}
                {stats.kind === "text" && (
                  <Stat
                    label="Length"
                    value={`${stats.minLen} to ${stats.maxLen}`}
                  />
                )}
              </dl>
              {stats.top.length > 0 && (
                <div>
                  <p className="mb-1 text-xs font-medium text-muted-foreground">
                    Top values (click to filter)
                  </p>
                  <ul className="space-y-0.5">
                    {stats.top.map((t) => {
                      const filled = stats.total - stats.empty || 1
                      return (
                        <li key={t.value}>
                          <Button
                            variant="ghost"
                            onClick={() => onFilterValue(col, t.value)}
                            className="relative h-7 w-full justify-between gap-2 overflow-hidden px-2 font-normal"
                          >
                            <span
                              aria-hidden
                              className="absolute inset-y-0 left-0 bg-primary/15"
                              style={{ width: `${(t.count / filled) * 100}%` }}
                            />
                            <span className="relative truncate">{t.value}</span>
                            <span className="relative text-xs text-muted-foreground tabular-nums">
                              {fmt(t.count)}
                            </span>
                          </Button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Workspace: toolbar + grid + inspector + status bar                  */
/* ------------------------------------------------------------------ */

const HISTORY_LIMIT = 50

const defaultColumnName = (i: number) => `Column ${i + 1}`

export type GridWorkspaceProps = {
  /** Every row of the source, header row included. */
  matrix: Matrix
  hasHeader: boolean
  onHasHeaderChange: (value: boolean) => void
  /** File name used for exports and the status bar. */
  fileName: string
  /** Storage namespace, e.g. "csv-viewer". */
  toolKey: string
  /** Notified whenever an edit changes the matrix (exports stay internal). */
  onMatrixChange?: (matrix: Matrix) => void
  /** Name for a column that has no header text. */
  columnName?: (index: number) => string
  /** Extra controls on the right of the toolbar. */
  toolbarExtra?: ReactNode
  /** Extra header buttons, placed before Export. */
  headerExtra?: ReactNode
  /** Extra DropdownMenuItems appended to the Export menu. */
  exportItems?: ReactNode
  /** Rendered between the grid and the status bar (e.g. sheet tabs). */
  bottomBar?: ReactNode
  /** Extra text on the right of the status bar. */
  statusExtra?: ReactNode
  /** Shown instead of the grid when the matrix has no rows. */
  emptyMessage?: { title: string; description: string }
}

export function GridWorkspace(props: GridWorkspaceProps) {
  // The live matrix plus its edit history live here, above the keyed inner
  // component, so header toggles (which remount the inner state) keep edits.
  const [live, setLive] = useState<Matrix>(props.matrix)
  const past = useRef<Matrix[]>([])
  const future = useRef<Matrix[]>([])
  const [canUndo, setCanUndo] = useState(false)
  const [canRedo, setCanRedo] = useState(false)
  const incoming = useRef(props.matrix)

  // A new matrix from the parent (new file or re-parse) resets local edits.
  useEffect(() => {
    if (props.matrix !== incoming.current) {
      incoming.current = props.matrix
      setLive(props.matrix)
      past.current = []
      future.current = []
      setCanUndo(false)
      setCanRedo(false)
    }
  }, [props.matrix])

  const apply = (snapshot: Matrix, next: Matrix) => {
    past.current = [...past.current.slice(-(HISTORY_LIMIT - 1)), snapshot]
    future.current = []
    setLive(next)
    setCanUndo(true)
    setCanRedo(false)
    props.onMatrixChange?.(next)
  }
  const commit = (next: Matrix) => apply(live, next)
  const undo = () => {
    const prev = past.current[past.current.length - 1]
    if (!prev) return
    future.current = [live, ...future.current]
    past.current = past.current.slice(0, -1)
    setLive(prev)
    setCanUndo(past.current.length > 0)
    setCanRedo(true)
    props.onMatrixChange?.(prev)
  }
  const redo = () => {
    const next = future.current[0]
    if (!next) return
    past.current = [...past.current, live]
    future.current = future.current.slice(1)
    setLive(next)
    setCanUndo(true)
    setCanRedo(future.current.length > 0)
    props.onMatrixChange?.(next)
  }

  // Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y, also while a cell editor has focus.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return
      const key = e.key.toLowerCase()
      if (key !== "z" && key !== "y") return
      e.preventDefault()
      if (key === "y" || e.shiftKey) redo()
      else undo()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  return (
    <GridWorkspaceInner
      key={String(props.hasHeader)}
      {...props}
      matrix={live}
      commit={commit}
      undo={undo}
      redo={redo}
      canUndo={canUndo}
      canRedo={canRedo}
    />
  )
}

type GridWorkspaceInnerProps = GridWorkspaceProps & {
  matrix: Matrix
  commit: (next: Matrix) => void
  undo: () => void
  redo: () => void
  canUndo: boolean
  canRedo: boolean
}

function GridWorkspaceInner({
  matrix,
  hasHeader,
  onHasHeaderChange,
  fileName,
  toolKey,
  commit,
  undo,
  redo,
  canUndo,
  canRedo,
  columnName = defaultColumnName,
  toolbarExtra,
  headerExtra,
  exportItems,
  bottomBar,
  statusExtra,
  emptyMessage,
}: GridWorkspaceInnerProps) {
  const [inspector, setInspector] = usePersisted(
    `latebro:${toolKey}:inspector`,
    true
  )
  const [showFilters, setShowFilters] = useState(false)
  const [search, setSearch] = useState("")
  const [filters, setFilters] = useState<Record<number, string>>({})
  const [sort, setSort] = useState<Sort>(null)
  const [selected, setSelected] = useState<Selection>(null)
  const [menu, setMenu] = useState<
    | { kind: "col"; x: number; y: number; col: number }
    | { kind: "row"; x: number; y: number; rowId: number }
    | null
  >(null)

  const colCount = useMemo(() => columnCountOf(matrix), [matrix])
  const columns = useMemo(
    () =>
      Array.from({ length: colCount }, (_, i) => {
        const h = hasHeader ? matrix[0]?.[i]?.trim() : ""
        return h ? h : columnName(i)
      }),
    [matrix, hasHeader, colCount, columnName]
  )
  const rows = useMemo(
    () => (hasHeader ? matrix.slice(1) : matrix),
    [matrix, hasHeader]
  )

  const defaults = useMemo(
    () =>
      columns.map((name, c) => {
        let longest = 0
        const n = Math.min(rows.length, 150)
        for (let i = 0; i < n; i++) {
          const l = cellAt(rows[i], c).length
          if (l > longest) longest = l
        }
        return Math.round(
          Math.min(320, Math.max(88, name.length * 8 + 44, longest * 8.2 + 26))
        )
      }),
    [columns, rows]
  )
  const numeric = useMemo(
    () => columns.map((_, c) => sampleIsNumeric(rows, c)),
    [columns, rows]
  )

  const dSearch = useDeferredValue(search)
  const dFilters = useDeferredValue(filters)
  const order = useMemo(
    () => computeOrder(rows, dSearch, dFilters, sort),
    [rows, dSearch, dFilters, sort]
  )
  const pending = dSearch !== search || dFilters !== filters

  // Filtered + sorted view rows for the grid; ragged rows are padded.
  const gridRows = useMemo<GridRow[]>(
    () =>
      order.map((i) => ({ id: i, cells: padRow(rows[i], colCount) })),
    [order, rows, colCount]
  )
  const sortColumns = useMemo<readonly SortColumn[]>(
    () =>
      sort
        ? [
            {
              columnKey: String(sort.col),
              direction: sort.dir === "asc" ? ("ASC" as const) : ("DESC" as const),
            },
          ]
        : [],
    [sort]
  )

  const activeFilters = Object.values(filters).filter((v) => v.trim()).length
  const isFiltered = !!search.trim() || activeFilters > 0

  const onSortColumnsChange = useCallback((cols: SortColumn[]) => {
    const last = cols[cols.length - 1]
    setSelected(null)
    setSort(
      last
        ? { col: Number(last.columnKey), dir: last.direction === "ASC" ? "asc" : "desc" }
        : null
    )
  }, [])
  const onFilter = useCallback((c: number, v: string) => {
    setSelected(null)
    setFilters((f) => ({ ...f, [c]: v }))
  }, [])

  const clearAll = () => {
    setSearch("")
    setFilters({})
    setSelected(null)
  }

  /* --- editing ------------------------------------------------------ */

  /** Wrap edited data rows back into the full matrix (header included). */
  const withRows = (bodyRows: string[][]): Matrix =>
    hasHeader ? [padRow(matrix[0] ?? [], colCount), ...bodyRows] : bodyRows

  const mergeRowEdits = (view: GridRow[]) => {
    const byId = new Map(view.map((r) => [r.id, r.cells]))
    commit(withRows(rows.map((r, i) => byId.get(i) ?? r)))
  }

  const renameHeader = (col: number, value: string) => {
    if (!hasHeader) return
    const head = padRow(matrix[0] ?? [], colCount).slice()
    head[col] = value
    commit([head, ...rows])
  }

  const insertRow = (rowId: number, after = false) => {
    const at = Math.min(after ? rowId + 1 : rowId, rows.length)
    const next = rows.slice()
    next.splice(at, 0, Array<string>(colCount).fill(""))
    commit(withRows(next))
  }

  const deleteRow = (rowId: number) => {
    commit(withRows(rows.filter((_, i) => i !== rowId)))
    setSelected(null)
  }

  const insertColumn = (col: number) => {
    commit(
      matrix.map((r) => {
        const cells = padRow(r, colCount).slice()
        cells.splice(col, 0, "")
        return cells
      })
    )
  }

  const deleteColumn = (col: number) => {
    if (colCount <= 1) return
    commit(
      matrix.map((r) => padRow(r, colCount).filter((_, i) => i !== col))
    )
    setSelected(null)
  }

  const addRow = () => commit(withRows([...rows, Array<string>(colCount).fill("")]))
  const addColumn = () =>
    commit(matrix.map((r) => [...padRow(r, colCount), ""]))

  const clearCell = (rowId: number, col: number) => {
    if (cellAt(rows[rowId], col) === "") return
    commit(
      withRows(
        rows.map((r, i) =>
          i === rowId
            ? padRow(r, colCount).map((v, j) => (j === col ? "" : v))
            : r
        )
      )
    )
  }

  /** Paste a TSV block over the view starting at the anchor cell. */
  const applyPaste = (anchorId: number, anchorCol: number, tsv: string[][]) => {
    if (!tsv.length) return
    const viewPos = order.indexOf(anchorId)
    if (viewPos < 0) return
    const newWidth = Math.max(
      colCount,
      ...tsv.map((r) => anchorCol + r.length)
    )
    const next = rows.map((r) => padRow(r, newWidth).slice())
    const missing = viewPos + tsv.length - next.length
    for (let i = 0; i < missing; i++) next.push(Array<string>(newWidth).fill(""))
    for (let i = 0; i < tsv.length; i++) {
      const target = next[viewPos + i]
      if (!target) continue
      tsv[i].forEach((v, j) => {
        target[anchorCol + j] = v ?? ""
      })
    }
    commit(withRows(next))
  }

  /* Exports always reflect the filtered and sorted view. */
  const viewTable = () => ({
    fields: columns,
    data: order.map((i) => columns.map((_, c) => cellAt(rows[i], c))),
  })
  const stem = `${baseName(fileName)}${isFiltered || sort ? "-view" : ""}`
  const exportCsv = () => {
    downloadText(
      `${stem}.csv`,
      Papa.unparse(viewTable()),
      "text/csv;charset=utf-8"
    )
    toast.success(`Exported ${fmt(order.length)} rows as CSV`)
  }
  const exportJson = () => {
    const keys = uniqueNames(columns)
    const out = order.map((i) =>
      Object.fromEntries(keys.map((k, c) => [k, cellAt(rows[i], c)]))
    )
    downloadText(
      `${stem}.json`,
      JSON.stringify(out, null, out.length > 20_000 ? undefined : 2),
      "application/json"
    )
    toast.success(`Exported ${fmt(order.length)} rows as JSON`)
  }
  const copyTsv = () =>
    navigator.clipboard
      .writeText(Papa.unparse(viewTable(), { delimiter: "\t" }))
      .then(() => toast.success("Copied. Paste it into a spreadsheet."))

  const hasRows = matrix.length > 0 && colCount > 0
  const editHint = (
    <span className="hidden 2xl:inline">
      Double-click or Enter edits · Ctrl+Z undo · right-click for rows/columns
    </span>
  )

  return (
    <div className="flex h-full min-h-0 flex-col">
      <HeaderActions>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" disabled={!hasRows}>
              <Download /> Export
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel>
              {isFiltered || sort ? "Current view" : "All rows"} (
              {fmt(order.length)})
            </DropdownMenuLabel>
            <DropdownMenuItem onSelect={exportCsv}>
              <Download /> Download as CSV
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={exportJson}>
              <Download /> Download as JSON
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => void copyTsv()}>
              <Copy /> Copy for spreadsheet
            </DropdownMenuItem>
            {exportItems && (
              <>
                <DropdownMenuSeparator />
                {exportItems}
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        {headerExtra}
        <Tooltip>
          <TooltipTrigger asChild>
            <Toggle
              size="sm"
              pressed={inspector}
              onPressedChange={setInspector}
              aria-label="Details panel"
            >
              <PanelRight />
            </Toggle>
          </TooltipTrigger>
          <TooltipContent>Cell and column details</TooltipContent>
        </Tooltip>
      </HeaderActions>

      <div className="flex min-h-11 shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 border-b px-3 py-1.5">
        <InputGroup className="h-8 w-full max-w-72 min-w-40 flex-1">
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search all cells"
            aria-label="Search all cells"
            disabled={!hasRows}
          />
          {search && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-xs"
                aria-label="Clear search"
                onClick={() => setSearch("")}
              >
                <X />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
        <div className="flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="icon"
                variant="ghost"
                className="size-8"
                onClick={undo}
                disabled={!canUndo}
                aria-label="Undo"
              >
                <Undo2 />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Undo (Ctrl+Z)</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="icon"
                variant="ghost"
                className="size-8"
                onClick={redo}
                disabled={!canRedo}
                aria-label="Redo"
              >
                <Redo2 />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Redo (Ctrl+Shift+Z)</TooltipContent>
          </Tooltip>
        </div>
        <Button
          size="sm"
          variant="ghost"
          onClick={addRow}
          disabled={!hasRows}
          title="Add an empty row at the bottom"
        >
          <Plus /> Row
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={addColumn}
          disabled={!hasRows}
          title="Add an empty column at the right"
        >
          <Plus /> Column
        </Button>
        <Toggle
          size="sm"
          variant="outline"
          pressed={showFilters}
          onPressedChange={setShowFilters}
          aria-label="Column filters"
          disabled={!hasRows}
        >
          <ListFilter />
          Filters
          {activeFilters > 0 && (
            <Badge variant="secondary" className="px-1.5">
              {activeFilters}
            </Badge>
          )}
        </Toggle>
        <div className="flex items-center gap-2">
          <Switch
            id={`${toolKey}-header`}
            checked={hasHeader}
            onCheckedChange={onHasHeaderChange}
          />
          <Label htmlFor={`${toolKey}-header`} className="text-sm">
            First row is header
          </Label>
        </div>
        {isFiltered && (
          <Button size="sm" variant="ghost" onClick={clearAll}>
            <X /> Clear filters
          </Button>
        )}
        <div className="ml-auto flex items-center gap-2">{toolbarExtra}</div>
      </div>

      <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
        <ResizablePanel defaultSize={inspector ? "74%" : "100%"} minSize="35%">
          {!hasRows ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <FileX2 />
                </EmptyMedia>
                <EmptyTitle>{emptyMessage?.title ?? "No rows"}</EmptyTitle>
                <EmptyDescription>
                  {emptyMessage?.description ??
                    "Nothing to show here. Try another file."}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : order.length === 0 ? (
            <div className="relative size-full">
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Search />
                  </EmptyMedia>
                  <EmptyTitle>No rows match</EmptyTitle>
                  <EmptyDescription>
                    Nothing in {fmt(rows.length)} rows matches your search or
                    column filters.
                  </EmptyDescription>
                </EmptyHeader>
                <Button variant="outline" size="sm" onClick={clearAll}>
                  Clear filters
                </Button>
              </Empty>
            </div>
          ) : (
            <EditGrid
              fileName={fileName}
              columns={columns}
              rows={gridRows}
              colCount={colCount}
              widths={defaults}
              numeric={numeric}
              sortColumns={sortColumns}
              onSortColumnsChange={onSortColumnsChange}
              showFilters={showFilters}
              filters={filters}
              onFilter={onFilter}
              hasHeader={hasHeader}
              onSelect={setSelected}
              dimmed={pending}
              onRowsCommit={mergeRowEdits}
              onPasteSpread={applyPaste}
              onClearCell={clearCell}
              onRenameHeader={renameHeader}
              onColMenu={(x, y, col) => setMenu({ kind: "col", x, y, col })}
              onRowMenu={(x, y, rowId) => setMenu({ kind: "row", x, y, rowId })}
            />
          )}
        </ResizablePanel>
        {inspector && hasRows && (
          <>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize="26%" minSize="18%" maxSize="45%">
              <Inspector
                columns={columns}
                rows={rows}
                order={order}
                selected={selected}
                onSelect={setSelected}
                onFilterValue={(c, v) => {
                  setShowFilters(true)
                  onFilter(c, v)
                }}
              />
            </ResizablePanel>
          </>
        )}
      </ResizablePanelGroup>

      {bottomBar}

      <footer className="flex h-8 shrink-0 items-center gap-4 border-t bg-background px-3 text-xs text-muted-foreground">
        <span className="truncate" title={fileName}>
          {fileName}
        </span>
        {hasRows && (
          <span className="tabular-nums">
            {isFiltered
              ? `${fmt(order.length)} of ${fmt(rows.length)} rows`
              : `${fmt(rows.length)} rows`}
            {` · ${fmt(columns.length)} columns`}
          </span>
        )}
        {selected && (
          <span className="tabular-nums">
            Row {fmt(order[selected.row] + 1)}, {columns[selected.col]}
          </span>
        )}
        {hasRows && editHint}
        <span className="ml-auto flex items-center gap-4">{statusExtra}</span>
      </footer>

      {menu?.kind === "col" && (
        <>
          <div className="fixed inset-0 z-40" onPointerDown={() => setMenu(null)} />
          <div className="ed-menu" style={{ left: menu.x, top: menu.y }}>
            <button
              className={MENU_ITEM}
              onClick={() => {
                insertColumn(menu.col)
                setMenu(null)
              }}
            >
              Insert column left
            </button>
            <button
              className={MENU_ITEM}
              onClick={() => {
                insertColumn(menu.col + 1)
                setMenu(null)
              }}
            >
              Insert column right
            </button>
            <button
              className={MENU_ITEM}
              data-danger
              disabled={colCount <= 1}
              onClick={() => {
                deleteColumn(menu.col)
                setMenu(null)
              }}
            >
              Delete column
            </button>
          </div>
        </>
      )}
      {menu?.kind === "row" && (
        <>
          <div className="fixed inset-0 z-40" onPointerDown={() => setMenu(null)} />
          <div className="ed-menu" style={{ left: menu.x, top: menu.y }}>
            <button
              className={MENU_ITEM}
              onClick={() => {
                insertRow(menu.rowId)
                setMenu(null)
              }}
            >
              Insert row above
            </button>
            <button
              className={MENU_ITEM}
              onClick={() => {
                insertRow(menu.rowId, true)
                setMenu(null)
              }}
            >
              Insert row below
            </button>
            <button
              className={MENU_ITEM}
              data-danger
              onClick={() => {
                deleteRow(menu.rowId)
                setMenu(null)
              }}
            >
              Delete row
            </button>
          </div>
        </>
      )}
    </div>
  )
}
