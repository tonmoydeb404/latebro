/**
 * Phone number generation. Lazy-loaded (dynamic import) because the
 * libphonenumber "max" metadata is the heaviest part of this tool.
 * Every generated number is checked with isValid() + getType().
 */
import type { Faker } from "@faker-js/faker";
import examples from "libphonenumber-js/examples.mobile.json";
import {
  getExampleNumber,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js/max";

export type TPhoneFormat = "E.164" | "INTERNATIONAL" | "NATIONAL";
export type TPhoneMode = "valid" | "reserved";
export type TPhoneKind = "mobile" | "landline" | "any";
type TKind = "mobile" | "landline";

const NANP_AREA_CODES: Partial<Record<CountryCode, string[]>> = {
  US: ["212", "310", "415", "202", "305", "312", "617", "206"],
  CA: ["416", "647", "604", "514", "613", "403"],
};

const pad = (n: number, len: number) => String(n).padStart(len, "0");
const int = (f: Faker, min: number, max: number) => f.number.int({ min, max });
const digits = (f: Faker, n: number) =>
  n <= 0 ? "" : f.string.numeric({ length: n, allowLeadingZeros: true });
const pick = <T>(f: Faker, list: T[]): T => list[int(f, 0, list.length - 1)];

// ---------- Reserved fictional ranges (regulator-published drama numbers) ----------
// Each entry builds an E.164 number (without "+"). Sources: NANP Administrator,
// Ofcom, ACMA, ARCEP, Bundesnetzagentur, ComReg, PTS.
type TReservedGen = (f: Faker) => string;
const fixed = (prefix: string, tail: number): TReservedGen => (f) =>
  prefix + digits(f, tail);
const range = (prefix: string, min: number, max: number, width: number): TReservedGen => (f) =>
  prefix + pad(int(f, min, max), width);

const UK_LANDLINE_AREAS = ["113", "114", "115", "116", "117", "118", "121", "131", "141", "151", "161"];

const RESERVED: Partial<
  Record<CountryCode, Partial<Record<TKind, TReservedGen[]>>>
> = {
  // 555-0100..0199 (any area code)
  US: {
    mobile: [(f) => `1${pick(f, NANP_AREA_CODES.US!)}55501${pad(int(f, 0, 99), 2)}`],
    landline: [(f) => `1${pick(f, NANP_AREA_CODES.US!)}55501${pad(int(f, 0, 99), 2)}`],
  },
  GB: {
    mobile: [fixed("447700900", 3)],
    landline: [
      fixed("442079460", 3),
      (f) => `44${pick(f, UK_LANDLINE_AREAS)}4960${digits(f, 3)}`,
      fixed("441914980", 3),
      fixed("442920180", 3),
      fixed("441632960", 3),
    ],
  },
  AU: {
    // ACMA: (0x) 5550 xxxx and 7010 xxxx for each state. No open mobile range.
    landline: [
      (f) => `61${pick(f, ["2", "3", "7", "8"])}${pick(f, ["5550", "7010"])}${digits(f, 4)}`,
    ],
  },
  FR: {
    landline: [
      fixed("3319900", 4),
      fixed("3326191", 4),
      fixed("3335301", 4),
      fixed("3346571", 4),
      fixed("3353649", 4),
    ],
    mobile: [fixed("3363998", 4)],
  },
  DE: {
    landline: [
      range("4930" + "23125", 0, 999, 3),
      range("4969" + "90009", 0, 999, 3),
      range("4940" + "66969", 0, 999, 3),
      range("49221" + "4710", 0, 999, 3),
      range("4989" + "99998", 0, 999, 3),
    ],
  },
  IE: {
    landline: [fixed("3532091", 5)],
    mobile: [fixed("353890110", 3)],
  },
  SE: {
    mobile: [range("46701740", 605, 699, 3)],
    landline: [
      range("46313900", 600, 699, 3),
      range("46406280", 400, 499, 3),
      range("46846500", 400, 499, 3),
      range("46980319", 200, 299, 3),
    ],
  },
};

export const RESERVED_COUNTRIES = Object.keys(RESERVED) as CountryCode[];

/** Which kinds ("mobile" / "landline") have a reserved fictional range. */
export const reservedKinds = (country: CountryCode): TKind[] =>
  (Object.keys(RESERVED[country] ?? {}) as TKind[]).filter(
    (k) => RESERVED[country]?.[k]?.length
  );

// ---------- Valid-pattern numbers ----------
type TShape = { prefix: string; len: number };
const shapeCache = new Map<string, TShape[]>();

const typeMatches = (type: string | undefined, kind: TKind) =>
  type === "FIXED_LINE_OR_MOBILE" ||
  (kind === "mobile" ? type === "MOBILE" : type === "FIXED_LINE");

const isOk = (country: CountryCode, national: string, calling: string, kind: TKind) => {
  const p = parsePhoneNumberFromString(`+${calling}${national}`, country);
  return !!p && p.isValid() && typeMatches(p.getType(), kind);
};

/** Small deterministic PRNG so shape discovery never depends on the user's seed. */
const mulberry32 = (a: number) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Finds (prefix, length) pairs that yield valid numbers of the given kind. */
const discoverShapes = (country: CountryCode, kind: TKind): TShape[] => {
  const key = `${country}:${kind}`;
  const hit = shapeCache.get(key);
  if (hit) return hit;
  const example = getExampleNumber(country, examples);
  const shapes: TShape[] = [];
  if (example) {
    const calling = example.countryCallingCode;
    const base = example.nationalNumber.length;
    const nanp = NANP_AREA_CODES[country];
    const rnd = mulberry32(country.charCodeAt(0) * 131 + country.charCodeAt(1));
    const fill = (n: number) =>
      Array.from({ length: n }, () => Math.floor(rnd() * 10)).join("");
    if (nanp) {
      for (const prefix of nanp) shapes.push({ prefix, len: 10 });
    } else {
      const lens = [base, base - 1, base + 1, base - 2, base - 3].filter((l) => l >= 4);
      // "01".."09" cover countries whose national numbers keep a leading 0 (IT).
      const prefixes = [
        ...Array.from({ length: 9 }, (_, i) => `0${i + 1}`),
        ...Array.from({ length: 99 }, (_, i) => String(i + 1)),
      ];
      for (const prefix of prefixes) {
        for (const len of lens) {
          for (let t = 0; t < 3; t++) {
            if (isOk(country, prefix + fill(len - prefix.length), calling, kind)) {
              shapes.push({ prefix, len });
              break;
            }
          }
        }
      }
    }
  }
  shapeCache.set(key, shapes);
  return shapes;
};

const validNumber = (f: Faker, country: CountryCode, kind: TKind): string | null => {
  const example = getExampleNumber(country, examples);
  if (!example) return null;
  const calling = example.countryCallingCode;
  const shapes = discoverShapes(country, kind);
  if (!shapes.length) return null;
  for (let i = 0; i < 200; i++) {
    const s = pick(f, shapes);
    const national = s.prefix + digits(f, s.len - s.prefix.length);
    if (isOk(country, national, calling, kind)) return `+${calling}${national}`;
  }
  return null;
};

/** True when libphonenumber metadata can produce this kind for this country. */
export const kindAvailable = (country: CountryCode, kind: TKind): boolean =>
  discoverShapes(country, kind).length > 0;

const format = (e164: string, fmt: TPhoneFormat, country: CountryCode) => {
  const p = parsePhoneNumberFromString(e164, country);
  return p ? p.format(fmt) : e164;
};

export const generatePhone = (
  f: Faker,
  country: CountryCode,
  fmt: TPhoneFormat,
  mode: TPhoneMode,
  kind: TPhoneKind
): string => {
  const wanted: TKind[] = kind === "any" ? ["mobile", "landline"] : [kind];

  if (mode === "reserved" && RESERVED[country]) {
    const have = reservedKinds(country);
    const usable = wanted.filter((k) => have.includes(k));
    const k = usable.length ? pick(f, usable) : pick(f, have);
    const gen = pick(f, RESERVED[country]![k]!);
    return format("+" + gen(f), fmt, country);
  }

  const usable = wanted.filter((k) => kindAvailable(country, k));
  if (!usable.length) {
    throw new Error(`No ${kind} numbers available for ${country}.`);
  }
  const k = pick(f, usable);
  const e164 = validNumber(f, country, k);
  if (!e164) throw new Error(`Could not build a ${k} number for ${country}.`);
  return format(e164, fmt, country);
};

export const phoneCheck = (value: string, country: CountryCode) => {
  const p = parsePhoneNumberFromString(value, country);
  return { valid: !!p?.isValid(), type: p?.getType() };
};
