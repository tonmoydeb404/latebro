import Papa from "papaparse";
import * as XLSX from "xlsx";
import { Table, tableFromRaw } from "./csv-cleaner-ops";

export const SPREADSHEET_EXT = /\.(xlsx|xlsm|xlsb|xls|ods)$/i;

const parseDelimited = (file: File): Promise<string[][]> =>
  new Promise((resolve, reject) => {
    Papa.parse<string[]>(file, {
      skipEmptyLines: "greedy",
      worker: true,
      complete: (res) => resolve(res.data),
      error: (err: Error) => reject(err),
    });
  });

const friendly = (e: unknown, name: string) => {
  const msg = e instanceof Error ? e.message : String(e);
  if (/password|encrypt/i.test(msg))
    return `${name}: this file is password-protected. Remove the password and try again.`;
  return `${name}: could not read this file (${msg}).`;
};

/** Read a CSV/TSV/Excel file into a Table (first row = header; first sheet). */
export const readTableFile = async (file: File): Promise<Table> => {
  try {
    let raw: string[][];
    if (SPREADSHEET_EXT.test(file.name)) {
      const wb = XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      if (!sheet) throw new Error("no sheets found");
      raw = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, raw: false, defval: "" });
    } else {
      raw = await parseDelimited(file);
    }
    raw = raw.map((r) => r.map((c) => (c == null ? "" : String(c))));
    if (!raw.length) throw new Error("the file is empty");
    return tableFromRaw(raw);
  } catch (e) {
    throw new Error(friendly(e, file.name));
  }
};

export type Delimiter = "," | ";" | "\t" | "|";

export const toCsv = (
  table: Table,
  opts: { delimiter: Delimiter; quoteAll: boolean; bom: boolean }
): string =>
  (opts.bom ? "﻿" : "") +
  Papa.unparse(
    { fields: table.columns, data: table.rows },
    { delimiter: opts.delimiter, quotes: opts.quoteAll, newline: "\r\n" }
  );

export const toXlsxBytes = (table: Table, sheetName = "Sheet1"): ArrayBuffer => {
  const ws = XLSX.utils.aoa_to_sheet([table.columns, ...table.rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31) || "Sheet1");
  return XLSX.write(wb, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
};

/** Trigger a browser download for in-memory data. */
export const downloadBlob = (data: BlobPart, filename: string, type: string) => {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export const baseName = (name: string) => name.replace(/\.[^.]+$/, "");
