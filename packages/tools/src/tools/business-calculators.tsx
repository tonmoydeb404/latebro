import {
  HowNote,
  NumField,
  Results,
  TResultRow,
  selectClass,
} from "@workspace/tools/components/business-calculators-ui";
import { Button } from "@workspace/ui/components/button";
import { Label } from "@workspace/ui/components/label";
import {
  TMarginKnown,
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
} from "@workspace/tools/lib/business-calculators-math";
import {
  CURRENCIES,
  formatMoney,
  formatNumber,
  formatPct,
} from "@workspace/tools/lib/business-calculators-format";
import { TToolProps } from "@workspace/tools/types/tool";
import { ReactNode, useState } from "react";

type TabId = "rate" | "margin" | "tax" | "discount" | "breakeven" | "quote";

const TABS: { id: TabId; label: string }[] = [
  { id: "rate", label: "Hourly rate" },
  { id: "margin", label: "Margin & markup" },
  { id: "tax", label: "VAT / tax" },
  { id: "discount", label: "Discounts & %" },
  { id: "breakeven", label: "Break-even" },
  { id: "quote", label: "Quote" },
];

type PanelProps = { currency: string; isPage: boolean };

const Layout = ({
  isPage,
  form,
  results,
}: {
  isPage: boolean;
  form: ReactNode;
  results: ReactNode;
}) => (
  <div className={isPage ? "grid gap-6 md:grid-cols-2" : "space-y-3"}>
    <div className="space-y-3">{form}</div>
    <div className="space-y-3">{results}</div>
  </div>
);

const Grid = ({ children }: { children: ReactNode }) => (
  <div className="grid grid-cols-2 gap-3">{children}</div>
);

const RatePanel = ({ currency, isPage }: PanelProps) => {
  const [incomeMode, setIncomeMode] = useState<"yearly" | "monthly">("monthly");
  const [income, setIncome] = useState("5000");
  const [expenses, setExpenses] = useState("6000");
  const [tax, setTax] = useState("25");
  const [hours, setHours] = useState("40");
  const [weeksOff, setWeeksOff] = useState("6");
  const [util, setUtil] = useState("70");
  const [myRate, setMyRate] = useState("");
  const m = (n: number) => formatMoney(n, currency);

  const incomeNum = parseNum(income);
  const input = {
    netYearly: incomeMode === "monthly" ? incomeNum * 12 : incomeNum,
    expensesYearly: parseNum(expenses),
    taxPct: parseNum(tax),
    hoursPerWeek: parseNum(hours),
    weeksOff: parseNum(weeksOff),
    utilisationPct: parseNum(util),
  };
  const r = calcRate(input);
  const rows: TResultRow[] | null = r && [
    { label: "Required hourly rate", value: m(r.hourly), strong: true },
    { label: "Daily rate", value: m(r.daily) },
    { label: "Monthly revenue needed", value: m(r.monthly) },
    { label: "Yearly revenue needed", value: m(r.revenueNeeded) },
    { label: "Billable hours per year", value: formatNumber(r.billableHours, 0) },
  ];
  const rateNum = parseNum(myRate);
  const e = isNum(rateNum) ? earningsAtRate(input, rateNum) : null;
  const checkRows: TResultRow[] | null = e && [
    { label: `Revenue at ${m(rateNum)}/h`, value: m(e.revenue) },
    { label: "Profit before tax", value: m(e.profitBeforeTax) },
    { label: "Estimated tax", value: m(e.tax) },
    { label: "Take-home per year", value: m(e.netYearly), strong: true },
    { label: "Take-home per month", value: m(e.netMonthly), strong: true },
  ];

  return (
    <Layout
      isPage={isPage}
      form={
        <>
          <div className="space-y-1">
            <Label className="text-xs">Income target (after tax)</Label>
            <div className="flex gap-2">
              <select
                aria-label="Income period"
                className={selectClass + " max-w-32"}
                value={incomeMode}
                onChange={(e) => setIncomeMode(e.target.value as "yearly" | "monthly")}
              >
                <option value="monthly">Per month</option>
                <option value="yearly">Per year</option>
              </select>
              <input
                aria-label="Income target amount"
                inputMode="decimal"
                className="h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                value={income}
                onChange={(ev) => setIncome(ev.target.value)}
              />
            </div>
          </div>
          <Grid>
            <NumField label="Business expenses" suffix="per year" value={expenses} onChange={setExpenses} />
            <NumField label="Tax rate" suffix="%" value={tax} onChange={setTax} />
            <NumField label="Working hours" suffix="per week" value={hours} onChange={setHours} />
            <NumField label="Weeks off / holidays" suffix="per year" value={weeksOff} onChange={setWeeksOff} />
            <NumField
              label="Utilisation"
              suffix="% billable"
              value={util}
              onChange={setUtil}
              hint="Share of working hours you can bill (admin, sales and gaps are non-billable)."
            />
          </Grid>
        </>
      }
      results={
        <>
          <Results
            title="Rate you need to charge"
            rows={rows}
            empty="Check the inputs: tax must be under 100%, utilisation 1-100%, weeks off under 52."
          />
          <div className="space-y-2">
            <NumField
              label="What you actually earn: your current rate"
              suffix={`${currency}/hour`}
              value={myRate}
              onChange={setMyRate}
              hint="Type a rate to see your real take-home."
            />
            {checkRows && <Results title="Take-home at your rate" rows={checkRows} empty="" />}
          </div>
          <HowNote>
            <p>Profit before tax = after-tax income / (1 - tax rate). Revenue needed = profit before tax + business expenses.</p>
            <p>Billable hours = hours per week x (52 - weeks off) x utilisation. Hourly rate = revenue needed / billable hours.</p>
            <p>Daily rate = hourly rate x billable hours in a working day (hours per week / 5 x utilisation). Tax is a flat estimate, not advice.</p>
          </HowNote>
        </>
      }
    />
  );
};

const MARGIN_MODES: { id: TMarginKnown; label: string; a: string; b: string; bPct: boolean }[] = [
  { id: "cost+price", label: "Cost and price", a: "Cost", b: "Price", bPct: false },
  { id: "cost+margin", label: "Cost and margin %", a: "Cost", b: "Margin", bPct: true },
  { id: "cost+markup", label: "Cost and markup %", a: "Cost", b: "Markup", bPct: true },
  { id: "price+margin", label: "Price and margin %", a: "Price", b: "Margin", bPct: true },
  { id: "price+markup", label: "Price and markup %", a: "Price", b: "Markup", bPct: true },
];

const MarginPanel = ({ currency, isPage }: PanelProps) => {
  const [known, setKnown] = useState<TMarginKnown>("cost+margin");
  const [a, setA] = useState("100");
  const [b, setB] = useState("30");
  const mode = MARGIN_MODES.find((x) => x.id === known) ?? MARGIN_MODES[0];
  const m = (n: number) => formatMoney(n, currency);
  const r = calcMargin(known, parseNum(a), parseNum(b));
  const rows: TResultRow[] | null = r && [
    { label: "Cost", value: m(r.cost) },
    { label: "Price", value: m(r.price), strong: true },
    { label: "Profit", value: m(r.profit) },
    { label: "Margin (profit / price)", value: formatPct(r.marginPct) },
    { label: "Markup (profit / cost)", value: formatPct(r.markupPct) },
  ];
  return (
    <Layout
      isPage={isPage}
      form={
        <>
          <div className="space-y-1">
            <Label htmlFor="margin-known" className="text-xs">I know</Label>
            <select
              id="margin-known"
              className={selectClass}
              value={known}
              onChange={(e) => setKnown(e.target.value as TMarginKnown)}
            >
              {MARGIN_MODES.map((x) => (
                <option key={x.id} value={x.id}>{x.label}</option>
              ))}
            </select>
          </div>
          <Grid>
            <NumField label={mode.a} suffix={currency} value={a} onChange={setA} />
            <NumField
              label={mode.b}
              suffix={mode.bPct ? "%" : currency}
              value={b}
              onChange={setB}
            />
          </Grid>
        </>
      }
      results={
        <>
          <Results
            title="Margin, markup and price"
            rows={rows}
            empty="Enter valid numbers. Margin must be below 100%."
          />
          <HowNote>
            <p>Margin = (price - cost) / price. Markup = (price - cost) / cost. A 25% margin equals a 33.3% markup.</p>
            <p>From cost and margin: price = cost / (1 - margin). From cost and markup: price = cost x (1 + markup).</p>
            <p>From price and margin: cost = price x (1 - margin). From price and markup: cost = price / (1 + markup).</p>
          </HowNote>
        </>
      }
    />
  );
};

const TaxPanel = ({ currency, isPage }: PanelProps) => {
  const [dir, setDir] = useState<"add" | "remove">("add");
  const [amount, setAmount] = useState("100");
  const [rate, setRate] = useState("20");
  const m = (n: number) => formatMoney(n, currency);
  const v = parseNum(amount);
  const t = parseNum(rate);
  const r = dir === "add" ? addTax(v, t) : removeTax(v, t);
  const rows: TResultRow[] | null = r && [
    { label: "Net (before tax)", value: m(r.net) },
    { label: `Tax at ${formatPct(t)}`, value: m(r.tax) },
    { label: "Gross (with tax)", value: m(r.gross), strong: true },
  ];
  return (
    <Layout
      isPage={isPage}
      form={
        <>
          <div className="flex gap-2">
            <Button size="sm" variant={dir === "add" ? "default" : "outline"} onClick={() => setDir("add")}>
              Add tax
            </Button>
            <Button size="sm" variant={dir === "remove" ? "default" : "outline"} onClick={() => setDir("remove")}>
              Remove tax
            </Button>
          </div>
          <Grid>
            <NumField
              label={dir === "add" ? "Net amount" : "Gross amount (tax included)"}
              suffix={currency}
              value={amount}
              onChange={setAmount}
            />
            <NumField label="Tax rate" suffix="%" value={rate} onChange={setRate} />
          </Grid>
        </>
      }
      results={
        <>
          <Results title="VAT / sales tax" rows={rows} empty="Enter an amount and a tax rate of 0 or more." />
          <HowNote>
            <p>Add tax: gross = net x (1 + rate). Remove tax: net = gross / (1 + rate), tax = gross - net.</p>
            <p>Removing 20% from 120 gives 100 net, not 96, because the rate applies to the net amount.</p>
          </HowNote>
        </>
      }
    />
  );
};

const DiscountPanel = ({ currency, isPage }: PanelProps) => {
  const [pctOfP, setPctOfP] = useState("15");
  const [pctOfV, setPctOfV] = useState("200");
  const [from, setFrom] = useState("80");
  const [to, setTo] = useState("100");
  const [price, setPrice] = useState("120");
  const [disc, setDisc] = useState("25");
  const [finalP, setFinalP] = useState("90");
  const [revDisc, setRevDisc] = useState("25");
  const m = (n: number) => formatMoney(n, currency);

  const p1 = parseNum(pctOfP), v1 = parseNum(pctOfV);
  const rowsOf: TResultRow[] | null =
    isNum(p1) && isNum(v1)
      ? [{ label: `${formatPct(p1)} of ${formatNumber(v1)}`, value: formatNumber(percentOf(p1, v1), 4), strong: true }]
      : null;

  const f = parseNum(from), t = parseNum(to);
  const ch = percentChange(f, t);
  const rowsChange: TResultRow[] | null =
    isNum(f) && isNum(t) && isNum(ch)
      ? [
          { label: "Change", value: `${ch >= 0 ? "+" : ""}${formatPct(ch)}`, strong: true },
          { label: "Absolute difference", value: formatNumber(t - f, 4) },
        ]
      : null;

  const pr = parseNum(price), d = parseNum(disc);
  const dp = isNum(pr) && isNum(d) && d >= 0 && d <= 100 ? discountedPrice(pr, d) : null;
  const rowsDisc: TResultRow[] | null = dp && [
    { label: "Price after discount", value: m(dp.final), strong: true },
    { label: "You save", value: m(dp.saved) },
  ];

  const fp = parseNum(finalP), rd = parseNum(revDisc);
  const rv = isNum(fp) && isNum(rd) && rd >= 0 && rd < 100 ? reverseDiscount(fp, rd) : null;
  const rowsRev: TResultRow[] | null = rv && [
    { label: "Original price", value: m(rv.original), strong: true },
    { label: "Discount amount", value: m(rv.saved) },
  ];

  return (
    <Layout
      isPage={isPage}
      form={
        <>
          <h3 className="text-sm font-semibold">Percent of</h3>
          <Grid>
            <NumField label="Percent" suffix="%" value={pctOfP} onChange={setPctOfP} />
            <NumField label="Of value" value={pctOfV} onChange={setPctOfV} />
          </Grid>
          <h3 className="text-sm font-semibold">Percent change</h3>
          <Grid>
            <NumField label="From" value={from} onChange={setFrom} />
            <NumField label="To" value={to} onChange={setTo} />
          </Grid>
          <h3 className="text-sm font-semibold">Discount price</h3>
          <Grid>
            <NumField label="Original price" suffix={currency} value={price} onChange={setPrice} />
            <NumField label="Discount" suffix="%" value={disc} onChange={setDisc} />
          </Grid>
          <h3 className="text-sm font-semibold">Reverse discount</h3>
          <Grid>
            <NumField label="Price after discount" suffix={currency} value={finalP} onChange={setFinalP} />
            <NumField label="Discount that was applied" suffix="%" value={revDisc} onChange={setRevDisc} />
          </Grid>
        </>
      }
      results={
        <>
          <Results title="Percent of" rows={rowsOf} empty="Enter a percent and a value." />
          <Results title="Percent change" rows={rowsChange} empty="Enter two numbers (the starting value cannot be 0)." />
          <Results title="Discount price" rows={rowsDisc} empty="Enter a price and a discount between 0 and 100%." />
          <Results title="Reverse discount" rows={rowsRev} empty="Enter a price and a discount below 100%." />
          <HowNote>
            <p>Percent of = percent / 100 x value. Percent change = (to - from) / |from|.</p>
            <p>Discount price = price x (1 - discount). Reverse discount: original = discounted price / (1 - discount).</p>
          </HowNote>
        </>
      }
    />
  );
};

const BreakEvenPanel = ({ currency, isPage }: PanelProps) => {
  const [fixed, setFixed] = useState("10000");
  const [price, setPrice] = useState("50");
  const [variable, setVariable] = useState("30");
  const [target, setTarget] = useState("0");
  const m = (n: number) => formatMoney(n, currency);
  const r = calcBreakEven(parseNum(fixed), parseNum(price), parseNum(variable), parseNum(target));
  const rows: TResultRow[] | null = r && [
    { label: "Units to break even", value: formatNumber(r.units, 0), strong: true },
    { label: "Revenue to break even", value: m(r.revenue), strong: true },
    { label: "Contribution per unit", value: m(r.contribution) },
    { label: "Contribution margin", value: formatPct(r.contributionPct) },
  ];
  return (
    <Layout
      isPage={isPage}
      form={
        <Grid>
          <NumField label="Fixed costs" suffix={currency} value={fixed} onChange={setFixed} />
          <NumField label="Price per unit" suffix={currency} value={price} onChange={setPrice} />
          <NumField label="Variable cost per unit" suffix={currency} value={variable} onChange={setVariable} />
          <NumField label="Target profit (optional)" suffix={currency} value={target} onChange={setTarget} />
        </Grid>
      }
      results={
        <>
          <Results
            title="Break-even"
            rows={rows}
            empty="Price must be higher than the variable cost per unit, and all values 0 or more."
          />
          <HowNote>
            <p>Contribution per unit = price - variable cost. Units = (fixed costs + target profit) / contribution, rounded up to whole units.</p>
            <p>Revenue to break even = units x price.</p>
          </HowNote>
        </>
      }
    />
  );
};

const QuotePanel = ({ currency, isPage }: PanelProps) => {
  const [hours, setHours] = useState("40");
  const [rate, setRate] = useState("75");
  const [expenses, setExpenses] = useState("300");
  const [cont, setCont] = useState("10");
  const [margin, setMargin] = useState("20");
  const m = (n: number) => formatMoney(n, currency);
  const q = calcQuote(parseNum(hours), parseNum(rate), parseNum(expenses), parseNum(cont), parseNum(margin));
  const rows: TResultRow[] | null = q && [
    { label: "Labour", value: m(q.labour) },
    { label: "Expenses", value: m(q.expenses) },
    { label: "Contingency", value: m(q.contingency) },
    { label: "Cost incl. contingency", value: m(q.cost) },
    { label: "Profit margin", value: m(q.margin) },
    { label: "Quote total", value: m(q.total), strong: true },
  ];
  return (
    <Layout
      isPage={isPage}
      form={
        <Grid>
          <NumField label="Estimated hours" value={hours} onChange={setHours} />
          <NumField label="Hourly rate" suffix={currency} value={rate} onChange={setRate} />
          <NumField label="Project expenses" suffix={currency} value={expenses} onChange={setExpenses} />
          <NumField label="Contingency" suffix="%" value={cont} onChange={setCont} hint="Buffer for scope creep and surprises." />
          <NumField label="Profit margin" suffix="%" value={margin} onChange={setMargin} hint="Share of the final price kept as profit." />
        </Grid>
      }
      results={
        <>
          <Results title="Project quote" rows={rows} empty="Enter valid numbers. Margin must be below 100%." />
          <HowNote>
            <p>Labour = hours x rate. Cost = (labour + expenses) x (1 + contingency).</p>
            <p>Total = cost / (1 - margin), so the margin is a true share of the price you quote.</p>
          </HowNote>
        </>
      }
    />
  );
};

export const BusinessCalculators = ({ mode = "popup" }: TToolProps) => {
  const isPage = mode === "page";
  const [tab, setTab] = useState<TabId>("rate");
  const [currency, setCurrency] = useState("USD");
  const panelProps = { currency, isPage };

  return (
    <div className={isPage ? "mx-auto h-full max-w-5xl space-y-4 overflow-auto pr-1" : "space-y-3"}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Calculators">
          {TABS.map((t) => (
            <Button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              size="sm"
              variant={tab === t.id ? "default" : "outline"}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </Button>
          ))}
        </div>
        <select
          aria-label="Currency"
          className="h-8 rounded-md border bg-background px-2 text-sm"
          value={currency}
          onChange={(e) => setCurrency(e.target.value)}
        >
          {CURRENCIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>
      {tab === "rate" && <RatePanel {...panelProps} />}
      {tab === "margin" && <MarginPanel {...panelProps} />}
      {tab === "tax" && <TaxPanel {...panelProps} />}
      {tab === "discount" && <DiscountPanel {...panelProps} />}
      {tab === "breakeven" && <BreakEvenPanel {...panelProps} />}
      {tab === "quote" && <QuotePanel {...panelProps} />}
      <p className="text-xs text-muted-foreground">
        Estimates only, not tax or financial advice. Nothing is saved or sent anywhere.
      </p>
    </div>
  );
};
