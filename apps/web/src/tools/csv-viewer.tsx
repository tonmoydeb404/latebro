import type { TToolProps } from "@workspace/tools/types/tool"
import { Button } from "@workspace/ui/components/button"
import { Label } from "@workspace/ui/components/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Spinner } from "@workspace/ui/components/spinner"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import { ClipboardPaste, FolderOpen, X } from "lucide-react"
import Papa from "papaparse"
import { useRef, useState } from "react"
import { toast } from "sonner"

import {
  DataEmpty,
  FileDropArea,
  PasteDialog,
  useFilePicker,
  usePasteInput,
} from "~/components/data-empty"
import {
  formatBytes,
  GridWorkspace,
  type Matrix,
} from "~/components/data-grid"
import { usePersisted } from "~/lib/use-persisted"

const DELIMITERS: Record<string, { value: string; label: string }> = {
  comma: { value: ",", label: "Comma" },
  semicolon: { value: ";", label: "Semicolon" },
  tab: { value: "\t", label: "Tab" },
  pipe: { value: "|", label: "Pipe" },
}
const delimiterName = (d: string) =>
  Object.values(DELIMITERS).find((x) => x.value === d)?.label ?? `"${d}"`

const BIG_FILE = 100 * 1024 * 1024
const WORKER_FROM = 1_000_000 // characters

type Doc = {
  id: number
  name: string
  size: number
  text: string
  matrix: Matrix
  /** Delimiter Papa Parse used (detected when set to auto). */
  delimiter: string
  /** Rows whose field count differs from the header. */
  ragged: number
}

/* Deterministic sample data, so the sample looks the same every time. */
function sampleCsv(rows: number) {
  let seed = 7
  const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)]
  const first = ["Ada", "Grace", "Linus", "Margaret", "Alan", "Hedy", "Dennis", "Barbara", "Ken", "Radia"]
  const last = ["Lovelace", "Hopper", "Torvalds", "Hamilton", "Turing", "Lamarr", "Ritchie", "Liskov", "Thompson", "Perlman"]
  const countries = ["United States", "Germany", "India", "Brazil", "Japan", "France", "Canada", "Kenya"]
  const products = ["Standing desk", "Monitor arm", "USB-C dock", "Mechanical keyboard", "Webcam", "Desk lamp"]
  const status = ["paid", "paid", "paid", "shipped", "refunded", "pending"]
  const notes = ["", "", "", "Gift wrap, please", "Leave at door", 'Customer said "urgent"']
  const data: (string | number)[][] = []
  for (let i = 0; i < rows; i++) {
    const f = pick(first)
    const l = pick(last)
    const d = new Date(Date.UTC(2025, 0, 1) + Math.floor(rnd() * 365) * 86400000)
    data.push([
      10000 + i,
      d.toISOString().slice(0, 10),
      `${f} ${l}`,
      rnd() < 0.04 ? "" : `${f}.${l}${Math.floor(rnd() * 90)}@example.com`.toLowerCase(),
      pick(countries),
      pick(products),
      1 + Math.floor(rnd() * 5),
      (20 + Math.floor(rnd() * 48000) / 100).toFixed(2),
      pick(status),
      pick(notes),
    ])
  }
  return Papa.unparse({
    fields: ["order_id", "date", "customer", "email", "country", "product", "quantity", "unit_price", "status", "notes"],
    data,
  })
}

export const CsvViewerTool = (_props: TToolProps) => {
  void _props
  const [doc, setDoc] = useState<Doc | null>(null)
  const [delimiter, setDelimiter] = useState("auto")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [pasteOpen, setPasteOpen] = useState(false)
  const [hasHeader, setHasHeader] = usePersisted("latebro:csv-viewer:header", true)
  const token = useRef(0)
  const ids = useRef(0)

  /** Parse text with the chosen delimiter; big inputs go to a worker. */
  const parse = (
    text: string,
    name: string,
    size: number,
    delim: string,
    id: number
  ) => {
    const mine = ++token.current
    setBusy(true)
    setError("")
    const done = (data: string[][], used: string) => {
      if (mine !== token.current) return
      setBusy(false)
      if (!data.length) {
        setError(`No rows found in ${name}.`)
        return
      }
      const width = data[0].length
      let ragged = 0
      for (let i = 1; i < data.length; i++) if (data[i].length !== width) ragged++
      setDoc({ id, name, size, text, matrix: data, delimiter: used, ragged })
    }
    const fail = (message: string) => {
      if (mine !== token.current) return
      setBusy(false)
      setError(`Could not parse ${name}: ${message}`)
    }
    // Let the loading state paint before a long synchronous parse.
    setTimeout(() => {
      try {
        const config = {
          delimiter: delim === "auto" ? "" : DELIMITERS[delim].value,
          skipEmptyLines: "greedy" as const,
          worker: text.length > WORKER_FROM,
          complete: (res: Papa.ParseResult<string[]>) => done(res.data, res.meta.delimiter),
          error: (err: Error) => fail(err.message),
        }
        Papa.parse<string[]>(text, config as never)
      } catch (e) {
        fail(e instanceof Error ? e.message : String(e))
      }
    }, 30)
  }

  const open = (text: string, name: string, size = text.length) => {
    setDelimiter("auto")
    parse(text, name, size, "auto", ++ids.current)
  }

  const openFile = async (file: File) => {
    if (file.size > BIG_FILE)
      toast.warning(
        `${formatBytes(file.size)} is large. It may take a while and use a lot of memory.`
      )
    setBusy(true)
    setError("")
    try {
      open(await file.text(), file.name, file.size)
    } catch {
      setBusy(false)
      setError(`${file.name} could not be read.`)
    }
  }

  const picker = useFilePicker(".csv,.tsv,.txt,.psv,text/csv,text/plain", openFile)
  usePasteInput(
    (text) => open(text, "pasted.csv"),
    (f) => void openFile(f)
  )

  const samples = [
    {
      label: "Orders (1,200 rows)",
      onSelect: () => {
        const t = sampleCsv(1200)
        open(t, "orders-sample.csv", t.length)
      },
    },
    {
      label: "Stress test (200,000 rows)",
      onSelect: () => {
        const t = sampleCsv(200_000)
        open(t, "orders-200k-sample.csv", t.length)
      },
    },
  ]

  const close = () => {
    token.current++
    setDoc(null)
    setBusy(false)
    setError("")
  }

  return (
    <FileDropArea onFile={(f) => void openFile(f)} label="Drop a CSV to open it">
      {picker.input}
      <PasteDialog
        open={pasteOpen}
        onOpenChange={setPasteOpen}
        title="Paste CSV text"
        description="Rows from a spreadsheet, a query result or a log. The delimiter is detected for you."
        onSubmit={(t) => open(t, "pasted.csv")}
      />
      {!doc ? (
        <DataEmpty
          title="Drop a CSV file here"
          description="Open a CSV, TSV or delimited text file, edit it like a spreadsheet and export it back. Handles 100,000+ rows."
          formats="Reads .csv, .tsv and .txt."
          busy={busy}
          error={error}
          onChoose={picker.open}
          onPaste={() => setPasteOpen(true)}
          samples={samples}
        />
      ) : (
        <GridWorkspace
          key={doc.id}
          matrix={doc.matrix}
          hasHeader={hasHeader}
          onHasHeaderChange={setHasHeader}
          fileName={doc.name}
          toolKey="csv-viewer"
          headerExtra={
            <>
              <Button variant="ghost" size="sm" onClick={picker.open}>
                <FolderOpen /> Open
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setPasteOpen(true)}>
                <ClipboardPaste /> Paste
              </Button>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Close file"
                    onClick={close}
                  >
                    <X />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Close file</TooltipContent>
              </Tooltip>
            </>
          }
          toolbarExtra={
            <>
              {busy && <Spinner />}
              <Label htmlFor="csv-delimiter" className="text-sm">
                Delimiter
              </Label>
              <Select
                value={delimiter}
                onValueChange={(v) => {
                  setDelimiter(v)
                  parse(doc.text, doc.name, doc.size, v, ++ids.current)
                }}
              >
                <SelectTrigger id="csv-delimiter" size="sm" className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">
                    Auto ({delimiterName(doc.delimiter).toLowerCase()})
                  </SelectItem>
                  {Object.entries(DELIMITERS).map(([k, d]) => (
                    <SelectItem key={k} value={k}>
                      {d.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          }
          statusExtra={
            <>
              {doc.ragged > 0 && (
                <span className="text-destructive">
                  {doc.ragged.toLocaleString("en-US")} rows have a different
                  number of fields
                </span>
              )}
              <span>{formatBytes(doc.size)}</span>
            </>
          }
          emptyMessage={{
            title: "No rows",
            description: "This file has no data rows.",
          }}
        />
      )}
      {doc && error && (
        <div className="pointer-events-none absolute inset-x-0 bottom-10 z-40 flex justify-center">
          <p className="pointer-events-auto rounded-md border bg-card px-3 py-1.5 text-sm text-destructive shadow-md">
            {error}
          </p>
        </div>
      )}
    </FileDropArea>
  )
}
