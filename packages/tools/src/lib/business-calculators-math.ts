/** Pure math for the business calculators. No UI, no side effects. */

export const isNum = (n: number): boolean => Number.isFinite(n);

/** Parses a user-typed number; empty or invalid input becomes NaN. */
export const parseNum = (s: string): number => {
  const t = s.trim().replace(/,/g, "");
  if (t === "") return NaN;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
};

// ---------- Freelance hourly rate ----------

export type TRateInput = {
  /** Target income after tax, per year (monthly input is multiplied by 12 by the caller). */
  netYearly: number;
  expensesYearly: number;
  taxPct: number;
  hoursPerWeek: number;
  weeksOff: number;
  utilisationPct: number;
};

export type TRateResult = {
  profitBeforeTax: number;
  revenueNeeded: number;
  billableHours: number;
  hourly: number;
  daily: number;
  monthly: number;
  billableHoursPerDay: number;
};

export const calcRate = (i: TRateInput): TRateResult | null => {
  const vals = Object.values(i);
  if (vals.some((v) => !isNum(v))) return null;
  if (i.netYearly < 0 || i.expensesYearly < 0) return null;
  if (i.taxPct < 0 || i.taxPct >= 100) return null;
  if (i.hoursPerWeek <= 0 || i.hoursPerWeek > 168) return null;
  if (i.weeksOff < 0 || i.weeksOff >= 52) return null;
  if (i.utilisationPct <= 0 || i.utilisationPct > 100) return null;
  const profitBeforeTax = i.netYearly / (1 - i.taxPct / 100);
  const revenueNeeded = profitBeforeTax + i.expensesYearly;
  const billableHours =
    i.hoursPerWeek * (52 - i.weeksOff) * (i.utilisationPct / 100);
  const hourly = revenueNeeded / billableHours;
  const billableHoursPerDay = (i.hoursPerWeek / 5) * (i.utilisationPct / 100);
  return {
    profitBeforeTax,
    revenueNeeded,
    billableHours,
    hourly,
    daily: hourly * billableHoursPerDay,
    monthly: revenueNeeded / 12,
    billableHoursPerDay,
  };
};

export type TEarnings = {
  revenue: number;
  profitBeforeTax: number;
  tax: number;
  netYearly: number;
  netMonthly: number;
};

/** "What you actually earn" at a chosen hourly rate. */
export const earningsAtRate = (
  i: TRateInput,
  hourly: number
): TEarnings | null => {
  if (!isNum(hourly) || hourly < 0) return null;
  const base = calcRate(i);
  if (!base) return null;
  const revenue = hourly * base.billableHours;
  const profitBeforeTax = revenue - i.expensesYearly;
  const tax = Math.max(0, profitBeforeTax) * (i.taxPct / 100);
  const netYearly = profitBeforeTax - tax;
  return { revenue, profitBeforeTax, tax, netYearly, netMonthly: netYearly / 12 };
};

// ---------- Margin / markup / price ----------

export type TMarginKnown =
  | "cost+price"
  | "cost+margin"
  | "cost+markup"
  | "price+margin"
  | "price+markup";

export type TMarginResult = {
  cost: number;
  price: number;
  profit: number;
  marginPct: number;
  markupPct: number;
};

/** a and b follow the order named in `known` (e.g. "cost+margin": a=cost, b=margin %). */
export const calcMargin = (
  known: TMarginKnown,
  a: number,
  b: number
): TMarginResult | null => {
  if (!isNum(a) || !isNum(b) || a < 0) return null;
  let cost: number;
  let price: number;
  switch (known) {
    case "cost+price":
      if (b < 0) return null;
      cost = a;
      price = b;
      break;
    case "cost+margin":
      if (b >= 100) return null;
      cost = a;
      price = cost / (1 - b / 100);
      break;
    case "cost+markup":
      if (b <= -100) return null;
      cost = a;
      price = cost * (1 + b / 100);
      break;
    case "price+margin":
      if (b >= 100) return null;
      price = a;
      cost = price * (1 - b / 100);
      break;
    case "price+markup":
      if (b <= -100) return null;
      price = a;
      cost = price / (1 + b / 100);
      break;
  }
  const profit = price - cost;
  return {
    cost,
    price,
    profit,
    marginPct: price === 0 ? NaN : (profit / price) * 100,
    markupPct: cost === 0 ? NaN : (profit / cost) * 100,
  };
};

// ---------- VAT / sales tax ----------

export type TTaxResult = { net: number; tax: number; gross: number };

export const addTax = (net: number, ratePct: number): TTaxResult | null => {
  if (!isNum(net) || !isNum(ratePct) || ratePct < 0) return null;
  const tax = net * (ratePct / 100);
  return { net, tax, gross: net + tax };
};

export const removeTax = (gross: number, ratePct: number): TTaxResult | null => {
  if (!isNum(gross) || !isNum(ratePct) || ratePct < 0) return null;
  const net = gross / (1 + ratePct / 100);
  return { net, tax: gross - net, gross };
};

// ---------- Percentages and discounts ----------

export const percentOf = (pct: number, value: number): number => (pct / 100) * value;

/** Percent change from `from` to `to`. NaN when `from` is 0. */
export const percentChange = (from: number, to: number): number =>
  from === 0 ? NaN : ((to - from) / Math.abs(from)) * 100;

export const discountedPrice = (price: number, discountPct: number) => ({
  final: price * (1 - discountPct / 100),
  saved: price * (discountPct / 100),
});

/** Original price before a discount, given the discounted price. NaN at 100%. */
export const reverseDiscount = (finalPrice: number, discountPct: number) => {
  if (discountPct >= 100) return { original: NaN, saved: NaN };
  const original = finalPrice / (1 - discountPct / 100);
  return { original, saved: original - finalPrice };
};

// ---------- Break-even ----------

export type TBreakEven = {
  contribution: number;
  contributionPct: number;
  units: number;
  revenue: number;
};

export const calcBreakEven = (
  fixed: number,
  price: number,
  variable: number,
  targetProfit = 0
): TBreakEven | null => {
  if (![fixed, price, variable, targetProfit].every(isNum)) return null;
  if (fixed < 0 || price <= 0 || variable < 0 || targetProfit < 0) return null;
  const contribution = price - variable;
  if (contribution <= 0) return null;
  const units = Math.ceil((fixed + targetProfit) / contribution - 1e-9);
  return {
    contribution,
    contributionPct: (contribution / price) * 100,
    units,
    revenue: units * price,
  };
};

// ---------- Quote / project pricing ----------

export type TQuote = {
  labour: number;
  expenses: number;
  base: number;
  contingency: number;
  cost: number;
  margin: number;
  total: number;
};

/** Margin is a true margin on the final price: total = cost / (1 - margin). */
export const calcQuote = (
  hours: number,
  rate: number,
  expenses: number,
  contingencyPct: number,
  marginPct: number
): TQuote | null => {
  if (![hours, rate, expenses, contingencyPct, marginPct].every(isNum)) return null;
  if (hours < 0 || rate < 0 || expenses < 0 || contingencyPct < 0) return null;
  if (marginPct < 0 || marginPct >= 100) return null;
  const labour = hours * rate;
  const base = labour + expenses;
  const contingency = base * (contingencyPct / 100);
  const cost = base + contingency;
  const total = cost / (1 - marginPct / 100);
  return { labour, expenses, base, contingency, cost, margin: total - cost, total };
};
