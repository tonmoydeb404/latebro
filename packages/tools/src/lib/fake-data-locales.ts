import type { Faker } from "@faker-js/faker";
import type { CountryCode } from "libphonenumber-js";

export type TCountry = { code: CountryCode; name: string; locale: string };

/** Each locale is its own lazy chunk (bundled locally, loaded on demand, works offline). */
const LOADERS: Record<string, () => Promise<{ faker: Faker }>> = {
  ar: () => import("@faker-js/faker/locale/ar"),
  bn_BD: () => import("@faker-js/faker/locale/bn_BD"),
  cs_CZ: () => import("@faker-js/faker/locale/cs_CZ"),
  da: () => import("@faker-js/faker/locale/da"),
  de: () => import("@faker-js/faker/locale/de"),
  de_AT: () => import("@faker-js/faker/locale/de_AT"),
  de_CH: () => import("@faker-js/faker/locale/de_CH"),
  el: () => import("@faker-js/faker/locale/el"),
  en_AU: () => import("@faker-js/faker/locale/en_AU"),
  en_CA: () => import("@faker-js/faker/locale/en_CA"),
  en_GB: () => import("@faker-js/faker/locale/en_GB"),
  en_GH: () => import("@faker-js/faker/locale/en_GH"),
  en_HK: () => import("@faker-js/faker/locale/en_HK"),
  en_IE: () => import("@faker-js/faker/locale/en_IE"),
  en_IN: () => import("@faker-js/faker/locale/en_IN"),
  en_NG: () => import("@faker-js/faker/locale/en_NG"),
  en_NP: () => import("@faker-js/faker/locale/en_NP"),
  en_US: () => import("@faker-js/faker/locale/en_US"),
  en_ZA: () => import("@faker-js/faker/locale/en_ZA"),
  es: () => import("@faker-js/faker/locale/es"),
  es_MX: () => import("@faker-js/faker/locale/es_MX"),
  fi: () => import("@faker-js/faker/locale/fi"),
  fr: () => import("@faker-js/faker/locale/fr"),
  he: () => import("@faker-js/faker/locale/he"),
  hu: () => import("@faker-js/faker/locale/hu"),
  id_ID: () => import("@faker-js/faker/locale/id_ID"),
  it: () => import("@faker-js/faker/locale/it"),
  ja: () => import("@faker-js/faker/locale/ja"),
  ko: () => import("@faker-js/faker/locale/ko"),
  nb_NO: () => import("@faker-js/faker/locale/nb_NO"),
  nl: () => import("@faker-js/faker/locale/nl"),
  nl_BE: () => import("@faker-js/faker/locale/nl_BE"),
  pl: () => import("@faker-js/faker/locale/pl"),
  pt_BR: () => import("@faker-js/faker/locale/pt_BR"),
  pt_PT: () => import("@faker-js/faker/locale/pt_PT"),
  ro: () => import("@faker-js/faker/locale/ro"),
  ru: () => import("@faker-js/faker/locale/ru"),
  sv: () => import("@faker-js/faker/locale/sv"),
  th: () => import("@faker-js/faker/locale/th"),
  tr: () => import("@faker-js/faker/locale/tr"),
  uk: () => import("@faker-js/faker/locale/uk"),
  ur: () => import("@faker-js/faker/locale/ur"),
  vi: () => import("@faker-js/faker/locale/vi"),
  zh_CN: () => import("@faker-js/faker/locale/zh_CN"),
  zh_TW: () => import("@faker-js/faker/locale/zh_TW"),
};

export const COUNTRIES: TCountry[] = [
  { code: "US", name: "United States", locale: "en_US" },
  { code: "GB", name: "United Kingdom", locale: "en_GB" },
  { code: "CA", name: "Canada", locale: "en_CA" },
  { code: "AU", name: "Australia", locale: "en_AU" },
  { code: "IE", name: "Ireland", locale: "en_IE" },
  { code: "IN", name: "India", locale: "en_IN" },
  { code: "BD", name: "Bangladesh", locale: "bn_BD" },
  { code: "NG", name: "Nigeria", locale: "en_NG" },
  { code: "ZA", name: "South Africa", locale: "en_ZA" },
  { code: "DE", name: "Germany", locale: "de" },
  { code: "FR", name: "France", locale: "fr" },
  { code: "IT", name: "Italy", locale: "it" },
  { code: "ES", name: "Spain", locale: "es" },
  { code: "NL", name: "Netherlands", locale: "nl" },
  { code: "BR", name: "Brazil", locale: "pt_BR" },
  { code: "JP", name: "Japan", locale: "ja" },
  { code: "MX", name: "Mexico", locale: "es_MX" },
  { code: "PT", name: "Portugal", locale: "pt_PT" },
  { code: "PL", name: "Poland", locale: "pl" },
  { code: "SE", name: "Sweden", locale: "sv" },
  { code: "TR", name: "Turkey", locale: "tr" },
  { code: "RU", name: "Russia", locale: "ru" },
  { code: "CN", name: "China", locale: "zh_CN" },
  { code: "KR", name: "South Korea", locale: "ko" },
  { code: "SA", name: "Saudi Arabia", locale: "ar" },
  { code: "AE", name: "United Arab Emirates", locale: "ar" },
  { code: "EG", name: "Egypt", locale: "ar" },
  { code: "PK", name: "Pakistan", locale: "ur" },
  { code: "ID", name: "Indonesia", locale: "id_ID" },
  { code: "VN", name: "Vietnam", locale: "vi" },
  { code: "TH", name: "Thailand", locale: "th" },
  { code: "AT", name: "Austria", locale: "de_AT" },
  { code: "CH", name: "Switzerland", locale: "de_CH" },
  { code: "BE", name: "Belgium", locale: "nl_BE" },
  { code: "DK", name: "Denmark", locale: "da" },
  { code: "NO", name: "Norway", locale: "nb_NO" },
  { code: "FI", name: "Finland", locale: "fi" },
  { code: "CZ", name: "Czechia", locale: "cs_CZ" },
  { code: "GR", name: "Greece", locale: "el" },
  { code: "HU", name: "Hungary", locale: "hu" },
  { code: "RO", name: "Romania", locale: "ro" },
  { code: "UA", name: "Ukraine", locale: "uk" },
  { code: "IL", name: "Israel", locale: "he" },
  { code: "TW", name: "Taiwan", locale: "zh_TW" },
  { code: "HK", name: "Hong Kong", locale: "en_HK" },
  { code: "GH", name: "Ghana", locale: "en_GH" },
  { code: "NP", name: "Nepal", locale: "en_NP" },
];

const cache = new Map<string, Faker>();

/** Faker instance for a locale (en and base fallbacks are built in). Cached. */
export const loadFaker = async (locale: string): Promise<Faker> => {
  const hit = cache.get(locale);
  if (hit) return hit;
  const load = LOADERS[locale];
  if (!load) throw new Error(`Unknown locale ${locale}`);
  const { faker } = await load();
  cache.set(locale, faker);
  return faker;
};
