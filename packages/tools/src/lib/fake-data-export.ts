import type { TColumn, TRow, TValue } from "./fake-data";

export type TOutputFormat = "text" | "json" | "ndjson" | "csv" | "sql";
export type TSqlDialect = "ansi" | "mysql";

export const OUTPUT_FORMATS: { value: TOutputFormat; label: string; ext: string; mime: string }[] = [
  { value: "text", label: "List", ext: "txt", mime: "text/plain" },
  { value: "json", label: "JSON", ext: "json", mime: "application/json" },
  { value: "ndjson", label: "NDJSON", ext: "ndjson", mime: "application/x-ndjson" },
  { value: "csv", label: "CSV", ext: "csv", mime: "text/csv" },
  { value: "sql", label: "SQL INSERT", ext: "sql", mime: "application/sql" },
];

const csvCell = (v: TValue) => {
  const s = String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const toCsv = (rows: TRow[], columns: string[]) =>
  [columns.map(csvCell).join(","), ...rows.map((r) => columns.map((c) => csvCell(r[c])).join(","))].join("\n");

const quoteIdent = (name: string, d: TSqlDialect) =>
  d === "mysql" ? `\`${name.replace(/`/g, "``")}\`` : `"${name.replace(/"/g, '""')}"`;

/** "schema.table" parts are quoted separately. Empty names fall back to fake_data. */
export const sqlTable = (name: string, d: TSqlDialect) =>
  (name.trim() || "fake_data")
    .split(".")
    .filter(Boolean)
    .map((p) => quoteIdent(p.trim(), d))
    .join(".");

const sqlValue = (v: TValue, d: TSqlDialect) => {
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "NULL";
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  // Standard SQL escapes a quote by doubling it. MySQL also treats backslash as an escape.
  let s = v.replace(/'/g, "''");
  if (d === "mysql") s = s.replace(/\\/g, "\\\\");
  return `'${s}'`;
};

export const toSql = (rows: TRow[], columns: string[], table: string, d: TSqlDialect) => {
  const t = sqlTable(table, d);
  const cols = columns.map((c) => quoteIdent(c, d)).join(", ");
  return rows
    .map((r) => `INSERT INTO ${t} (${cols}) VALUES (${columns.map((c) => sqlValue(r[c], d)).join(", ")});`)
    .join("\n");
};

export const formatRows = (
  rows: TRow[],
  columns: TColumn[],
  format: TOutputFormat,
  sql: { table: string; dialect: TSqlDialect }
): string => {
  if (!rows.length) return "";
  const names = Object.keys(rows[0]);
  switch (format) {
    case "json":
      return JSON.stringify(rows, null, 2);
    case "ndjson":
      return rows.map((r) => JSON.stringify(r)).join("\n");
    case "csv":
      return toCsv(rows, names);
    case "sql":
      return toSql(rows, names, sql.table, sql.dialect);
    default:
      return rows.map((r) => names.map((n) => String(r[n])).join("  |  ")).join("\n");
  }
};
