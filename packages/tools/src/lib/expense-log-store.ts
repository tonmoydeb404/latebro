/** Versioned localStorage store for the mileage and expense log. */

export const STORAGE_KEY = "latebro:expense-log";
export const STORE_VERSION = 1;

export type TUnit = "km" | "mi";

export type TSettings = { unit: TUnit; rate: number; currency: string };

export type TTrip = {
  type: "trip";
  id: string;
  date: string; // YYYY-MM-DD
  from: string;
  to: string;
  distance: number; // one way, in settings.unit
  purpose: string;
  roundTrip: boolean;
};

export type TExpense = {
  type: "expense";
  id: string;
  date: string;
  category: string;
  amount: number;
  vendor: string;
  notes: string;
};

export type TEntry = TTrip | TExpense;

export type TStoreData = {
  version: number;
  settings: TSettings;
  entries: TEntry[];
};

export const DEFAULT_SETTINGS: TSettings = { unit: "km", rate: 0.3, currency: "USD" };

export const emptyStore = (): TStoreData => ({
  version: STORE_VERSION,
  settings: { ...DEFAULT_SETTINGS },
  entries: [],
});

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const str = (v: unknown): string => (typeof v === "string" ? v : "");
const num = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;
const isDate = (v: unknown): v is string =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

export const newId = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** Returns a clean entry or null if the value is not a valid entry. */
export const sanitizeEntry = (v: unknown): TEntry | null => {
  if (!isObj(v) || !isDate(v.date)) return null;
  const id = str(v.id) || newId();
  if (v.type === "trip") {
    const distance = num(v.distance);
    if (distance === null || distance < 0) return null;
    return {
      type: "trip",
      id,
      date: v.date,
      from: str(v.from),
      to: str(v.to),
      distance,
      purpose: str(v.purpose),
      roundTrip: v.roundTrip === true,
    };
  }
  if (v.type === "expense") {
    const amount = num(v.amount);
    if (amount === null) return null;
    return {
      type: "expense",
      id,
      date: v.date,
      category: str(v.category) || "Other",
      amount,
      vendor: str(v.vendor),
      notes: str(v.notes),
    };
  }
  return null;
};

export const sanitizeSettings = (v: unknown): TSettings => {
  if (!isObj(v)) return { ...DEFAULT_SETTINGS };
  const rate = num(v.rate);
  return {
    unit: v.unit === "mi" ? "mi" : "km",
    rate: rate !== null && rate >= 0 ? rate : DEFAULT_SETTINGS.rate,
    currency: str(v.currency) || DEFAULT_SETTINGS.currency,
  };
};

/** Upgrade older versions here when STORE_VERSION is bumped. */
const migrate = (raw: Record<string, unknown>): Record<string, unknown> => raw;

export const parseStore = (raw: unknown): TStoreData | null => {
  if (!isObj(raw)) return null;
  const data = migrate(raw);
  if (!Array.isArray(data.entries)) return null;
  const entries = data.entries
    .map(sanitizeEntry)
    .filter((e): e is TEntry => e !== null);
  return {
    version: STORE_VERSION,
    settings: sanitizeSettings(data.settings),
    entries,
  };
};

export type TLoadResult = { data: TStoreData; error?: string };

export const loadStore = (): TLoadResult => {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    if (!text) return { data: emptyStore() };
    const parsed = parseStore(JSON.parse(text));
    if (!parsed) return { data: emptyStore(), error: "Saved data was unreadable and was ignored." };
    return { data: parsed };
  } catch {
    return {
      data: emptyStore(),
      error: "Could not read saved data (storage blocked or corrupted).",
    };
  }
};

/** Returns an error message, or null on success. */
export const saveStore = (data: TStoreData): string | null => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return null;
  } catch {
    return "Could not save: browser storage is full or blocked. Export a backup now.";
  }
};

export type TMergeResult = { entries: TEntry[]; added: number; skipped: number };

/** Adds imported entries, skipping any whose id already exists. */
export const mergeEntries = (current: TEntry[], incoming: TEntry[]): TMergeResult => {
  const ids = new Set(current.map((e) => e.id));
  const added: TEntry[] = [];
  let skipped = 0;
  for (const e of incoming) {
    if (ids.has(e.id)) {
      skipped++;
      continue;
    }
    ids.add(e.id);
    added.push(e);
  }
  return { entries: [...current, ...added], added: added.length, skipped };
};

export const tripDistance = (t: TTrip): number => t.distance * (t.roundTrip ? 2 : 1);

export type TFilter = {
  month: string; // "" or "YYYY-MM"
  year: string; // "" or "YYYY"
  category: string; // "" or category (expenses only)
  type: "" | "trip" | "expense";
  search: string;
};

export const filterEntries = (entries: TEntry[], f: TFilter): TEntry[] => {
  const q = f.search.trim().toLowerCase();
  return entries
    .filter((e) => {
      if (f.type && e.type !== f.type) return false;
      if (f.year && !e.date.startsWith(f.year)) return false;
      if (f.month && !e.date.startsWith(f.month)) return false;
      if (f.category && (e.type !== "expense" || e.category !== f.category)) return false;
      if (q) {
        const hay =
          e.type === "trip"
            ? `${e.from} ${e.to} ${e.purpose}`
            : `${e.category} ${e.vendor} ${e.notes}`;
        if (!hay.toLowerCase().includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1));
};

export type TTotals = {
  trips: number;
  distance: number;
  mileageValue: number;
  expenseTotal: number;
  byCategory: { category: string; total: number }[];
  grandTotal: number;
};

export const computeTotals = (entries: TEntry[], settings: TSettings): TTotals => {
  let distance = 0;
  let trips = 0;
  let expenseTotal = 0;
  const cats = new Map<string, number>();
  for (const e of entries) {
    if (e.type === "trip") {
      trips++;
      distance += tripDistance(e);
    } else {
      expenseTotal += e.amount;
      cats.set(e.category, (cats.get(e.category) ?? 0) + e.amount);
    }
  }
  const mileageValue = distance * settings.rate;
  return {
    trips,
    distance,
    mileageValue,
    expenseTotal,
    byCategory: [...cats.entries()]
      .map(([category, total]) => ({ category, total }))
      .sort((a, b) => b.total - a.total),
    grandTotal: expenseTotal + mileageValue,
  };
};
