import { useVirtualizer } from "@tanstack/react-virtual"
import { Badge } from "@workspace/ui/components/badge"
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
import { Input } from "@workspace/ui/components/input"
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
  ArrowDown,
  ArrowUp,
  ChevronsUpDown,
  Copy,
  Download,
  FileX2,
  ListFilter,
  PanelRight,
  Search,
  X,
} from "lucide-react"
import Papa from "papaparse"
import {
  memo,
  useCallback,
  useDeferredValue,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react"
import { toast } from "sonner"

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
/* The virtualized grid                                                */
/* ------------------------------------------------------------------ */

const ROW_H = 28
const HEAD_H = 32
const FILTER_H = 32
const MIN_COL = 56

type GridProps = {
  columns: string[]
  rows: Matrix
  order: number[]
  widths: number[]
  onResize: (col: number, width: number | null) => void
  sort: Sort
  onSort: (col: number) => void
  filters: Record<number, string>
  onFilter: (col: number, value: string) => void
  showFilters: boolean
  selected: Selection
  onSelect: (s: Selection) => void
  numeric: boolean[]
  dimmed?: boolean
}

type RowProps = {
  index: number
  top: number
  src: number
  row: string[]
  widths: number[]
  numW: number
  total: number
  numeric: boolean[]
  selCol: number | null
  onSelect: (s: Selection) => void
}

const GridRow = memo(function GridRow({
  index,
  top,
  src,
  row,
  widths,
  numW,
  total,
  numeric,
  selCol,
  onSelect,
}: RowProps) {
  const isSel = selCol !== null
  return (
    <div
      role="row"
      aria-rowindex={index + 2}
      aria-selected={isSel}
      className={cn(
        "group absolute left-0 flex border-b border-border/60 text-sm",
        isSel ? "bg-primary/10" : "hover:bg-muted/60"
      )}
      style={{
        top: 0,
        height: ROW_H,
        width: total,
        transform: `translateY(${top}px)`,
      }}
    >
      <div
        className={cn(
          "sticky left-0 z-10 flex shrink-0 items-center justify-end border-r px-2 text-xs text-muted-foreground tabular-nums",
          isSel ? "bg-accent" : "bg-muted group-hover:bg-accent"
        )}
        style={{ width: numW }}
      >
        {src + 1}
      </div>
      {widths.map((w, c) => (
        <div
          key={c}
          role="gridcell"
          aria-selected={selCol === c}
          onClick={() => onSelect({ row: index, col: c })}
          className={cn(
            "flex shrink-0 cursor-default items-center border-r border-border/40 px-2",
            numeric[c] && "justify-end tabular-nums",
            selCol === c && "bg-primary/15 ring-2 ring-primary ring-inset"
          )}
          style={{ width: w }}
        >
          <span className="truncate">{cellAt(row, c)}</span>
        </div>
      ))}
    </div>
  )
})

export function DataGrid({
  columns,
  rows,
  order,
  widths,
  onResize,
  sort,
  onSort,
  filters,
  onFilter,
  showFilters,
  selected,
  onSelect,
  numeric,
  dimmed,
}: GridProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const headH = HEAD_H + (showFilters ? FILTER_H : 0)
  const numW = Math.max(48, String(rows.length).length * 8 + 24)
  const total = numW + widths.reduce((a, b) => a + b, 0)

  const virt = useVirtualizer({
    count: order.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_H,
    overscan: 14,
    scrollMargin: headH,
    scrollPaddingStart: headH,
  })

  const ensureCol = (c: number) => {
    const el = scrollRef.current
    if (!el) return
    let left = numW
    for (let i = 0; i < c; i++) left += widths[i]
    const right = left + widths[c]
    if (left - numW < el.scrollLeft) el.scrollLeft = left - numW
    else if (right > el.scrollLeft + el.clientWidth)
      el.scrollLeft = right - el.clientWidth
  }

  const move = (row: number, col: number) => {
    const r = Math.min(Math.max(row, 0), order.length - 1)
    const c = Math.min(Math.max(col, 0), widths.length - 1)
    onSelect({ row: r, col: c })
    virt.scrollToIndex(r)
    ensureCol(c)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!order.length) return
    const target = e.target as HTMLElement
    if (target.closest("input")) return
    const s = selected ?? { row: 0, col: 0 }
    const page = Math.max(
      1,
      Math.floor((scrollRef.current?.clientHeight ?? 400) / ROW_H) - 2
    )
    const meta = e.metaKey || e.ctrlKey
    switch (e.key) {
      case "ArrowDown":
        return (e.preventDefault(), move(selected ? s.row + 1 : 0, s.col))
      case "ArrowUp":
        return (e.preventDefault(), move(s.row - 1, s.col))
      case "ArrowRight":
        return (e.preventDefault(), move(s.row, s.col + 1))
      case "ArrowLeft":
        return (e.preventDefault(), move(s.row, s.col - 1))
      case "PageDown":
        return (e.preventDefault(), move(s.row + page, s.col))
      case "PageUp":
        return (e.preventDefault(), move(s.row - page, s.col))
      case "Home":
        return (e.preventDefault(), meta ? move(0, s.col) : move(s.row, 0))
      case "End":
        return (
          e.preventDefault(),
          meta ? move(order.length - 1, s.col) : move(s.row, widths.length - 1)
        )
      case "Escape":
        return onSelect(null)
      case "c":
        if (meta && selected && !window.getSelection()?.toString()) {
          e.preventDefault()
          const v = cellAt(rows[order[selected.row]], selected.col)
          void navigator.clipboard
            .writeText(v)
            .then(() => toast.success("Cell copied"))
        }
    }
  }

  const startResize = (e: React.PointerEvent<HTMLDivElement>, c: number) => {
    e.preventDefault()
    e.stopPropagation()
    const el = e.currentTarget
    el.setPointerCapture(e.pointerId)
    const startX = e.clientX
    const startW = widths[c]
    const onMove = (ev: PointerEvent) =>
      onResize(c, Math.max(MIN_COL, Math.round(startW + ev.clientX - startX)))
    const onUp = () => {
      el.removeEventListener("pointermove", onMove)
      el.removeEventListener("pointerup", onUp)
      el.removeEventListener("pointercancel", onUp)
    }
    el.addEventListener("pointermove", onMove)
    el.addEventListener("pointerup", onUp)
    el.addEventListener("pointercancel", onUp)
  }

  return (
    <div
      ref={scrollRef}
      role="grid"
      tabIndex={0}
      aria-label="Data table"
      aria-rowcount={order.length + 1}
      aria-colcount={widths.length}
      onKeyDown={onKeyDown}
      className={cn(
        "relative size-full overflow-auto bg-background outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset",
        dimmed && "opacity-60 transition-opacity"
      )}
    >
      <div style={{ width: total, minWidth: "100%" }}>
        <div
          className="sticky top-0 z-20 border-b bg-muted"
          style={{ height: headH, width: total }}
        >
          <div role="row" className="flex" style={{ height: HEAD_H }}>
            <div
              className="sticky left-0 z-30 flex shrink-0 items-center justify-end border-r bg-muted px-2 text-xs text-muted-foreground"
              style={{ width: numW }}
            >
              #
            </div>
            {columns.map((name, c) => {
              const dir = sort?.col === c ? sort.dir : null
              return (
                <div
                  key={c}
                  role="columnheader"
                  aria-sort={
                    dir === "asc"
                      ? "ascending"
                      : dir === "desc"
                        ? "descending"
                        : "none"
                  }
                  className="relative flex shrink-0 border-r"
                  style={{ width: widths[c] }}
                >
                  <Button
                    variant="ghost"
                    onClick={() => onSort(c)}
                    title={name}
                    className={cn(
                      "h-full min-w-0 flex-1 justify-start gap-1 rounded-none px-2 text-sm font-medium",
                      numeric[c] && "flex-row-reverse"
                    )}
                  >
                    <span className="truncate">{name}</span>
                    {dir === "asc" ? (
                      <ArrowUp className="size-3.5 text-primary" />
                    ) : dir === "desc" ? (
                      <ArrowDown className="size-3.5 text-primary" />
                    ) : (
                      <ChevronsUpDown className="size-3.5 opacity-30" />
                    )}
                  </Button>
                  <div
                    role="separator"
                    aria-orientation="vertical"
                    aria-label={`Resize ${name}`}
                    onPointerDown={(e) => startResize(e, c)}
                    onDoubleClick={() => onResize(c, null)}
                    className="absolute top-0 -right-1 z-10 h-full w-2 cursor-col-resize touch-none after:absolute after:inset-y-1 after:left-1/2 after:w-px after:bg-transparent hover:after:bg-primary"
                  />
                </div>
              )
            })}
          </div>
          {showFilters && (
            <div
              role="row"
              className="flex border-t bg-muted"
              style={{ height: FILTER_H }}
            >
              <div
                className="sticky left-0 z-30 flex shrink-0 items-center justify-end border-r bg-muted px-2 text-muted-foreground"
                style={{ width: numW }}
              >
                <ListFilter className="size-3.5" />
              </div>
              {columns.map((name, c) => (
                <div
                  key={c}
                  className="flex shrink-0 items-center border-r px-1"
                  style={{ width: widths[c] }}
                >
                  <Input
                    value={filters[c] ?? ""}
                    onChange={(e) => onFilter(c, e.target.value)}
                    aria-label={`Filter ${name}`}
                    placeholder="Filter"
                    className="h-6 rounded-sm px-1.5 text-xs md:text-xs"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="relative" style={{ height: virt.getTotalSize() }}>
          {virt.getVirtualItems().map((vr) => {
            const src = order[vr.index]
            return (
              <GridRow
                key={vr.key}
                index={vr.index}
                top={vr.start - headH}
                src={src}
                row={rows[src]}
                widths={widths}
                numW={numW}
                total={total}
                numeric={numeric}
                selCol={selected?.row === vr.index ? selected.col : null}
                onSelect={onSelect}
              />
            )
          })}
        </div>
      </div>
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
                Click a cell to read its full value. Arrow keys move around the
                grid.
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

export type GridWorkspaceProps = {
  /** Every row of the source, header row included. */
  matrix: Matrix
  hasHeader: boolean
  onHasHeaderChange: (value: boolean) => void
  /** File name used for exports and the status bar. */
  fileName: string
  /** Storage namespace, e.g. "csv-viewer". */
  toolKey: string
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
  // Column names change when the header toggle flips, so start fresh.
  return <GridWorkspaceInner key={String(props.hasHeader)} {...props} />
}

function GridWorkspaceInner({
  matrix,
  hasHeader,
  onHasHeaderChange,
  fileName,
  toolKey,
  columnName = (i) => `Column ${i + 1}`,
  toolbarExtra,
  headerExtra,
  exportItems,
  bottomBar,
  statusExtra,
  emptyMessage,
}: GridWorkspaceProps) {
  const [inspector, setInspector] = usePersisted(
    `latebro:${toolKey}:inspector`,
    true
  )
  const [showFilters, setShowFilters] = useState(false)
  const [search, setSearch] = useState("")
  const [filters, setFilters] = useState<Record<number, string>>({})
  const [sort, setSort] = useState<Sort>(null)
  const [selected, setSelected] = useState<Selection>(null)
  const [overrides, setOverrides] = useState<Record<number, number>>({})

  const colCount = useMemo(() => columnCountOf(matrix), [matrix])
  const columns = useMemo(
    () =>
      Array.from({ length: colCount }, (_, i) => {
        const h = hasHeader ? matrix[0]?.[i]?.trim() : ""
        return h ? h : columnName(i)
        // columnName is a stable per-tool function.
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }),
    [matrix, hasHeader, colCount]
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
  const widths = defaults.map((w, i) => overrides[i] ?? w)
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

  const activeFilters = Object.values(filters).filter((v) => v.trim()).length
  const isFiltered = !!search.trim() || activeFilters > 0

  const onSort = useCallback((c: number) => {
    setSelected(null)
    setSort((s) =>
      s?.col !== c
        ? { col: c, dir: "asc" }
        : s.dir === "asc"
          ? { col: c, dir: "desc" }
          : null
    )
  }, [])
  const onFilter = useCallback((c: number, v: string) => {
    setSelected(null)
    setFilters((f) => ({ ...f, [c]: v }))
  }, [])
  const onResize = useCallback((c: number, w: number | null) => {
    setOverrides((o) => {
      const next = { ...o }
      if (w === null) delete next[c]
      else next[c] = w
      return next
    })
  }, [])

  const clearAll = () => {
    setSearch("")
    setFilters({})
    setSelected(null)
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
            <DataGrid
              columns={columns}
              rows={rows}
              order={order}
              widths={widths}
              onResize={onResize}
              sort={sort}
              onSort={onSort}
              filters={filters}
              onFilter={onFilter}
              showFilters={showFilters}
              selected={selected}
              onSelect={setSelected}
              numeric={numeric}
              dimmed={pending}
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
        <span className="ml-auto flex items-center gap-4">{statusExtra}</span>
      </footer>
    </div>
  )
}
