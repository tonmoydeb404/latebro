import {
  CURRENCIES,
  formatMoney,
  formatNumber,
  formatPct,
} from "@workspace/tools/lib/business-calculators-format"
import {
  addTax,
  calcBreakEven,
  calcMargin,
  calcQuote,
  calcRate,
  discountedPrice,
  earningsAtRate,
  isNum,
  parseNum,
  percentChange,
  percentOf,
  removeTax,
  reverseDiscount,
  type TMarginKnown,
} from "@workspace/tools/lib/business-calculators-math"
import { Button } from "@workspace/ui/components/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/collapsible"
import {
  Combobox,
  type ComboboxOption,
} from "@workspace/ui/components/combobox"
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@workspace/ui/components/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@workspace/ui/components/input-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Separator } from "@workspace/ui/components/separator"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"
import { ToggleGroup, ToggleGroupItem } from "@workspace/ui/components/toggle-group"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import { cn } from "@workspace/ui/lib/utils"
import { ChevronRight, Copy, RotateCcw } from "lucide-react"
import { useCallback, useId, useMemo, useState, type ReactNode } from "react"
import { toast } from "sonner"

import { HeaderActions } from "~/components/header-actions"
import { usePersisted } from "~/lib/use-persisted"

const PREFIX = "latebro:calculators:"

type Row = { label: string; value: string; strong?: boolean }

/* ------------------------------ helpers ------------------------------ */

async function copyText(text: string, what = "Copied") {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(what)
  } catch {
    toast.error("Could not copy. Allow clipboard access and try again.")
  }
}

function useFields<T extends Record<string, string>>(id: string, defaults: T) {
  const [stored, setStored] = usePersisted<Partial<T>>(PREFIX + id, {})
  const values = { ...defaults, ...stored } as T
  const set = useCallback(
    (key: keyof T, value: string) => setStored({ ...stored, [key]: value }),
    [stored, setStored]
  )
  return [values, set] as const
}

const symbolFor = (currency: string) => {
  try {
    return (
      new Intl.NumberFormat("en", { style: "currency", currency })
        .formatToParts(0)
        .find((p) => p.type === "currency")?.value ?? currency
    )
  } catch {
    return currency
  }
}

const currencyOptions = (): ComboboxOption[] => {
  let names: Intl.DisplayNames | null = null
  try {
    names = new Intl.DisplayNames(undefined, { type: "currency" })
  } catch {
    names = null
  }
  return CURRENCIES.map((c) => {
    const name = names?.of(c) ?? ""
    return {
      value: c,
      label: name ? `${c} · ${name}` : c,
      keywords: [name],
    }
  })
}

/* ------------------------------ pieces ------------------------------- */

type NumFieldProps = {
  label: string
  value: string
  onChange: (v: string) => void
  /** Text before the number, e.g. a currency symbol. */
  prefix?: string
  /** Text after the number, e.g. "%" or "per year". */
  suffix?: string
  hint?: string
}

function NumField({ label, value, onChange, prefix, suffix, hint }: NumFieldProps) {
  const id = useId()
  const invalid = value.trim() !== "" && !isNum(parseNum(value))
  return (
    <Field>
      <FieldLabel htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </FieldLabel>
      <InputGroup>
        {prefix && (
          <InputGroupAddon>
            <InputGroupText>{prefix}</InputGroupText>
          </InputGroupAddon>
        )}
        <InputGroupInput
          id={id}
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={invalid || undefined}
          className="tabular-nums"
        />
        {suffix && (
          <InputGroupAddon align="inline-end">
            <InputGroupText>{suffix}</InputGroupText>
          </InputGroupAddon>
        )}
      </InputGroup>
      {hint && <FieldDescription className="text-xs">{hint}</FieldDescription>}
    </Field>
  )
}

function CopyValue({ label, value }: { label: string; value: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-6 opacity-0 transition-opacity group-focus-within/row:opacity-100 group-hover/row:opacity-100 focus-visible:opacity-100"
          aria-label={`Copy ${label}`}
          onClick={() => copyText(value, `Copied ${label.toLowerCase()}`)}
        >
          <Copy className="size-3.5" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>Copy {label.toLowerCase()}</TooltipContent>
    </Tooltip>
  )
}

function Results({
  title,
  rows,
  empty,
  note,
}: {
  title: string
  rows: Row[] | null
  empty: string
  note?: ReactNode
}) {
  if (!rows) {
    return (
      <div className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
        {empty}
      </div>
    )
  }
  const [head, ...rest] = rows
  const summary = `${title}\n${rows.map((r) => `${r.label}: ${r.value}`).join("\n")}`
  return (
    <section aria-label={title} className="space-y-4">
      <div className="group/row flex items-start justify-between gap-3">
        <div>
          <p className="text-xs text-muted-foreground">{head.label}</p>
          <p
            className="text-3xl font-semibold tracking-tight tabular-nums"
            aria-live="polite"
          >
            {head.value}
          </p>
        </div>
        <CopyValue label={head.label} value={head.value} />
      </div>
      <dl className="divide-y rounded-lg border">
        {rest.map((r) => (
          <div
            key={r.label}
            className="group/row flex items-center justify-between gap-3 px-3 py-1.5 text-sm"
          >
            <dt className="text-muted-foreground">{r.label}</dt>
            <dd className="flex items-center gap-1">
              <span
                className={cn(
                  "tabular-nums",
                  r.strong && "font-semibold text-foreground"
                )}
              >
                {r.value}
              </span>
              <CopyValue label={r.label} value={r.value} />
            </dd>
          </div>
        ))}
      </dl>
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => copyText(summary, "Summary copied")}
        >
          <Copy /> Copy summary
        </Button>
        {note && (
          <Collapsible className="min-w-0">
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="sm" className="group/how">
                How it works
                <ChevronRight className="transition-transform group-data-[state=open]/how:rotate-90" />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="absolute right-6 left-6 z-10 mt-1 space-y-1.5 rounded-lg border bg-popover p-3 text-xs text-popover-foreground shadow-md md:left-auto md:w-96">
              {note}
            </CollapsibleContent>
          </Collapsible>
        )}
      </div>
    </section>
  )
}

function Shell({ form, results }: { form: ReactNode; results: ReactNode }) {
  return (
    <div className="grid gap-8 md:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
      <div className="space-y-4">{form}</div>
      <div className="relative space-y-4">{results}</div>
    </div>
  )
}

const Pair = ({ children }: { children: ReactNode }) => (
  <div className="grid grid-cols-2 gap-3">{children}</div>
)

type PanelProps = { currency: string }

/* ----------------------------- calculators --------------------------- */

function RatePanel({ currency }: PanelProps) {
  const [f, set] = useFields("rate", {
    mode: "monthly",
    income: "5000",
    expenses: "6000",
    tax: "25",
    hours: "40",
    weeksOff: "6",
    util: "70",
    myRate: "",
  })
  const sym = symbolFor(currency)
  const m = (n: number) => formatMoney(n, currency)
  const income = parseNum(f.income)
  const input = {
    netYearly: f.mode === "monthly" ? income * 12 : income,
    expensesYearly: parseNum(f.expenses),
    taxPct: parseNum(f.tax),
    hoursPerWeek: parseNum(f.hours),
    weeksOff: parseNum(f.weeksOff),
    utilisationPct: parseNum(f.util),
  }
  const r = calcRate(input)
  const rows: Row[] | null = r && [
    { label: "Hourly rate", value: m(r.hourly), strong: true },
    { label: "Daily rate", value: m(r.daily) },
    { label: "Monthly revenue needed", value: m(r.monthly) },
    { label: "Yearly revenue needed", value: m(r.revenueNeeded) },
    { label: "Billable hours per year", value: formatNumber(r.billableHours, 0) },
  ]
  const rate = parseNum(f.myRate)
  const e = isNum(rate) ? earningsAtRate(input, rate) : null

  return (
    <Shell
      form={
        <>
          <div className="space-y-1.5">
            <span className="text-xs text-muted-foreground">
              Income target, after tax
            </span>
            <div className="flex gap-2">
              <ToggleGroup
                type="single"
                variant="outline"
                size="sm"
                value={f.mode}
                onValueChange={(v) => v && set("mode", v)}
                aria-label="Income period"
              >
                <ToggleGroupItem value="monthly">Month</ToggleGroupItem>
                <ToggleGroupItem value="yearly">Year</ToggleGroupItem>
              </ToggleGroup>
              <InputGroup>
                <InputGroupAddon>
                  <InputGroupText>{sym}</InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  aria-label="Income target"
                  inputMode="decimal"
                  className="tabular-nums"
                  value={f.income}
                  onChange={(ev) => set("income", ev.target.value)}
                />
              </InputGroup>
            </div>
          </div>
          <Pair>
            <NumField label="Business expenses" prefix={sym} suffix="/yr" value={f.expenses} onChange={(v) => set("expenses", v)} />
            <NumField label="Tax rate" suffix="%" value={f.tax} onChange={(v) => set("tax", v)} />
            <NumField label="Working hours" suffix="/wk" value={f.hours} onChange={(v) => set("hours", v)} />
            <NumField label="Weeks off" suffix="/yr" value={f.weeksOff} onChange={(v) => set("weeksOff", v)} />
            <NumField label="Billable share" suffix="%" value={f.util} onChange={(v) => set("util", v)} hint="Admin and sales time is not billable." />
            <NumField label="Check your rate" prefix={sym} suffix="/h" value={f.myRate} onChange={(v) => set("myRate", v)} hint="See your take-home." />
          </Pair>
        </>
      }
      results={
        <>
          <Results
            title="Hourly rate"
            rows={rows}
            empty="Tax must be under 100%, billable share 1-100% and weeks off under 52."
            note={
              <>
                <p>Profit before tax = after-tax income / (1 - tax rate). Revenue = profit + expenses.</p>
                <p>Hourly rate = revenue / (hours x (52 - weeks off) x billable share).</p>
                <p>Tax is a flat estimate, not advice.</p>
              </>
            }
          />
          {e && (
            <dl className="divide-y rounded-lg border text-sm">
              {[
                ["Revenue at " + m(rate) + "/h", m(e.revenue)],
                ["Estimated tax", m(e.tax)],
                ["Take-home per year", m(e.netYearly)],
                ["Take-home per month", m(e.netMonthly)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 px-3 py-1.5">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </>
      }
    />
  )
}

const MARGIN_MODES: {
  id: TMarginKnown
  label: string
  a: string
  b: string
  bPct: boolean
}[] = [
  { id: "cost+price", label: "Cost and price", a: "Cost", b: "Price", bPct: false },
  { id: "cost+margin", label: "Cost and margin", a: "Cost", b: "Margin", bPct: true },
  { id: "cost+markup", label: "Cost and markup", a: "Cost", b: "Markup", bPct: true },
  { id: "price+margin", label: "Price and margin", a: "Price", b: "Margin", bPct: true },
  { id: "price+markup", label: "Price and markup", a: "Price", b: "Markup", bPct: true },
]

function MarginPanel({ currency }: PanelProps) {
  const [f, set] = useFields("margin", { known: "cost+margin", a: "100", b: "30" })
  const sym = symbolFor(currency)
  const m = (n: number) => formatMoney(n, currency)
  const mode = MARGIN_MODES.find((x) => x.id === f.known) ?? MARGIN_MODES[1]
  const r = calcMargin(mode.id, parseNum(f.a), parseNum(f.b))
  const rows: Row[] | null = r && [
    { label: "Price", value: m(r.price), strong: true },
    { label: "Cost", value: m(r.cost) },
    { label: "Profit", value: m(r.profit) },
    { label: "Margin (profit / price)", value: formatPct(r.marginPct) },
    { label: "Markup (profit / cost)", value: formatPct(r.markupPct) },
  ]
  return (
    <Shell
      form={
        <>
          <Field>
            <FieldLabel className="text-xs text-muted-foreground">I know</FieldLabel>
            <Select value={f.known} onValueChange={(v) => set("known", v)}>
              <SelectTrigger className="w-full" aria-label="Known values">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MARGIN_MODES.map((x) => (
                  <SelectItem key={x.id} value={x.id}>
                    {x.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Pair>
            <NumField label={mode.a} prefix={sym} value={f.a} onChange={(v) => set("a", v)} />
            <NumField
              label={mode.b}
              prefix={mode.bPct ? undefined : sym}
              suffix={mode.bPct ? "%" : undefined}
              value={f.b}
              onChange={(v) => set("b", v)}
            />
          </Pair>
        </>
      }
      results={
        <Results
          title="Margin and markup"
          rows={rows}
          empty="Enter valid numbers. Margin must be below 100%."
          note={
            <>
              <p>Margin = (price - cost) / price. Markup = (price - cost) / cost.</p>
              <p>A 25% margin is a 33.3% markup.</p>
              <p>From cost and margin, price = cost / (1 - margin).</p>
            </>
          }
        />
      }
    />
  )
}

function TaxPanel({ currency }: PanelProps) {
  const [f, set] = useFields("tax", { dir: "add", amount: "100", rate: "20" })
  const sym = symbolFor(currency)
  const m = (n: number) => formatMoney(n, currency)
  const v = parseNum(f.amount)
  const t = parseNum(f.rate)
  const r = f.dir === "add" ? addTax(v, t) : removeTax(v, t)
  const rows: Row[] | null = r && [
    { label: f.dir === "add" ? "Gross (with tax)" : "Net (before tax)", value: m(f.dir === "add" ? r.gross : r.net), strong: true },
    { label: `Tax at ${formatPct(t)}`, value: m(r.tax) },
    f.dir === "add"
      ? { label: "Net (before tax)", value: m(r.net) }
      : { label: "Gross (with tax)", value: m(r.gross) },
  ]
  return (
    <Shell
      form={
        <>
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            value={f.dir}
            onValueChange={(x) => x && set("dir", x)}
            aria-label="Direction"
          >
            <ToggleGroupItem value="add">Add tax</ToggleGroupItem>
            <ToggleGroupItem value="remove">Remove tax</ToggleGroupItem>
          </ToggleGroup>
          <Pair>
            <NumField
              label={f.dir === "add" ? "Net amount" : "Gross amount"}
              prefix={sym}
              value={f.amount}
              onChange={(x) => set("amount", x)}
            />
            <NumField label="Tax rate" suffix="%" value={f.rate} onChange={(x) => set("rate", x)} />
          </Pair>
        </>
      }
      results={
        <Results
          title="VAT / sales tax"
          rows={rows}
          empty="Enter an amount and a tax rate of 0 or more."
          note={
            <>
              <p>Add tax: gross = net x (1 + rate).</p>
              <p>Remove tax: net = gross / (1 + rate). Removing 20% from 120 gives 100, not 96.</p>
            </>
          }
        />
      }
    />
  )
}

function Mini({
  title,
  children,
  result,
  empty,
}: {
  title: string
  children: ReactNode
  result: Row[] | null
  empty: string
}) {
  const text = result?.map((r) => `${r.label}: ${r.value}`).join(", ")
  return (
    <section aria-label={title} className="space-y-3 rounded-lg border p-4">
      <h2 className="text-sm font-medium">{title}</h2>
      <Pair>{children}</Pair>
      <Separator />
      {result ? (
        <div className="group/row flex items-start justify-between gap-2">
          <div className="space-y-0.5" aria-live="polite">
            <p className="text-2xl font-semibold tracking-tight tabular-nums">
              {result[0].value}
            </p>
            <p className="text-xs text-muted-foreground">
              {result[0].label}
              {result.slice(1).map((r) => ` · ${r.label}: ${r.value}`)}
            </p>
          </div>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-7"
                aria-label={`Copy ${title} result`}
                onClick={() => copyText(`${title}\n${text}`, "Result copied")}
              >
                <Copy className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Copy result</TooltipContent>
          </Tooltip>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{empty}</p>
      )}
    </section>
  )
}

function DiscountPanel({ currency }: PanelProps) {
  const [f, set] = useFields("discount", {
    pctOfP: "15",
    pctOfV: "200",
    from: "80",
    to: "100",
    price: "120",
    disc: "25",
    finalP: "90",
    revDisc: "25",
  })
  const sym = symbolFor(currency)
  const m = (n: number) => formatMoney(n, currency)

  const p1 = parseNum(f.pctOfP)
  const v1 = parseNum(f.pctOfV)
  const rowsOf: Row[] | null =
    isNum(p1) && isNum(v1)
      ? [{ label: `${formatPct(p1)} of ${formatNumber(v1)}`, value: formatNumber(percentOf(p1, v1), 4) }]
      : null

  const from = parseNum(f.from)
  const to = parseNum(f.to)
  const ch = percentChange(from, to)
  const rowsChange: Row[] | null =
    isNum(from) && isNum(to) && isNum(ch)
      ? [
          { label: "Change", value: `${ch >= 0 ? "+" : ""}${formatPct(ch)}` },
          { label: "Difference", value: formatNumber(to - from, 4) },
        ]
      : null

  const pr = parseNum(f.price)
  const d = parseNum(f.disc)
  const dp = isNum(pr) && isNum(d) && d >= 0 && d <= 100 ? discountedPrice(pr, d) : null
  const rowsDisc: Row[] | null = dp && [
    { label: "Price after discount", value: m(dp.final) },
    { label: "You save", value: m(dp.saved) },
  ]

  const fp = parseNum(f.finalP)
  const rd = parseNum(f.revDisc)
  const rv = isNum(fp) && isNum(rd) && rd >= 0 && rd < 100 ? reverseDiscount(fp, rd) : null
  const rowsRev: Row[] | null = rv && [
    { label: "Original price", value: m(rv.original) },
    { label: "Discount", value: m(rv.saved) },
  ]

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Mini title="Percent of" result={rowsOf} empty="Enter a percent and a value.">
        <NumField label="Percent" suffix="%" value={f.pctOfP} onChange={(v) => set("pctOfP", v)} />
        <NumField label="Of value" value={f.pctOfV} onChange={(v) => set("pctOfV", v)} />
      </Mini>
      <Mini title="Percent change" result={rowsChange} empty="Enter two numbers. The start cannot be 0.">
        <NumField label="From" value={f.from} onChange={(v) => set("from", v)} />
        <NumField label="To" value={f.to} onChange={(v) => set("to", v)} />
      </Mini>
      <Mini title="Price after discount" result={rowsDisc} empty="Enter a price and a discount from 0 to 100%.">
        <NumField label="Original price" prefix={sym} value={f.price} onChange={(v) => set("price", v)} />
        <NumField label="Discount" suffix="%" value={f.disc} onChange={(v) => set("disc", v)} />
      </Mini>
      <Mini title="Original price before discount" result={rowsRev} empty="Enter a price and a discount below 100%.">
        <NumField label="Price paid" prefix={sym} value={f.finalP} onChange={(v) => set("finalP", v)} />
        <NumField label="Discount applied" suffix="%" value={f.revDisc} onChange={(v) => set("revDisc", v)} />
      </Mini>
    </div>
  )
}

function BreakEvenPanel({ currency }: PanelProps) {
  const [f, set] = useFields("breakeven", {
    fixed: "10000",
    price: "50",
    variable: "30",
    target: "0",
  })
  const sym = symbolFor(currency)
  const m = (n: number) => formatMoney(n, currency)
  const r = calcBreakEven(parseNum(f.fixed), parseNum(f.price), parseNum(f.variable), parseNum(f.target))
  const rows: Row[] | null = r && [
    { label: "Units to break even", value: formatNumber(r.units, 0), strong: true },
    { label: "Revenue to break even", value: m(r.revenue), strong: true },
    { label: "Contribution per unit", value: m(r.contribution) },
    { label: "Contribution margin", value: formatPct(r.contributionPct) },
  ]
  return (
    <Shell
      form={
        <Pair>
          <NumField label="Fixed costs" prefix={sym} value={f.fixed} onChange={(v) => set("fixed", v)} />
          <NumField label="Price per unit" prefix={sym} value={f.price} onChange={(v) => set("price", v)} />
          <NumField label="Variable cost per unit" prefix={sym} value={f.variable} onChange={(v) => set("variable", v)} />
          <NumField label="Target profit" prefix={sym} value={f.target} onChange={(v) => set("target", v)} hint="Optional." />
        </Pair>
      }
      results={
        <Results
          title="Break-even"
          rows={rows}
          empty="Price must be higher than the variable cost per unit, and all values 0 or more."
          note={
            <>
              <p>Contribution per unit = price - variable cost.</p>
              <p>Units = (fixed costs + target profit) / contribution, rounded up.</p>
            </>
          }
        />
      }
    />
  )
}

function QuotePanel({ currency }: PanelProps) {
  const [f, set] = useFields("quote", {
    hours: "40",
    rate: "75",
    expenses: "300",
    cont: "10",
    margin: "20",
  })
  const sym = symbolFor(currency)
  const m = (n: number) => formatMoney(n, currency)
  const q = calcQuote(parseNum(f.hours), parseNum(f.rate), parseNum(f.expenses), parseNum(f.cont), parseNum(f.margin))
  const rows: Row[] | null = q && [
    { label: "Quote total", value: m(q.total), strong: true },
    { label: "Labour", value: m(q.labour) },
    { label: "Expenses", value: m(q.expenses) },
    { label: "Contingency", value: m(q.contingency) },
    { label: "Cost incl. contingency", value: m(q.cost) },
    { label: "Profit", value: m(q.margin) },
  ]
  return (
    <Shell
      form={
        <Pair>
          <NumField label="Estimated hours" suffix="h" value={f.hours} onChange={(v) => set("hours", v)} />
          <NumField label="Hourly rate" prefix={sym} suffix="/h" value={f.rate} onChange={(v) => set("rate", v)} />
          <NumField label="Project expenses" prefix={sym} value={f.expenses} onChange={(v) => set("expenses", v)} />
          <NumField label="Contingency" suffix="%" value={f.cont} onChange={(v) => set("cont", v)} hint="Buffer for scope creep." />
          <NumField label="Profit margin" suffix="%" value={f.margin} onChange={(v) => set("margin", v)} hint="Share of the final price." />
        </Pair>
      }
      results={
        <Results
          title="Project quote"
          rows={rows}
          empty="Enter valid numbers. Margin must be below 100%."
          note={
            <>
              <p>Cost = (hours x rate + expenses) x (1 + contingency).</p>
              <p>Total = cost / (1 - margin), so the margin is a true share of the price.</p>
            </>
          }
        />
      }
    />
  )
}

/* -------------------------------- tool -------------------------------- */

const TABS = [
  { id: "rate", label: "Hourly rate", Panel: RatePanel },
  { id: "margin", label: "Margin & markup", Panel: MarginPanel },
  { id: "tax", label: "VAT / tax", Panel: TaxPanel },
  { id: "discount", label: "Discounts & %", Panel: DiscountPanel },
  { id: "breakeven", label: "Break-even", Panel: BreakEvenPanel },
  { id: "quote", label: "Quote", Panel: QuotePanel },
] as const

export function CalculatorsTool() {
  const [tab, setTab] = usePersisted<string>(PREFIX + "tab", "rate")
  const [currency, setCurrency] = usePersisted<string>(PREFIX + "currency", "USD")
  const [resetCount, setResetCount] = useState(0)
  const options = useMemo(() => currencyOptions(), [])

  const reset = () => {
    for (const key of Object.keys(localStorage)) {
      if (
        key.startsWith(PREFIX) &&
        key !== PREFIX + "tab" &&
        key !== PREFIX + "currency"
      )
        localStorage.removeItem(key)
    }
    setResetCount((n) => n + 1)
    toast.success("Calculators reset")
  }

  return (
    <div className="h-full min-h-0 overflow-auto">
      <HeaderActions>
        <Combobox
          options={options}
          value={currency}
          onValueChange={setCurrency}
          searchPlaceholder="Search currency"
          emptyText="No currency found."
          className="h-8 w-48"
          id="calc-currency"
        />
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={reset}
              aria-label="Reset all calculators"
            >
              <RotateCcw />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Reset all calculators</TooltipContent>
        </Tooltip>
      </HeaderActions>

      <Tabs
        value={tab}
        onValueChange={setTab}
        className="mx-auto max-w-5xl gap-6 px-6 py-6"
      >
        <TabsList className="h-auto w-fit max-w-full flex-wrap justify-start">
          {TABS.map((t) => (
            <TabsTrigger key={t.id} value={t.id} className="flex-none px-3">
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {TABS.map(({ id, Panel }) => (
          <TabsContent key={id + resetCount} value={id}>
            <Panel currency={currency} />
          </TabsContent>
        ))}
        <p className="text-xs text-muted-foreground">
          Estimates only, not tax or financial advice. Numbers stay on this
          device.
        </p>
      </Tabs>
    </div>
  )
}
