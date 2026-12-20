import {
  COUNTRIES,
  FIELDS,
  MAX_COUNT,
  countryByCode,
  generateRows,
  uniqueColumns,
  type TFieldKey,
  type TRow,
} from "@workspace/tools/lib/fake-data"
import {
  toCsv,
  toSql,
  type TSqlDialect,
} from "@workspace/tools/lib/fake-data-export"
import { BUILTIN_SCHEMAS } from "@workspace/tools/lib/fake-data-schemas"
import { Button } from "@workspace/ui/components/button"
import { Combobox } from "@workspace/ui/components/combobox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Input } from "@workspace/ui/components/input"
import { Kbd } from "@workspace/ui/components/kbd"
import { Label } from "@workspace/ui/components/label"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@workspace/ui/components/resizable"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Spinner } from "@workspace/ui/components/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import {
  ChevronDown,
  CircleAlert,
  Copy,
  CopyPlus,
  Download,
  EllipsisVertical,
  MoveDown,
  MoveUp,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import type { CountryCode } from "libphonenumber-js/max"

import { CodeEditor } from "~/components/code-editor"
import { HeaderActions } from "~/components/header-actions"
import { downloadText } from "~/lib/download"
import {
  FORMATS,
  TYPE_LABELS,
  availableTypes,
  formatNumber,
  generateNumbers,
  type PhoneFormat,
  type PhoneTypeKey,
} from "~/lib/phone-gen"
import { usePersisted } from "~/lib/use-persisted"

type Field = { id: string; name: string; type: TFieldKey }
type ExportTab = "json" | "csv" | "sql"

type Settings = {
  fields: Field[]
  count: number
  country: CountryCode
  table: string
  dialect: TSqlDialect
  tab: ExportTab
  phoneType: PhoneTypeKey
  phoneFormat: PhoneFormat
}

const newId = () => Math.random().toString(36).slice(2, 9)
const fromColumns = (cols: { name: string; type: TFieldKey }[]): Field[] =>
  cols.map((c) => ({ id: newId(), name: c.name, type: c.type }))

const DEFAULTS: Settings = {
  fields: fromColumns(BUILTIN_SCHEMAS[0].columns),
  count: 25,
  country: "US",
  table: "users",
  dialect: "ansi",
  tab: "json",
  phoneType: "mobile",
  phoneFormat: "international",
}

const PREVIEW_ROWS = 50
const FILES: Record<ExportTab, { ext: string; mime: string; lang: string }> = {
  json: { ext: "json", mime: "application/json", lang: "json" },
  csv: { ext: "csv", mime: "text/csv", lang: "plaintext" },
  sql: { ext: "sql", mime: "application/sql", lang: "sql" },
}

const typeOptions = FIELDS.map((f) => ({
  value: f.key,
  label: f.label,
  keywords: [f.group, f.key],
  prefix: (
    <span className="w-14 shrink-0 text-xs text-muted-foreground">
      {f.group}
    </span>
  ),
}))

const countryOptions = COUNTRIES.map((c) => ({
  value: c.code,
  label: c.name,
  keywords: [c.code],
}))

type Result = {
  key: string
  rows: TRow[]
  names: string[]
  error?: string
}

export function FakeDataTool() {
  const [saved, setSaved] = usePersisted<Settings>(
    "latebro:fake-data:settings",
    DEFAULTS
  )
  const s: Settings = { ...DEFAULTS, ...saved }
  const update = (patch: Partial<Settings>) => setSaved({ ...s, ...patch })
  const setFields = (fields: Field[]) => update({ fields })

  const count = Math.min(Math.max(Math.floor(s.count) || 1, 1), MAX_COUNT)
  const [nonce, setNonce] = useState(0)
  const [result, setResult] = useState<Result | null>(null)

  const phoneTypes = availableTypes(s.country)
  const phoneType: PhoneTypeKey =
    s.phoneType === "any" || phoneTypes.includes(s.phoneType as never)
      ? s.phoneType
      : (phoneTypes[0] ?? "any")
  const hasPhone = s.fields.some((f) => f.type === "phone")

  const key = JSON.stringify([
    s.fields.map((f) => [f.name, f.type]),
    count,
    s.country,
    phoneType,
    s.phoneFormat,
    nonce,
  ])

  useEffect(() => {
    if (!s.fields.length) return
    let live = true
    const cols = uniqueColumns(
      s.fields.map((f) => ({
        name: f.name,
        // Phone columns use our own generator below.
        type: f.type === "phone" ? ("boolean" as TFieldKey) : f.type,
      }))
    )
    const names = cols.map((c) => c.name)
    generateRows(cols, {
      country: s.country,
      count,
      seed: null,
      phoneFormat: "INTERNATIONAL",
      phoneMode: "valid",
      phoneKind: "mobile",
      cardIssuer: "any",
      dateFrom: "2020-01-01",
      dateTo: new Date().toISOString().slice(0, 10),
    })
      .then((rows) => {
        const phoneCols = names.filter((_, i) => s.fields[i].type === "phone")
        for (const name of phoneCols) {
          const { numbers } = generateNumbers(
            s.country,
            phoneType,
            rows.length,
            false
          )
          rows.forEach((r, i) => {
            r[name] = numbers[i] ? formatNumber(numbers[i], s.phoneFormat) : ""
          })
        }
        if (live) setResult({ key, rows, names })
      })
      .catch((e) => {
        if (live)
          setResult({
            key,
            rows: [],
            names,
            error: e instanceof Error ? e.message : String(e),
          })
      })
    return () => {
      live = false
    }
    // `key` captures every input of the generation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "r" || e.metaKey || e.ctrlKey || e.altKey)
        return
      if (
        (e.target as HTMLElement | null)?.closest(
          "input, textarea, [contenteditable], [role=combobox]"
        )
      )
        return
      e.preventDefault()
      setNonce((n) => n + 1)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const fresh = result?.key === key
  const loading = s.fields.length > 0 && !fresh
  const rows = result?.rows ?? []
  const names = result?.names ?? []

  const output = !rows.length
    ? ""
    : s.tab === "json"
      ? JSON.stringify(rows, null, 2)
      : s.tab === "csv"
        ? toCsv(rows, names)
        : toSql(rows, names, s.table, s.dialect)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(output)
      toast.success(`Copied ${s.tab.toUpperCase()}`)
    } catch {
      toast.error("Clipboard access was blocked")
    }
  }
  const download = () =>
    downloadText(
      `${s.tab === "sql" ? s.table.trim() || "fake_data" : "fake-data"}.${FILES[s.tab].ext}`,
      output,
      FILES[s.tab].mime
    )

  // Field editing
  const patchField = (id: string, patch: Partial<Field>) =>
    setFields(s.fields.map((f) => (f.id === id ? { ...f, ...patch } : f)))
  const changeType = (f: Field, type: TFieldKey) =>
    patchField(f.id, {
      type,
      // Follow the type while the name is still the default one.
      name: f.name === f.type || !f.name ? type : f.name,
    })
  const move = (i: number, by: number) => {
    const next = [...s.fields]
    const [item] = next.splice(i, 1)
    next.splice(i + by, 0, item)
    setFields(next)
  }
  const addField = () =>
    setFields([...s.fields, { id: newId(), name: "name", type: "name" }])
  const loadPreset = (i: number) => {
    const p = BUILTIN_SCHEMAS[i]
    update({
      fields: fromColumns(p.columns),
      table: p.name.toLowerCase().replace(/\W+/g, "_"),
    })
  }

  const country = countryByCode(s.country)

  return (
    <div className="flex h-full min-h-0 flex-col">
      <HeaderActions>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setNonce((n) => n + 1)}
          disabled={!s.fields.length}
        >
          <RefreshCw /> Regenerate
          <Kbd className="hidden lg:inline-flex">R</Kbd>
        </Button>
      </HeaderActions>

      <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
        <ResizablePanel defaultSize={38} minSize={28}>
          <div className="flex h-full min-h-0 flex-col">
            <div className="grid shrink-0 grid-cols-2 gap-3 border-b p-3">
              <div className="space-y-1.5">
                <Label htmlFor="fd-locale">Locale</Label>
                <Combobox
                  id="fd-locale"
                  options={countryOptions}
                  value={s.country}
                  onValueChange={(v) => update({ country: v as CountryCode })}
                  searchPlaceholder="Search country"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fd-count">Rows</Label>
                <Input
                  id="fd-count"
                  type="number"
                  min={1}
                  max={MAX_COUNT}
                  value={s.count}
                  onChange={(e) => update({ count: Number(e.target.value) })}
                  onBlur={() => update({ count })}
                />
              </div>
              {hasPhone && (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="fd-ptype">Phone type</Label>
                    <Select
                      value={phoneType}
                      onValueChange={(v) =>
                        update({ phoneType: v as PhoneTypeKey })
                      }
                    >
                      <SelectTrigger id="fd-ptype" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {phoneTypes.length > 1 && (
                          <SelectItem value="any">{TYPE_LABELS.any}</SelectItem>
                        )}
                        {phoneTypes.map((t) => (
                          <SelectItem key={t} value={t}>
                            {TYPE_LABELS[t]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="fd-pformat">Phone format</Label>
                    <Select
                      value={s.phoneFormat}
                      onValueChange={(v) =>
                        update({ phoneFormat: v as PhoneFormat })
                      }
                    >
                      <SelectTrigger id="fd-pformat" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {FORMATS.map((f) => (
                          <SelectItem key={f.value} value={f.value}>
                            {f.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}
            </div>

            <div className="flex h-10 shrink-0 items-center justify-between border-b px-3">
              <span className="text-sm font-medium">
                Fields{" "}
                <span className="text-muted-foreground">
                  ({s.fields.length})
                </span>
              </span>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="xs">
                    Presets <ChevronDown />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {BUILTIN_SCHEMAS.map((p, i) => (
                    <DropdownMenuItem
                      key={p.name}
                      onSelect={() => loadPreset(i)}
                    >
                      {p.name}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    disabled={!s.fields.length}
                    onSelect={() => setFields([])}
                  >
                    Clear all fields
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
              {s.fields.length === 0 && (
                <Empty>
                  <EmptyHeader>
                    <EmptyTitle>No fields yet</EmptyTitle>
                    <EmptyDescription>
                      Start from a preset or add your first field.
                    </EmptyDescription>
                  </EmptyHeader>
                  <div className="flex flex-wrap justify-center gap-2">
                    {BUILTIN_SCHEMAS.map((p, i) => (
                      <Button
                        key={p.name}
                        variant="outline"
                        size="sm"
                        onClick={() => loadPreset(i)}
                      >
                        {p.name}
                      </Button>
                    ))}
                  </div>
                </Empty>
              )}
              {s.fields.map((f, i) => (
                <div key={f.id} className="flex items-center gap-2">
                  <Input
                    aria-label={`Field ${i + 1} name`}
                    value={f.name}
                    placeholder="column_name"
                    onChange={(e) => patchField(f.id, { name: e.target.value })}
                    className="min-w-0 flex-1 font-mono text-[13px]"
                  />
                  <Combobox
                    options={typeOptions}
                    value={f.type}
                    onValueChange={(v) => changeType(f, v as TFieldKey)}
                    searchPlaceholder="Search field types"
                    className="min-w-0 flex-1"
                  />
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 shrink-0"
                        aria-label={`Field ${i + 1} actions`}
                      >
                        <EllipsisVertical />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        disabled={i === 0}
                        onSelect={() => move(i, -1)}
                      >
                        <MoveUp /> Move up
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        disabled={i === s.fields.length - 1}
                        onSelect={() => move(i, 1)}
                      >
                        <MoveDown /> Move down
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() => {
                          const next = [...s.fields]
                          next.splice(i + 1, 0, { ...f, id: newId() })
                          setFields(next)
                        }}
                      >
                        <CopyPlus /> Duplicate
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        variant="destructive"
                        onSelect={() =>
                          setFields(s.fields.filter((x) => x.id !== f.id))
                        }
                      >
                        <Trash2 /> Remove
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))}
              <Button
                variant="outline"
                size="sm"
                className="w-full border-dashed"
                onClick={addField}
              >
                <Plus /> Add field
              </Button>
            </div>
          </div>
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={62} minSize={30}>
          <ResizablePanelGroup orientation="vertical">
            <ResizablePanel defaultSize={50} minSize={20}>
              <div className="flex h-full min-h-0 flex-col">
                <div className="flex h-10 shrink-0 items-center justify-between border-b px-3 text-sm">
                  <span className="font-medium">Preview</span>
                  <span className="flex items-center gap-2 text-xs text-muted-foreground">
                    {loading && <Spinner className="size-3.5" />}
                    {rows.length > PREVIEW_ROWS
                      ? `First ${PREVIEW_ROWS} of ${rows.length} rows`
                      : `${rows.length} rows`}
                    {" · "}
                    {country.name}
                  </span>
                </div>
                <div className="min-h-0 flex-1 overflow-auto">
                  {result?.error ? (
                    <div className="flex items-center gap-2 p-4 text-sm text-destructive">
                      <CircleAlert className="size-4" /> {result.error}
                    </div>
                  ) : !s.fields.length ? (
                    <div className="grid h-full place-items-center p-6 text-sm text-muted-foreground">
                      Add a field to see data.
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          {names.map((n) => (
                            <TableHead key={n} className="font-mono text-xs">
                              {n}
                            </TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody className={loading ? "opacity-50" : undefined}>
                        {rows.slice(0, PREVIEW_ROWS).map((r, i) => (
                          <TableRow key={i}>
                            {names.map((n) => (
                              <TableCell key={n} className="max-w-64 truncate">
                                {String(r[n])}
                              </TableCell>
                            ))}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </div>
              </div>
            </ResizablePanel>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize={50} minSize={20}>
              <div className="flex h-full min-h-0 flex-col">
                <div className="flex h-10 shrink-0 items-center gap-2 border-b px-3">
                  <Tabs
                    value={s.tab}
                    onValueChange={(v) => update({ tab: v as ExportTab })}
                  >
                    <TabsList>
                      <TabsTrigger value="json">JSON</TabsTrigger>
                      <TabsTrigger value="csv">CSV</TabsTrigger>
                      <TabsTrigger value="sql">SQL INSERT</TabsTrigger>
                    </TabsList>
                  </Tabs>
                  {s.tab === "sql" && (
                    <>
                      <Input
                        aria-label="Table name"
                        value={s.table}
                        placeholder="table_name"
                        onChange={(e) => update({ table: e.target.value })}
                        className="h-8 w-32 font-mono text-[13px]"
                      />
                      <Select
                        value={s.dialect}
                        onValueChange={(v) =>
                          update({ dialect: v as TSqlDialect })
                        }
                      >
                        <SelectTrigger
                          size="sm"
                          aria-label="SQL dialect"
                          className="w-28"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ansi">ANSI</SelectItem>
                          <SelectItem value="mysql">MySQL</SelectItem>
                        </SelectContent>
                      </Select>
                    </>
                  )}
                  <div className="ml-auto flex items-center gap-1">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          aria-label={`Copy ${s.tab.toUpperCase()}`}
                          onClick={copy}
                          disabled={!output}
                        >
                          <Copy />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Copy</TooltipContent>
                    </Tooltip>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          aria-label={`Download ${s.tab.toUpperCase()}`}
                          onClick={download}
                          disabled={!output}
                        >
                          <Download />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        Download .{FILES[s.tab].ext}
                      </TooltipContent>
                    </Tooltip>
                  </div>
                </div>
                <div className="min-h-0 flex-1">
                  <CodeEditor
                    value={output}
                    language={FILES[s.tab].lang}
                    readOnly
                    placeholder="Generated output appears here"
                  />
                </div>
              </div>
            </ResizablePanel>
          </ResizablePanelGroup>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  )
}
