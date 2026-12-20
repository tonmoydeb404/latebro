import type { Faker } from "@faker-js/faker";
import type { CountryCode } from "libphonenumber-js";
import { COUNTRIES, loadFaker } from "./fake-data-locales";
import type { TPhoneFormat, TPhoneKind, TPhoneMode } from "./fake-data-phone";

export { COUNTRIES };
export type { TPhoneFormat, TPhoneKind, TPhoneMode };
export type { TCountry } from "./fake-data-locales";

export type TValue = string | number | boolean;
export type TRow = Record<string, TValue>;

export const MAX_COUNT = 1000;

/** Countries with an officially published fictional range (kept here so the UI needs no phone chunk). */
export const RESERVED_COUNTRIES: CountryCode[] = ["US", "GB", "AU", "FR", "DE", "IE", "SE"];
/** Kinds with a reserved range per country. Others fall back to what exists. */
export const RESERVED_KINDS: Partial<Record<CountryCode, TPhoneKind[]>> = {
  US: ["mobile", "landline"],
  GB: ["mobile", "landline"],
  AU: ["landline"],
  FR: ["mobile", "landline"],
  DE: ["landline"],
  IE: ["mobile", "landline"],
  SE: ["mobile", "landline"],
};

export type TOptions = {
  country: CountryCode;
  count: number;
  /** null = random each time */
  seed: number | null;
  phoneFormat: TPhoneFormat;
  phoneMode: TPhoneMode;
  phoneKind: TPhoneKind;
  cardIssuer: TCardIssuer;
  dateFrom: string; // yyyy-mm-dd
  dateTo: string;
};

export type TCardIssuer =
  | "any"
  | "visa"
  | "mastercard"
  | "american_express"
  | "discover"
  | "diners_club"
  | "jcb";

export const CARD_ISSUERS: { value: TCardIssuer; label: string }[] = [
  { value: "any", label: "Any issuer" },
  { value: "visa", label: "Visa" },
  { value: "mastercard", label: "Mastercard" },
  { value: "american_express", label: "American Express" },
  { value: "discover", label: "Discover" },
  { value: "diners_club", label: "Diners Club" },
  { value: "jcb", label: "JCB" },
];

export const DEFAULT_OPTIONS: TOptions = {
  country: "US",
  count: 10,
  seed: null,
  phoneFormat: "INTERNATIONAL",
  phoneMode: "valid",
  phoneKind: "mobile",
  cardIssuer: "any",
  dateFrom: "2020-01-01",
  dateTo: new Date().toISOString().slice(0, 10),
};

type TPhoneModule = typeof import("./fake-data-phone");
type TCtx = {
  f: Faker;
  o: TOptions;
  countryName: string;
  phone: TPhoneModule | null;
};

export type TGroup = "Person" | "Contact" | "Location" | "Finance" | "Internet" | "Commerce" | "Misc";
export const GROUPS: TGroup[] = ["Person", "Contact", "Location", "Finance", "Internet", "Commerce", "Misc"];

type TDef = { label: string; group: TGroup; gen: (c: TCtx) => TValue };

const isoDate = (d: Date) => d.toISOString().slice(0, 10);
const digitsOnly = (s: string) => s.replace(/\D/g, "");

const luhnOk = (num: string) => {
  let sum = 0;
  let dbl = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let d = Number(num[i]);
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return num.length > 0 && sum % 10 === 0;
};
export const isLuhnValid = luhnOk;

/** Some locales (e.g. Hong Kong) have no postcodes. */
const zip = (f: Faker): string => {
  try {
    return f.location.zipCode();
  } catch {
    return "";
  }
};

const cardNumber = (f: Faker, issuer: TCardIssuer) =>
  digitsOnly(
    f.finance.creditCardNumber(issuer === "any" ? undefined : issuer)
  );

export const FIELD_DEFS = {
  // Person
  name: { label: "Full name", group: "Person", gen: ({ f }) => f.person.fullName() },
  first_name: { label: "First name", group: "Person", gen: ({ f }) => f.person.firstName() },
  last_name: { label: "Last name", group: "Person", gen: ({ f }) => f.person.lastName() },
  sex: { label: "Sex / gender", group: "Person", gen: ({ f }) => f.person.sex() },
  birthdate: {
    label: "Birth date",
    group: "Person",
    gen: ({ f }) => isoDate(f.date.birthdate({ min: 18, max: 80, mode: "age" })),
  },
  job_title: { label: "Job title", group: "Person", gen: ({ f }) => f.person.jobTitle() },
  // Contact
  phone: {
    label: "Phone number",
    group: "Contact",
    gen: ({ f, o, phone }) =>
      phone!.generatePhone(f, o.country, o.phoneFormat, o.phoneMode, o.phoneKind),
  },
  email: {
    label: "Email (example.com)",
    group: "Contact",
    gen: ({ f }) => f.internet.email({ provider: "example.com" }).toLowerCase(),
  },
  // Location
  address: {
    label: "Full address",
    group: "Location",
    gen: ({ f }) =>
      `${f.location.streetAddress()}, ${f.location.city()} ${zip(f)}`.trim(),
  },
  street: { label: "Street", group: "Location", gen: ({ f }) => f.location.streetAddress() },
  city: { label: "City", group: "Location", gen: ({ f }) => f.location.city() },
  state: { label: "State / region", group: "Location", gen: ({ f }) => f.location.state() },
  postcode: { label: "Postcode", group: "Location", gen: ({ f }) => zip(f) },
  country: { label: "Country", group: "Location", gen: ({ countryName }) => countryName },
  latitude: {
    label: "Latitude",
    group: "Location",
    gen: ({ f }) => f.location.latitude({ precision: 6 }),
  },
  longitude: {
    label: "Longitude",
    group: "Location",
    gen: ({ f }) => f.location.longitude({ precision: 6 }),
  },
  // Finance
  iban: {
    label: "IBAN",
    group: "Finance",
    gen: ({ f, o }) => {
      try {
        return f.finance.iban({ countryCode: o.country });
      } catch {
        return f.finance.iban(); // country has no IBAN: any valid test IBAN
      }
    },
  },
  card: {
    label: "Test card number",
    group: "Finance",
    gen: ({ f, o }) => cardNumber(f, o.cardIssuer),
  },
  card_cvv: { label: "Card CVV", group: "Finance", gen: ({ f }) => f.finance.creditCardCVV() },
  card_expiry: {
    label: "Card expiry (MM/YY)",
    group: "Finance",
    gen: ({ f }) => {
      const d = f.date.future({ years: 4 });
      return `${String(d.getUTCMonth() + 1).padStart(2, "0")}/${String(d.getUTCFullYear()).slice(-2)}`;
    },
  },
  currency_code: { label: "Currency code", group: "Finance", gen: ({ f }) => f.finance.currencyCode() },
  amount: {
    label: "Currency amount",
    group: "Finance",
    gen: ({ f }) => Number(f.finance.amount({ min: 1, max: 5000, dec: 2 })),
  },
  // Internet
  username: { label: "Username", group: "Internet", gen: ({ f }) => f.internet.username() },
  ipv4: { label: "IPv4", group: "Internet", gen: ({ f }) => f.internet.ipv4() },
  ipv6: { label: "IPv6", group: "Internet", gen: ({ f }) => f.internet.ipv6() },
  mac: { label: "MAC address", group: "Internet", gen: ({ f }) => f.internet.mac() },
  url: { label: "URL", group: "Internet", gen: ({ f }) => f.internet.url() },
  domain: { label: "Domain", group: "Internet", gen: ({ f }) => f.internet.domainName() },
  password: {
    label: "Password",
    group: "Internet",
    gen: ({ f }) => f.internet.password({ length: 14 }),
  },
  hex_color: { label: "Hex colour", group: "Internet", gen: ({ f }) => f.color.rgb() },
  // Commerce
  company: { label: "Company", group: "Commerce", gen: ({ f }) => f.company.name() },
  catch_phrase: { label: "Catch phrase", group: "Commerce", gen: ({ f }) => f.company.catchPhrase() },
  product_name: { label: "Product name", group: "Commerce", gen: ({ f }) => f.commerce.productName() },
  price: {
    label: "Product price",
    group: "Commerce",
    gen: ({ f }) => Number(f.commerce.price({ min: 1, max: 1000 })),
  },
  // Misc
  uuid: { label: "UUID", group: "Misc", gen: ({ f }) => f.string.uuid() },
  boolean: { label: "Boolean", group: "Misc", gen: ({ f }) => f.datatype.boolean() },
  integer: {
    label: "Integer (1-100)",
    group: "Misc",
    gen: ({ f }) => f.number.int({ min: 1, max: 100 }),
  },
  sentence: { label: "Lorem sentence", group: "Misc", gen: ({ f }) => f.lorem.sentence() },
  paragraph: { label: "Lorem paragraph", group: "Misc", gen: ({ f }) => f.lorem.paragraph() },
  date: {
    label: "Date (in range)",
    group: "Misc",
    gen: ({ f, o }) => {
      const from = new Date(o.dateFrom || "2020-01-01");
      const to = new Date(o.dateTo || Date.now());
      const [a, b] = from <= to ? [from, to] : [to, from];
      return isoDate(f.date.between({ from: a, to: b }));
    },
  },
} satisfies Record<string, TDef>;

export type TFieldKey = keyof typeof FIELD_DEFS;
export const FIELD_KEYS = Object.keys(FIELD_DEFS) as TFieldKey[];
export const isFieldKey = (k: unknown): k is TFieldKey =>
  typeof k === "string" && k in FIELD_DEFS;

export const FIELDS: { key: TFieldKey; label: string; group: TGroup }[] =
  FIELD_KEYS.map((key) => ({
    key,
    label: (FIELD_DEFS[key] as TDef).label,
    group: (FIELD_DEFS[key] as TDef).group,
  }));

export type TColumn = { name: string; type: TFieldKey };

/** Unique, non-empty column names (a, a_2, a_3 ...). */
export const uniqueColumns = (cols: TColumn[]): TColumn[] => {
  const seen = new Map<string, number>();
  return cols.map((c) => {
    const base = c.name.trim() || c.type;
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return { ...c, name: n === 1 ? base : `${base}_${n}` };
  });
};

export const columnsFromFields = (fields: TFieldKey[]): TColumn[] =>
  fields.map((type) => ({ name: type, type }));

export const countryByCode = (code: CountryCode) =>
  COUNTRIES.find((c) => c.code === code) ?? COUNTRIES[0];

/** Generates rows. Loads the locale (and the phone module only if a phone column exists) on demand. */
export const generateRows = async (
  columns: TColumn[],
  opts: TOptions
): Promise<TRow[]> => {
  const cols = uniqueColumns(columns);
  const country = countryByCode(opts.country);
  const [f, phone] = await Promise.all([
    loadFaker(country.locale),
    cols.some((c) => c.type === "phone")
      ? import("./fake-data-phone")
      : Promise.resolve(null),
  ]);
  if (opts.seed === null) f.seed();
  else f.seed(opts.seed);
  const ctx: TCtx = { f, o: opts, countryName: country.name, phone };
  const count = Math.min(Math.max(Math.floor(opts.count) || 1, 1), MAX_COUNT);
  return Array.from({ length: count }, () => {
    const row: TRow = {};
    for (const c of cols) row[c.name] = (FIELD_DEFS[c.type] as TDef).gen(ctx);
    return row;
  });
};
