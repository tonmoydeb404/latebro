import { currencyDigits, roundMoney } from "./business-calculators-format";
import { newId } from "./expense-log-store";

export type TParty = { name: string; address: string; email: string; taxId: string };

export type TLogo = { dataUrl: string; width: number; height: number };

export type TItem = {
  id: string;
  description: string;
  qty: string;
  price: string;
  tax: string; // percent
};

export type TDoc = {
  kind: "invoice" | "quote";
  number: string;
  issueDate: string;
  dueDate: string;
  currency: string;
  from: TParty;
  to: TParty;
  logo: TLogo | null;
  items: TItem[];
  discountType: "percent" | "amount";
  discount: string;
  shipping: string;
  notes: string;
  terms: string;
  paid: boolean;
};

export const emptyParty = (): TParty => ({ name: "", address: "", email: "", taxId: "" });

export const newItem = (): TItem => ({
  id: newId(),
  description: "",
  qty: "1",
  price: "",
  tax: "0",
});

export const isoDate = (d: Date): string => {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

/** Date `days` after an ISO date (local time). Empty string for invalid input. */
export const addDays = (iso: string, days: number): string => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return "";
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + days);
  return Number.isNaN(d.getTime()) ? "" : isoDate(d);
};

export const newDoc = (): TDoc => {
  const today = isoDate(new Date());
  return {
    kind: "invoice",
    number: "INV-001",
    issueDate: today,
    dueDate: addDays(today, 14),
    currency: "USD",
    from: emptyParty(),
    to: emptyParty(),
    logo: null,
    items: [newItem()],
    discountType: "percent",
    discount: "",
    shipping: "",
    notes: "",
    terms: "",
    paid: false,
  };
};

const toNum = (s: string): number => {
  const t = s.trim().replace(/,/g, "");
  if (!t) return 0;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
};

export type TLineCalc = { item: TItem; net: number };
export type TTaxGroup = { rate: number; base: number; tax: number };

export type TTotals = {
  lines: TLineCalc[];
  subtotal: number;
  discount: number;
  taxGroups: TTaxGroup[];
  tax: number;
  shipping: number;
  total: number;
  valid: boolean;
};

/**
 * Rounds each line to the currency's minor unit, applies the discount pro rata to
 * the taxable base, rounds tax once per rate, and sums rounded figures so every
 * number on the document adds up exactly.
 */
export const calcTotals = (doc: TDoc): TTotals => {
  const cur = doc.currency;
  let valid = true;
  const lines: TLineCalc[] = doc.items.map((item) => {
    const q = toNum(item.qty);
    const p = toNum(item.price);
    if (Number.isNaN(q) || Number.isNaN(p)) valid = false;
    const net = roundMoney((Number.isNaN(q) ? 0 : q) * (Number.isNaN(p) ? 0 : p), cur);
    return { item, net };
  });
  const subtotal = roundMoney(lines.reduce((s, l) => s + l.net, 0), cur);

  const dv = toNum(doc.discount);
  if (Number.isNaN(dv) || dv < 0) valid = false;
  const dRaw = Number.isNaN(dv) || dv < 0 ? 0 : dv;
  const discount = Math.min(
    subtotal,
    roundMoney(doc.discountType === "percent" ? subtotal * (Math.min(dRaw, 100) / 100) : dRaw, cur)
  );
  const ratio = subtotal > 0 ? (subtotal - discount) / subtotal : 1;

  const groups = new Map<number, { base: number; rawTax: number }>();
  for (const l of lines) {
    const rate = toNum(l.item.tax);
    if (Number.isNaN(rate) || rate < 0) valid = false;
    const r = Number.isNaN(rate) || rate < 0 ? 0 : rate;
    const g = groups.get(r) ?? { base: 0, rawTax: 0 };
    const base = l.net * ratio;
    g.base += base;
    g.rawTax += base * (r / 100);
    groups.set(r, g);
  }
  const taxGroups: TTaxGroup[] = [...groups.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([rate, g]) => ({
      rate,
      base: roundMoney(g.base, cur),
      tax: roundMoney(g.rawTax, cur),
    }));
  const tax = roundMoney(taxGroups.reduce((s, g) => s + g.tax, 0), cur);

  const sh = toNum(doc.shipping);
  if (Number.isNaN(sh) || sh < 0) valid = false;
  const shipping = Number.isNaN(sh) || sh < 0 ? 0 : roundMoney(sh, cur);

  const total = roundMoney(subtotal - discount + tax + shipping, cur);
  return { lines, subtotal, discount, taxGroups, tax, shipping, total, valid };
};

/** Money text safe for built-in PDF fonts: symbol when it is Latin-1, else ISO code. */
export const formatDocMoney = (n: number, currency: string): string => {
  const digits = currencyDigits(currency);
  const clean = (s: string) => s.replace(/[  ]/g, " ");
  try {
    const sym = clean(
      new Intl.NumberFormat("en", {
        style: "currency",
        currency,
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      }).format(n)
    );
    if (/^[\x20-\x7e\xa0-\xff]*$/.test(sym)) return sym;
    return clean(
      new Intl.NumberFormat("en", {
        style: "currency",
        currency,
        currencyDisplay: "code",
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      }).format(n)
    );
  } catch {
    return n.toFixed(digits);
  }
};

export const formatQty = (s: string): string => {
  const n = toNum(s);
  return Number.isNaN(n) ? s : new Intl.NumberFormat("en", { maximumFractionDigits: 4 }).format(n);
};

export const formatPctText = (s: string): string => {
  const n = toNum(s);
  return Number.isNaN(n) ? s : `${new Intl.NumberFormat("en", { maximumFractionDigits: 3 }).format(n)}%`;
};

// Characters the built-in PDF fonts (WinAnsi / cp1252) can draw.
const CP1252_EXTRAS = new Set(
  "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ"
);

/** Returns the distinct characters in the document text that the PDF cannot render. */
export const unsupportedChars = (doc: TDoc): string[] => {
  const text = [
    doc.number, doc.currency, doc.notes, doc.terms,
    ...Object.values(doc.from), ...Object.values(doc.to),
    ...doc.items.flatMap((i) => [i.description, i.qty, i.price, i.tax]),
  ].join("");
  const bad = new Set<string>();
  for (const ch of text) {
    const c = ch.codePointAt(0) ?? 0;
    const ok =
      c === 9 || c === 10 || c === 13 ||
      (c >= 0x20 && c <= 0x7e) ||
      (c >= 0xa0 && c <= 0xff) ||
      CP1252_EXTRAS.has(ch);
    if (!ok) bad.add(ch);
  }
  return [...bad];
};

// ---------- Drafts (localStorage) ----------

export const DRAFTS_KEY = "latebro:invoice-drafts";

export type TDraft = { id: string; name: string; savedAt: string; doc: TDoc };

export type TDefaults = {
  from: TParty;
  logo: TLogo | null;
  currency: string;
  terms: string;
};

export type TDraftStore = { version: 1; drafts: TDraft[]; defaults: TDefaults | null };

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const s = (v: unknown, fallback = ""): string => (typeof v === "string" ? v : fallback);

const cleanParty = (v: unknown): TParty => {
  const o = isObj(v) ? v : {};
  return { name: s(o.name), address: s(o.address), email: s(o.email), taxId: s(o.taxId) };
};

const cleanLogo = (v: unknown): TLogo | null => {
  if (!isObj(v)) return null;
  const w = Number(v.width);
  const h = Number(v.height);
  if (typeof v.dataUrl !== "string" || !v.dataUrl.startsWith("data:image/") || !(w > 0) || !(h > 0))
    return null;
  return { dataUrl: v.dataUrl, width: w, height: h };
};

export const cleanDoc = (v: unknown): TDoc | null => {
  if (!isObj(v)) return null;
  const base = newDoc();
  const items = Array.isArray(v.items)
    ? v.items.filter(isObj).map((i) => ({
        id: s(i.id) || newId(),
        description: s(i.description),
        qty: s(i.qty, "1"),
        price: s(i.price),
        tax: s(i.tax, "0"),
      }))
    : [];
  return {
    kind: v.kind === "quote" ? "quote" : "invoice",
    number: s(v.number, base.number),
    issueDate: s(v.issueDate, base.issueDate),
    dueDate: s(v.dueDate),
    currency: s(v.currency, "USD"),
    from: cleanParty(v.from),
    to: cleanParty(v.to),
    logo: cleanLogo(v.logo),
    items: items.length ? items : [newItem()],
    discountType: v.discountType === "amount" ? "amount" : "percent",
    discount: s(v.discount),
    shipping: s(v.shipping),
    notes: s(v.notes),
    terms: s(v.terms),
    paid: v.paid === true,
  };
};

export const loadDraftStore = (): TDraftStore => {
  const empty: TDraftStore = { version: 1, drafts: [], defaults: null };
  try {
    const text = localStorage.getItem(DRAFTS_KEY);
    if (!text) return empty;
    const raw: unknown = JSON.parse(text);
    if (!isObj(raw)) return empty;
    const drafts: TDraft[] = [];
    if (Array.isArray(raw.drafts)) {
      for (const d of raw.drafts) {
        if (!isObj(d)) continue;
        const doc = cleanDoc(d.doc);
        if (doc) drafts.push({ id: s(d.id) || newId(), name: s(d.name, "Untitled"), savedAt: s(d.savedAt), doc });
      }
    }
    let defaults: TDefaults | null = null;
    if (isObj(raw.defaults)) {
      defaults = {
        from: cleanParty(raw.defaults.from),
        logo: cleanLogo(raw.defaults.logo),
        currency: s(raw.defaults.currency, "USD"),
        terms: s(raw.defaults.terms),
      };
    }
    return { version: 1, drafts, defaults };
  } catch {
    return empty;
  }
};

/** Returns an error message or null. */
export const saveDraftStore = (store: TDraftStore): string | null => {
  try {
    localStorage.setItem(DRAFTS_KEY, JSON.stringify(store));
    return null;
  } catch {
    return "Could not save: browser storage is full or blocked. Try removing the logo or old drafts.";
  }
};

export const applyDefaults = (doc: TDoc, d: TDefaults | null): TDoc =>
  d ? { ...doc, from: d.from, logo: d.logo, currency: d.currency, terms: d.terms } : doc;
