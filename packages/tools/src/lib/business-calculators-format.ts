export const CURRENCIES = [
  "USD", "EUR", "GBP", "CAD", "AUD", "NZD", "CHF", "SEK", "NOK", "DKK",
  "PLN", "CZK", "HUF", "RON", "BGN", "TRY", "INR", "BDT", "PKR", "LKR",
  "NPR", "IDR", "MYR", "SGD", "THB", "VND", "PHP", "JPY", "KRW", "CNY",
  "HKD", "TWD", "AED", "SAR", "ILS", "EGP", "ZAR", "NGN", "KES", "GHS",
  "BRL", "MXN", "ARS", "CLP", "COP", "PEN", "UAH", "RUB",
] as const;

export type TCurrency = (typeof CURRENCIES)[number];

/** Number of minor-unit digits for a currency (JPY 0, USD 2, KWD 3). */
export const currencyDigits = (currency: string): number => {
  try {
    return (
      new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions()
        .maximumFractionDigits ?? 2
    );
  } catch {
    return 2;
  }
};

/** Rounds to the currency's minor unit (half away from zero, float-safe). */
export const roundMoney = (n: number, currency: string): number => {
  const d = currencyDigits(currency);
  const f = 10 ** d;
  const r = Math.round((Math.abs(n) + Number.EPSILON) * f) / f;
  return n < 0 ? -r : r;
};

export const formatMoney = (n: number, currency: string): string => {
  if (!Number.isFinite(n)) return "n/a";
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(n);
  } catch {
    return n.toFixed(2);
  }
};

export const formatNumber = (n: number, digits = 2): string =>
  Number.isFinite(n)
    ? new Intl.NumberFormat(undefined, { maximumFractionDigits: digits }).format(n)
    : "n/a";

export const formatPct = (n: number, digits = 2): string =>
  Number.isFinite(n) ? `${formatNumber(n, digits)}%` : "n/a";

export const downloadBlob = (data: Blob, fileName: string) => {
  const url = URL.createObjectURL(data);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
