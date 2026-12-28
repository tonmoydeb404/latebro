/**
 * Phone number generation driven by libphonenumber-js metadata.
 *
 * Each country carries one regular expression per number type (mobile, fixed
 * line, toll free ...). We sample a national number straight from that
 * expression, then confirm it with isValid() and getType(), so the numbers
 * match the real numbering plan instead of being random digits.
 */
import metadataJson from "libphonenumber-js/metadata.max.json"
import {
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js/max"

import { operatorOf, operatorsFor } from "./phone-operators"

export type PhoneTypeKey =
  | "any"
  | "mobile"
  | "fixed_line"
  | "fixed_line_or_mobile"
  | "toll_free"
  | "premium_rate"
  | "shared_cost"
  | "voip"
  | "personal_number"
  | "uan"
  | "pager"
  | "voicemail"

export type PhoneFormat = "e164" | "international" | "national" | "compact"

export const FORMATS: { value: PhoneFormat; label: string; sample: string }[] =
  [
    { value: "e164", label: "E.164", sample: "+14155550132" },
    {
      value: "international",
      label: "International",
      sample: "+1 415 555 0132",
    },
    { value: "national", label: "National", sample: "(415) 555-0132" },
    { value: "compact", label: "Compact digits", sample: "4155550132" },
  ]

export const TYPE_LABELS: Record<PhoneTypeKey, string> = {
  any: "Any type",
  mobile: "Mobile",
  fixed_line: "Fixed line",
  fixed_line_or_mobile: "Fixed line or mobile",
  toll_free: "Toll free",
  premium_rate: "Premium rate",
  shared_cost: "Shared cost",
  voip: "VoIP",
  personal_number: "Personal number",
  uan: "Universal access (UAN)",
  pager: "Pager",
  voicemail: "Voicemail",
}

/** Where each type lives in the metadata `types` array. */
const TYPE_INDEX: Record<
  Exclude<PhoneTypeKey, "any" | "fixed_line_or_mobile">,
  number
> = {
  fixed_line: 0,
  mobile: 1,
  toll_free: 2,
  premium_rate: 3,
  personal_number: 4,
  voicemail: 5,
  uan: 6,
  pager: 7,
  voip: 8,
  shared_cost: 9,
}

/** libphonenumber getType() result for each key we may ask for. */
const ACCEPTED: Record<Exclude<PhoneTypeKey, "any">, string[]> = {
  mobile: ["MOBILE", "FIXED_LINE_OR_MOBILE"],
  fixed_line: ["FIXED_LINE", "FIXED_LINE_OR_MOBILE"],
  fixed_line_or_mobile: ["FIXED_LINE_OR_MOBILE", "FIXED_LINE", "MOBILE"],
  toll_free: ["TOLL_FREE"],
  premium_rate: ["PREMIUM_RATE"],
  shared_cost: ["SHARED_COST"],
  voip: ["VOIP"],
  personal_number: ["PERSONAL_NUMBER"],
  uan: ["UAN"],
  pager: ["PAGER"],
  voicemail: ["VOICEMAIL"],
}

export const LIBPHONE_TYPE_LABELS: Record<string, string> = {
  MOBILE: "Mobile",
  FIXED_LINE: "Fixed line",
  FIXED_LINE_OR_MOBILE: "Fixed line or mobile",
  TOLL_FREE: "Toll free",
  PREMIUM_RATE: "Premium rate",
  SHARED_COST: "Shared cost",
  VOIP: "VoIP",
  PERSONAL_NUMBER: "Personal number",
  UAN: "UAN",
  PAGER: "Pager",
  VOICEMAIL: "Voicemail",
}

// ---------- Regular expression sampler ----------
// libphonenumber patterns only use digits, classes, groups, | and quantifiers.

type Sampler = () => string

const rnd = (min: number, max: number) =>
  min + Math.floor(Math.random() * (max - min + 1))
const DIGITS = "0123456789".split("")

function compilePattern(src: string): Sampler {
  let i = 0

  const parseClass = (): Sampler => {
    i++ // [
    let negate = false
    if (src[i] === "^") {
      negate = true
      i++
    }
    const set = new Set<string>()
    while (i < src.length && src[i] !== "]") {
      let ch = src[i++]
      if (ch === "\\") {
        const esc = src[i++]
        if (esc === "d") {
          DIGITS.forEach((d) => set.add(d))
          continue
        }
        ch = esc
      }
      if (src[i] === "-" && src[i + 1] !== "]") {
        i++
        let end = src[i++]
        if (end === "\\") end = src[i++]
        for (let c = ch.charCodeAt(0); c <= end.charCodeAt(0); c++)
          set.add(String.fromCharCode(c))
      } else set.add(ch)
    }
    i++ // ]
    const pool = negate ? DIGITS.filter((d) => !set.has(d)) : Array.from(set)
    return () => pool[rnd(0, pool.length - 1)] ?? ""
  }

  const parseAtom = (): Sampler => {
    const ch = src[i]
    if (ch === "(") {
      i++
      let lookahead = false
      if (src[i] === "?") {
        lookahead = src[i + 1] === "=" || src[i + 1] === "!"
        i += 2 // "?:" / "?=" / "?!"
      }
      const inner = parseAlt()
      i++ // )
      return lookahead ? () => "" : inner
    }
    if (ch === "[") return parseClass()
    if (ch === "\\") {
      const esc = src[i + 1]
      i += 2
      return esc === "d" ? () => DIGITS[rnd(0, 9)] : () => esc
    }
    if (ch === ".") {
      i++
      return () => DIGITS[rnd(0, 9)]
    }
    i++
    return () => ch
  }

  const parseQuantifier = (): [number, number] => {
    const ch = src[i]
    let range: [number, number] = [1, 1]
    if (ch === "?") {
      i++
      range = [0, 1]
    } else if (ch === "*") {
      i++
      range = [0, 3]
    } else if (ch === "+") {
      i++
      range = [1, 4]
    } else if (ch === "{") {
      const end = src.indexOf("}", i)
      const [a, b] = src.slice(i + 1, end).split(",")
      i = end + 1
      const min = Number(a)
      range = [min, b === undefined ? min : b === "" ? min + 3 : Number(b)]
    }
    if (src[i] === "?") i++ // lazy modifier
    return range
  }

  const parseSeq = (): Sampler => {
    const parts: { atom: Sampler; min: number; max: number }[] = []
    while (i < src.length && src[i] !== "|" && src[i] !== ")") {
      const atom = parseAtom()
      const [min, max] = parseQuantifier()
      parts.push({ atom, min, max })
    }
    return () => {
      let out = ""
      for (const p of parts) {
        const n = rnd(p.min, p.max)
        for (let k = 0; k < n; k++) out += p.atom()
      }
      return out
    }
  }

  function parseAlt(): Sampler {
    const branches = [parseSeq()]
    while (src[i] === "|") {
      i++
      branches.push(parseSeq())
    }
    return branches.length === 1
      ? branches[0]
      : () => branches[rnd(0, branches.length - 1)]()
  }

  return parseAlt()
}

// ---------- Per country data ----------

type Meta = { callingCode: string; patterns: Map<PhoneTypeKey, string> }

const countries = metadataJson.countries as unknown as Record<string, unknown[]>

const metaCache = new Map<CountryCode, Meta>()

function metaFor(country: CountryCode): Meta {
  const hit = metaCache.get(country)
  if (hit) return hit
  const entry = countries[country]
  const patterns = new Map<PhoneTypeKey, string>()
  const types = (entry?.[11] ?? []) as (string[] | 0)[]
  const get = (idx: number) => {
    const t = types[idx]
    return Array.isArray(t) && typeof t[0] === "string" ? t[0] : ""
  }
  const fixed = get(TYPE_INDEX.fixed_line)
  const mobileEntry = types[TYPE_INDEX.mobile]
  // An empty mobile pattern means "same as fixed line" (for example the US).
  const sharedPattern = Array.isArray(mobileEntry) && mobileEntry[0] === ""
  for (const [key, idx] of Object.entries(TYPE_INDEX) as [
    keyof typeof TYPE_INDEX,
    number,
  ][]) {
    // Shared pattern: both mobile and fixed line draw from the fixed line one.
    const p = sharedPattern && key === "mobile" ? fixed : get(idx)
    if (p) patterns.set(key, p)
  }
  const meta = { callingCode: getCountryCallingCode(country), patterns }
  metaCache.set(country, meta)
  return meta
}

const samplers = new Map<string, Sampler>()
function samplerFor(country: CountryCode, key: PhoneTypeKey): Sampler | null {
  const id = `${country}:${key}`
  const hit = samplers.get(id)
  if (hit) return hit
  const pattern = metaFor(country).patterns.get(key)
  if (!pattern) return null
  const s = compilePattern(pattern)
  samplers.set(id, s)
  return s
}

/** One valid E.164 number of the given type, or null if none could be built. */
function tryOne(
  country: CountryCode,
  key: Exclude<PhoneTypeKey, "any">,
  prefixes?: string[]
): string | null {
  const sample = samplerFor(country, key)
  if (!sample) return null
  const { callingCode } = metaFor(country)
  for (let attempt = 0; attempt < 300; attempt++) {
    let national = sample()
    if (prefixes?.length) {
      // Keep the sampled length, swap the leading digits for the operator's.
      const prefix = prefixes[rnd(0, prefixes.length - 1)]
      if (national.length <= prefix.length) continue
      let rest = ""
      for (let k = prefix.length; k < national.length; k++)
        rest += DIGITS[rnd(0, 9)]
      national = prefix + rest
    }
    const parsed = parsePhoneNumberFromString(`+${callingCode}${national}`)
    if (!parsed || !parsed.isValid()) continue
    if (parsed.country && parsed.country !== country) continue
    const type = parsed.getType()
    if (!type || !ACCEPTED[key].includes(type)) continue
    return parsed.number
  }
  return null
}

const availableCache = new Map<CountryCode, Exclude<PhoneTypeKey, "any">[]>()

/** Types this country can produce, verified by actually generating one. */
export function availableTypes(country: CountryCode) {
  const hit = availableCache.get(country)
  if (hit) return hit
  const order: Exclude<PhoneTypeKey, "any">[] = [
    "mobile",
    "fixed_line",
    "fixed_line_or_mobile",
    "toll_free",
    "premium_rate",
    "shared_cost",
    "voip",
    "personal_number",
    "uan",
    "pager",
    "voicemail",
  ]
  const list = order.filter(
    (k) => metaFor(country).patterns.has(k) && tryOne(country, k) !== null
  )
  availableCache.set(country, list)
  return list
}

// ---------- Public API ----------

export type CountryOption = {
  code: CountryCode
  name: string
  dial: string
}

let countryList: CountryOption[] | null = null
export function listCountries(): CountryOption[] {
  if (countryList) return countryList
  const names = new Intl.DisplayNames(["en"], { type: "region" })
  countryList = getCountries()
    .filter((code) => metaFor(code).patterns.size > 0)
    .map((code) => ({
      code,
      name: names.of(code) ?? code,
      dial: getCountryCallingCode(code),
    }))
    .sort((a, b) => a.name.localeCompare(b.name))
  return countryList
}

export function formatNumber(e164: string, format: PhoneFormat): string {
  const p = parsePhoneNumberFromString(e164)
  if (!p) return e164
  switch (format) {
    case "international":
      return p.formatInternational()
    case "national":
      return p.formatNational()
    case "compact":
      return p.formatNational().replace(/\D/g, "")
    default:
      return p.number
  }
}

export type PhoneRow = {
  e164: string
  display: string
  country: CountryCode
  countryName: string
  dial: string
  type: string
  /** Mobile operator, for countries with operator data. */
  operator: string
  valid: boolean
}

/** Re-checks a number with libphonenumber, the same way a form would. */
export function describe(
  e164: string,
  country: CountryCode,
  format: PhoneFormat
): PhoneRow {
  const parsed = parsePhoneNumberFromString(e164)
  const names = new Intl.DisplayNames(["en"], { type: "region" })
  const type = parsed?.getType()
  return {
    e164,
    display: formatNumber(e164, format),
    country,
    countryName: names.of(country) ?? country,
    dial: getCountryCallingCode(country),
    type: type ? (LIBPHONE_TYPE_LABELS[type] ?? type) : "Unknown",
    operator:
      parsed && (type === "MOBILE" || type === "FIXED_LINE_OR_MOBILE")
        ? (operatorOf(country, parsed.nationalNumber)?.name ?? "")
        : "",
    valid: !!parsed?.isValid(),
  }
}

export type GenerateResult = { numbers: string[]; shortfall: boolean }

/** E.164 numbers drawn from the real numbering plan of `country`. */
export function generateNumbers(
  country: CountryCode,
  type: PhoneTypeKey,
  count: number,
  unique: boolean,
  operatorId = "any"
): GenerateResult {
  const operator = operatorsFor(country).find((o) => o.id === operatorId)
  // An operator only makes sense for mobile numbers.
  const kinds: Exclude<PhoneTypeKey, "any">[] = operator
    ? ["mobile"]
    : type === "any"
      ? availableTypes(country)
      : [type]
  const out: string[] = []
  const seen = new Set<string>()
  if (!kinds.length) return { numbers: out, shortfall: count > 0 }
  let misses = 0
  while (out.length < count && misses < 200) {
    const kind = kinds[rnd(0, kinds.length - 1)]
    const n = tryOne(country, kind, operator?.prefixes)
    if (!n || (unique && seen.has(n))) {
      misses++
      continue
    }
    seen.add(n)
    out.push(n)
  }
  return { numbers: out, shortfall: out.length < count }
}
