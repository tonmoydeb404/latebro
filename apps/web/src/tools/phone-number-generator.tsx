import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Combobox } from "@workspace/ui/components/combobox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Switch } from "@workspace/ui/components/switch"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import { useVirtualizer } from "@tanstack/react-virtual"
import { Check, CircleAlert, Copy, Download, RefreshCw } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import type { CountryCode } from "libphonenumber-js/max"

import { HeaderActions } from "~/components/header-actions"
import { downloadText } from "~/lib/download"
import {
  FORMATS,
  TYPE_LABELS,
  availableTypes,
  describe,
  generateNumbers,
  listCountries,
  type PhoneFormat,
  type PhoneRow,
  type PhoneTypeKey,
} from "~/lib/phone-gen"
import { operatorsFor } from "~/lib/phone-operators"
import { usePersisted } from "~/lib/use-persisted"

type Settings = {
  country: CountryCode
  type: PhoneTypeKey
  /** Mobile operator id, or 'any'. */
  operator: string
  format: PhoneFormat
  count: number
  unique: boolean
  fictional: boolean
}

const DEFAULTS: Settings = {
  country: "US",
  type: "mobile",
  operator: "any",
  format: "international",
  count: 20,
  unique: true,
  fictional: false,
}

const MAX_COUNT = 1000

/** Countries with published fictional (never assigned) ranges. */
const FICTIONAL_COUNTRIES = ["US", "GB", "AU", "FR", "DE", "IE", "SE"]

type Fictional = {
  gen: typeof import("@workspace/tools/lib/fake-data-phone").generatePhone
  faker: import("@faker-js/faker").Faker
}

type Output = { rows: PhoneRow[]; shortfall: boolean; waiting: boolean }

/** Clamp saved settings to what the chosen country supports. */
function normalize(s: Settings): Settings {
  const types = availableTypes(s.country)
  const type: PhoneTypeKey =
    s.type === "any" || types.includes(s.type as never)
      ? s.type
      : (types[0] ?? "any")
  const count = Math.min(Math.max(Math.floor(s.count) || 1, 1), MAX_COUNT)
  const operator =
    type === "mobile" &&
    operatorsFor(s.country).some((o) => o.id === s.operator)
      ? s.operator
      : "any"
  const eff = { ...s, type, count, operator }
  return { ...eff, fictional: s.fictional && fictionalAllowed(eff) }
}

function fictionalAllowed(s: Settings) {
  return (
    FICTIONAL_COUNTRIES.includes(s.country) &&
    ["any", "mobile", "fixed_line", "fixed_line_or_mobile"].includes(s.type) &&
    s.operator === "any"
  )
}

function generate(s: Settings, lib: Fictional | null): Output {
  if (s.fictional && !lib) return { rows: [], shortfall: false, waiting: true }
  let numbers: string[] = []
  let shortfall = false
  if (s.fictional && lib) {
    const kind =
      s.type === "fixed_line" ? "landline" : s.type === "any" ? "any" : "mobile"
    const seen = new Set<string>()
    let misses = 0
    while (numbers.length < s.count && misses < 200) {
      try {
        const n = lib.gen(lib.faker, s.country, "E.164", "reserved", kind)
        if (s.unique && seen.has(n)) {
          misses++
          continue
        }
        seen.add(n)
        numbers.push(n)
      } catch {
        misses++
      }
    }
    shortfall = numbers.length < s.count
  } else {
    const r = generateNumbers(s.country, s.type, s.count, s.unique, s.operator)
    numbers = r.numbers
    shortfall = r.shortfall
  }
  return {
    rows: numbers.map((n) => describe(n, s.country, s.format)),
    shortfall,
    waiting: false,
  }
}

const csvCell = (v: string | boolean) => {
  const s = String(v)
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function PhoneNumberTool() {
  const [saved, setSaved] = usePersisted<Settings>(
    "latebro:phone-generator:settings",
    DEFAULTS
  )
  const s = { ...DEFAULTS, ...saved }
  const countries = listCountries()
  const options = countries.map((c) => ({
    value: c.code,
    label: c.name,
    keywords: [c.code, `+${c.dial}`, c.dial],
    prefix: (
      <span className="w-11 shrink-0 text-xs text-muted-foreground tabular-nums">
        +{c.dial}
      </span>
    ),
  }))

  const eff = normalize(s)
  const { type, count } = eff
  const types = availableTypes(s.country)
  const operators = operatorsFor(s.country)
  const canFictional = fictionalAllowed(eff)
  const fictional = eff.fictional

  const [lib, setLib] = useState<Fictional | null>(null)
  const [out, setOut] = useState<Output>(() => generate(normalize(s), null))

  const regenerate = () => setOut(generate(eff, lib))
  const update = (patch: Partial<Settings>) => {
    const next = { ...s, ...patch }
    setSaved(next)
    setOut(generate(normalize(next), lib))
  }

  // Load the reserved-range helpers only when that switch is first used.
  const effKey = JSON.stringify(eff)
  useEffect(() => {
    if (!fictional || lib) return
    let live = true
    Promise.all([
      import("@workspace/tools/lib/fake-data-phone"),
      import("@faker-js/faker/locale/en"),
    ]).then(([phone, f]) => {
      if (!live) return
      const loaded = { gen: phone.generatePhone, faker: f.faker }
      setLib(loaded)
      setOut(generate(JSON.parse(effKey) as Settings, loaded))
    })
    return () => {
      live = false
    }
  }, [fictional, lib, effKey])

  // R regenerates, unless the user is typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "r" || e.metaKey || e.ctrlKey || e.altKey)
        return
      const el = e.target as HTMLElement | null
      if (el?.closest("input, textarea, [contenteditable], [role=combobox]"))
        return
      e.preventDefault()
      regenerate()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  const copy = async (text: string, label = "Copied") => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success(label)
    } catch {
      toast.error("Clipboard access was blocked")
    }
  }

  const copyAll = () =>
    copy(rows.map((r) => r.display).join("\n"), `Copied ${rows.length} numbers`)

  const download = (kind: "txt" | "csv" | "json") => {
    if (kind === "txt")
      downloadText("phone-numbers.txt", rows.map((r) => r.display).join("\n"))
    else if (kind === "csv") {
      const head = "number,e164,country,calling_code,type,operator,valid"
      const body = rows.map((r) =>
        [
          r.display,
          r.e164,
          r.country,
          `+${r.dial}`,
          r.type,
          r.operator,
          r.valid,
        ]
          .map(csvCell)
          .join(",")
      )
      downloadText("phone-numbers.csv", [head, ...body].join("\n"), "text/csv")
    } else
      downloadText(
        "phone-numbers.json",
        JSON.stringify(
          rows.map((r) => ({
            number: r.display,
            e164: r.e164,
            country: r.country,
            callingCode: `+${r.dial}`,
            type: r.type,
            operator: r.operator || null,
            valid: r.valid,
          })),
          null,
          2
        ),
        "application/json"
      )
  }

  const { rows, shortfall, waiting } = out
  const invalid = rows.filter((r) => !r.valid).length
  const sample = FORMATS.find((f) => f.value === s.format)

  return (
    <div className="flex h-full min-h-0 flex-col md:flex-row">
      <HeaderActions>
        <Button variant="outline" size="sm" onClick={regenerate}>
          <RefreshCw /> Regenerate
          <Kbd className="hidden lg:inline-flex">R</Kbd>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={copyAll}
          disabled={!rows.length}
        >
          <Copy /> Copy all
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" disabled={!rows.length}>
              <Download /> Download
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => download("txt")}>
              Text (.txt)
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => download("csv")}>
              CSV (.csv)
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => download("json")}>
              JSON (.json)
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </HeaderActions>

      <aside className="flex shrink-0 flex-col gap-4 overflow-y-auto border-b p-4 md:w-72 md:border-r md:border-b-0">
        <div className="space-y-1.5">
          <Label htmlFor="pn-country">Country</Label>
          <Combobox
            id="pn-country"
            options={options}
            value={s.country}
            onValueChange={(v) => update({ country: v as CountryCode })}
            searchPlaceholder="Search country or dial code"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="pn-type">Number type</Label>
          <Select
            value={type}
            onValueChange={(v) => update({ type: v as PhoneTypeKey })}
          >
            <SelectTrigger id="pn-type" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {types.length > 1 && (
                <SelectItem value="any">{TYPE_LABELS.any}</SelectItem>
              )}
              {types.map((t) => (
                <SelectItem key={t} value={t}>
                  {TYPE_LABELS[t]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            Only types this country actually has are listed.
          </p>
        </div>

        {operators.length > 0 && (
          <div className="space-y-1.5">
            <Label htmlFor="pn-operator">SIM / operator</Label>
            <Select
              value={eff.operator}
              disabled={type !== "mobile"}
              onValueChange={(v) => update({ operator: v })}
            >
              <SelectTrigger id="pn-operator" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="any">Any operator</SelectItem>
                {operators.map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              {type === "mobile"
                ? "Numbers start with that operator's prefix. Ported numbers may have moved networks."
                : "Choose the Mobile type to pick an operator."}
            </p>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="pn-format">Output format</Label>
          <Select
            value={s.format}
            onValueChange={(v) => update({ format: v as PhoneFormat })}
          >
            <SelectTrigger id="pn-format" className="w-full">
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
          {sample && (
            <p className="text-xs text-muted-foreground">
              Like <span className="font-mono">{sample.sample}</span>
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="pn-count">Quantity</Label>
          <Input
            id="pn-count"
            type="number"
            min={1}
            max={MAX_COUNT}
            value={s.count}
            onChange={(e) => update({ count: Number(e.target.value) })}
            onBlur={() => update({ count })}
          />
          <p className="text-xs text-muted-foreground">Up to {MAX_COUNT}.</p>
        </div>

        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="pn-unique">Unique numbers only</Label>
          <Switch
            id="pn-unique"
            checked={s.unique}
            onCheckedChange={(unique) => update({ unique })}
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="pn-fictional">Reserved fictional ranges</Label>
            <Switch
              id="pn-fictional"
              checked={fictional}
              disabled={!canFictional}
              onCheckedChange={(fictional) => update({ fictional })}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            {canFictional
              ? "Uses ranges set aside for fiction, so no real person is called."
              : "Available for mobile and fixed line in US, GB, AU, FR, DE, IE and SE."}
          </p>
        </div>

        <p className="mt-auto text-xs text-muted-foreground">
          Generated on your device from libphonenumber metadata. Valid in
          format, but real subscribers may own them. Do not use for contact.
        </p>
      </aside>

      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex h-9 shrink-0 items-center gap-3 border-b px-4 text-xs text-muted-foreground">
          <span>
            {rows.length} number{rows.length === 1 ? "" : "s"}
          </span>
          {rows.length > 0 && (
            <span
              className={
                invalid
                  ? "flex items-center gap-1 text-destructive"
                  : "flex items-center gap-1 text-primary"
              }
            >
              {invalid ? (
                <CircleAlert className="size-3.5" />
              ) : (
                <Check className="size-3.5" />
              )}
              {invalid ? `${invalid} failed validation` : "All valid"}
            </span>
          )}
          {shortfall && (
            <span>
              Only {rows.length} {s.unique ? "unique " : ""}numbers could be
              generated for this selection.
            </span>
          )}
        </div>
        <ResultList
          rows={rows}
          waiting={waiting}
          onCopy={copy}
          onRegenerate={regenerate}
        />
      </section>
    </div>
  )
}

function ResultList({
  rows,
  waiting,
  onCopy,
  onRegenerate,
}: {
  rows: PhoneRow[]
  waiting: boolean
  onCopy: (text: string) => void
  onRegenerate: () => void
}) {
  const scroller = useRef<HTMLDivElement>(null)
  const virtual = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scroller.current,
    estimateSize: () => 44,
    overscan: 12,
  })

  if (!rows.length) {
    return (
      <div className="grid min-h-0 flex-1 place-items-center p-6">
        <Empty>
          <EmptyHeader>
            <EmptyTitle>
              {waiting ? "Loading ranges" : "No numbers yet"}
            </EmptyTitle>
            <EmptyDescription>
              {waiting
                ? "Preparing the reserved ranges."
                : "This selection produced nothing. Pick another type or country."}
            </EmptyDescription>
          </EmptyHeader>
          {!waiting && (
            <Button size="sm" onClick={onRegenerate}>
              <RefreshCw /> Try again
            </Button>
          )}
        </Empty>
      </div>
    )
  }

  return (
    <>
      <div className="grid shrink-0 grid-cols-[2.5rem_minmax(0,1fr)_2.5rem] items-center gap-x-3 border-b bg-muted/40 px-4 py-1.5 text-xs font-medium text-muted-foreground sm:grid-cols-[2.5rem_minmax(0,1.3fr)_minmax(0,1fr)_13rem_6rem_2.5rem]">
        <span>#</span>
        <span>Number</span>
        <span className="hidden sm:block">Country</span>
        <span className="hidden sm:block">Type</span>
        <span className="hidden sm:block">Check</span>
        <span className="sr-only">Copy</span>
      </div>
      <div ref={scroller} className="min-h-0 flex-1 overflow-auto">
        <div
          style={{ height: virtual.getTotalSize() }}
          className="relative w-full"
        >
          {virtual.getVirtualItems().map((v) => {
            const r = rows[v.index]
            return (
              <div
                key={v.key}
                className="absolute left-0 grid w-full grid-cols-[2.5rem_minmax(0,1fr)_2.5rem] items-center gap-x-3 border-b px-4 text-sm hover:bg-muted/40 sm:grid-cols-[2.5rem_minmax(0,1.3fr)_minmax(0,1fr)_13rem_6rem_2.5rem]"
                style={{
                  height: v.size,
                  transform: `translateY(${v.start}px)`,
                }}
              >
                <span className="text-xs text-muted-foreground tabular-nums">
                  {v.index + 1}
                </span>
                <span className="truncate font-mono tabular-nums">
                  {r.display}
                </span>
                <span className="hidden truncate sm:block">
                  {r.countryName}{" "}
                  <span className="text-muted-foreground">+{r.dial}</span>
                </span>
                <span className="hidden sm:block">
                  <Badge variant="secondary">
                    {r.operator ? `${r.type} · ${r.operator}` : r.type}
                  </Badge>
                </span>
                <span
                  className={
                    r.valid
                      ? "hidden items-center gap-1 text-primary sm:flex"
                      : "hidden items-center gap-1 text-destructive sm:flex"
                  }
                >
                  {r.valid ? (
                    <Check className="size-3.5" />
                  ) : (
                    <CircleAlert className="size-3.5" />
                  )}
                  {r.valid ? "Valid" : "Invalid"}
                </span>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      aria-label={`Copy ${r.display}`}
                      onClick={() => onCopy(r.display)}
                    >
                      <Copy />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Copy</TooltipContent>
                </Tooltip>
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}
