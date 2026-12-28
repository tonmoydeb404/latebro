/**
 * Mobile operators (the "SIM") per country, as national-number prefixes
 * (no trunk 0). libphonenumber has no carrier data, so this is hand-curated
 * from the public allocations.
 *
 * Caveat: where number portability exists (most countries) a number with an
 * operator's prefix may now live on another network. The prefix says who was
 * first allocated the block, which is what forms and validators look at.
 */
import type { CountryCode } from "libphonenumber-js/max"

export type Operator = { id: string; name: string; prefixes: string[] }

export const OPERATORS: Partial<Record<CountryCode, Operator[]>> = {
  BD: [
    { id: "gp", name: "Grameenphone", prefixes: ["17", "13"] },
    { id: "robi", name: "Robi", prefixes: ["18"] },
    { id: "bl", name: "Banglalink", prefixes: ["19", "14"] },
    { id: "airtel", name: "Airtel (Robi)", prefixes: ["16"] },
    { id: "teletalk", name: "Teletalk", prefixes: ["15"] },
  ],
  PK: [
    { id: "jazz", name: "Jazz", prefixes: ["30", "32"] },
    { id: "zong", name: "Zong", prefixes: ["31"] },
    { id: "ufone", name: "Ufone", prefixes: ["33"] },
    { id: "telenor", name: "Telenor", prefixes: ["34"] },
  ],
  NP: [
    {
      id: "ntc",
      name: "Nepal Telecom",
      prefixes: ["984", "985", "986", "974", "975", "976"],
    },
    { id: "ncell", name: "Ncell", prefixes: ["980", "981", "982", "970"] },
  ],
  LK: [
    { id: "dialog", name: "Dialog", prefixes: ["77", "76"] },
    { id: "mobitel", name: "Mobitel", prefixes: ["71", "70"] },
    { id: "airtel", name: "Airtel", prefixes: ["75"] },
    { id: "hutch", name: "Hutch", prefixes: ["78"] },
  ],
  ID: [
    {
      id: "telkomsel",
      name: "Telkomsel",
      prefixes: ["811", "812", "813", "821", "822", "851", "852", "853"],
    },
    {
      id: "indosat",
      name: "Indosat",
      prefixes: ["814", "815", "816", "855", "856", "857", "858"],
    },
    {
      id: "xl",
      name: "XL Axiata",
      prefixes: ["817", "818", "819", "859", "877", "878"],
    },
    { id: "tri", name: "Tri", prefixes: ["895", "896", "897", "898", "899"] },
    {
      id: "smartfren",
      name: "Smartfren",
      prefixes: ["881", "882", "883", "884", "885", "886", "887", "888", "889"],
    },
  ],
  VN: [
    {
      id: "viettel",
      name: "Viettel",
      prefixes: [
        "96",
        "97",
        "98",
        "86",
        "32",
        "33",
        "34",
        "35",
        "36",
        "37",
        "38",
        "39",
      ],
    },
    {
      id: "vinaphone",
      name: "VinaPhone",
      prefixes: ["91", "94", "88", "81", "82", "83", "84", "85"],
    },
    {
      id: "mobifone",
      name: "MobiFone",
      prefixes: ["90", "93", "89", "70", "76", "77", "78", "79"],
    },
  ],
  NG: [
    {
      id: "mtn",
      name: "MTN",
      prefixes: [
        "803",
        "806",
        "810",
        "813",
        "814",
        "816",
        "703",
        "706",
        "903",
        "906",
      ],
    },
    {
      id: "glo",
      name: "Glo",
      prefixes: ["805", "807", "811", "815", "705", "905"],
    },
    {
      id: "airtel",
      name: "Airtel",
      prefixes: ["802", "808", "812", "701", "708", "902", "901", "907"],
    },
    {
      id: "9mobile",
      name: "9mobile",
      prefixes: ["809", "817", "818", "908", "909"],
    },
  ],
  KE: [
    {
      id: "safaricom",
      name: "Safaricom",
      prefixes: ["70", "71", "72", "74", "79"],
    },
    { id: "airtel", name: "Airtel", prefixes: ["73", "78"] },
  ],
  ZA: [
    { id: "vodacom", name: "Vodacom", prefixes: ["82", "72", "76", "71"] },
    { id: "mtn", name: "MTN", prefixes: ["83", "73", "78"] },
    { id: "cellc", name: "Cell C", prefixes: ["84", "74"] },
    { id: "telkom", name: "Telkom", prefixes: ["81"] },
  ],
  EG: [
    { id: "vodafone", name: "Vodafone", prefixes: ["10"] },
    { id: "etisalat", name: "Etisalat", prefixes: ["11"] },
    { id: "orange", name: "Orange", prefixes: ["12"] },
    { id: "we", name: "WE", prefixes: ["15"] },
  ],
  SA: [
    { id: "stc", name: "STC", prefixes: ["50", "53", "55"] },
    { id: "mobily", name: "Mobily", prefixes: ["54", "56"] },
    { id: "zain", name: "Zain", prefixes: ["58", "59"] },
  ],
  AE: [
    { id: "etisalat", name: "Etisalat", prefixes: ["50", "54", "56"] },
    { id: "du", name: "du", prefixes: ["52", "55", "58"] },
  ],
  TR: [
    { id: "turkcell", name: "Turkcell", prefixes: ["53"] },
    { id: "vodafone", name: "Vodafone", prefixes: ["54"] },
    { id: "turktelekom", name: "Türk Telekom", prefixes: ["55"] },
  ],
}

export const operatorsFor = (country: CountryCode): Operator[] =>
  OPERATORS[country] ?? []

/** Operator whose prefix starts this national number, if the country has any. */
export function operatorOf(
  country: CountryCode,
  national: string
): Operator | undefined {
  return operatorsFor(country).find((o) =>
    o.prefixes.some((p) => national.startsWith(p))
  )
}
