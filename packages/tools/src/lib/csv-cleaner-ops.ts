/** Pure table cleaning and merging logic. No DOM or library dependencies. */

export type Table = { columns: string[]; rows: string[][] };
export type SourceTable = Table & { name: string };

export type CaseMode = "upper" | "lower" | "title";
export type LineBreakMode = "keep" | "space" | "unix";

export type CleanOptions = {
  lineBreaks: LineBreakMode;
  trim: boolean;
  collapseSpaces: boolean;
  removeEmptyRows: boolean;
  /** Columns ignored when deciding if a row is empty (e.g. the source file column). */
  emptyIgnore: string[];
  removeEmptyColumns: boolean;
  dedupe: boolean;
  /** Columns used to detect duplicates. Empty = all columns. */
  dedupeKeys: string[];
  dedupeKeep: "first" | "last";
  dropColumns: string[];
  rename: Record<string, string>;
  caseColumns: string[];
  caseMode: CaseMode;
  find: string;
  replaceWith: string;
  useRegex: boolean;
  matchCase: boolean;
  /** Columns for find & replace. Empty = all columns. */
  replaceColumns: string[];
};

export const DEFAULT_OPTIONS: CleanOptions = {
  lineBreaks: "keep",
  trim: false,
  collapseSpaces: false,
  removeEmptyRows: false,
  emptyIgnore: [],
  removeEmptyColumns: false,
  dedupe: false,
  dedupeKeys: [],
  dedupeKeep: "first",
  dropColumns: [],
  rename: {},
  caseColumns: [],
  caseMode: "lower",
  find: "",
  replaceWith: "",
  useRegex: false,
  matchCase: false,
  replaceColumns: [],
};

export type CleanStats = {
  rowsIn: number;
  rowsOut: number;
  colsIn: number;
  colsOut: number;
  lineBreaksFixed: number;
  cellsTrimmed: number;
  cellsCollapsed: number;
  cellsCased: number;
  cellsReplaced: number;
  emptyRowsRemoved: number;
  duplicatesRemoved: number;
  emptyColumnsRemoved: number;
  columnsDropped: number;
  columnsRenamed: number;
};

export type CleanResult = { table: Table; stats: CleanStats; error?: string };

/** Make header names non-empty and unique ("A", "A (2)", ...). */
export const uniqueHeaders = (headers: string[]): string[] => {
  const seen = new Map<string, number>();
  return headers.map((h, i) => {
    const base = h.trim() === "" ? `Column ${i + 1}` : h.trim();
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return n === 1 ? base : `${base} (${n})`;
  });
};

/** Turn raw rows (first row = header) into a Table with rectangular rows. */
export const tableFromRaw = (raw: string[][]): Table => {
  const width = raw.reduce((m, r) => Math.max(m, r.length), 0);
  const head = Array.from({ length: width }, (_, i) => raw[0]?.[i] ?? "");
  const columns = uniqueHeaders(head);
  const rows = raw
    .slice(1)
    .map((r) => Array.from({ length: width }, (_, i) => r[i] ?? ""));
  return { columns, rows };
};

/** Stack tables, aligning columns by header name (union, missing = empty). */
export const mergeTables = (
  files: SourceTable[],
  addSource: boolean,
  sourceName = "Source file"
): Table => {
  const columns: string[] = [];
  const index = new Map<string, number>();
  for (const f of files)
    for (const c of f.columns)
      if (!index.has(c)) {
        index.set(c, columns.length);
        columns.push(c);
      }
  let sourceCol = -1;
  if (addSource) {
    let name = sourceName;
    while (index.has(name)) name += "_";
    sourceCol = columns.length;
    columns.push(name);
  }
  const rows: string[][] = [];
  for (const f of files) {
    const map = f.columns.map((c) => index.get(c) as number);
    for (const r of f.rows) {
      const out = new Array<string>(columns.length).fill("");
      for (let i = 0; i < map.length; i++) out[map[i]] = r[i] ?? "";
      if (sourceCol >= 0) out[sourceCol] = f.name;
      rows.push(out);
    }
  }
  return { columns, rows };
};

const titleCase = (s: string) =>
  s
    .toLowerCase()
    .replace(/(^|[^\p{L}\p{N}'])(\p{L})/gu, (_m, a: string, b: string) => a + b.toUpperCase());

const applyCase = (s: string, mode: CaseMode) =>
  mode === "upper" ? s.toUpperCase() : mode === "lower" ? s.toLowerCase() : titleCase(s);

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const cleanTable = (input: Table, o: CleanOptions): CleanResult => {
  const stats: CleanStats = {
    rowsIn: input.rows.length,
    rowsOut: 0,
    colsIn: input.columns.length,
    colsOut: 0,
    lineBreaksFixed: 0,
    cellsTrimmed: 0,
    cellsCollapsed: 0,
    cellsCased: 0,
    cellsReplaced: 0,
    emptyRowsRemoved: 0,
    duplicatesRemoved: 0,
    emptyColumnsRemoved: 0,
    columnsDropped: 0,
    columnsRenamed: 0,
  };

  let pattern: RegExp | null = null;
  let error: string | undefined;
  if (o.find !== "") {
    try {
      pattern = new RegExp(o.useRegex ? o.find : escapeRegex(o.find), o.matchCase ? "g" : "gi");
    } catch (e) {
      error = `Invalid regular expression: ${(e as Error).message}`;
    }
  }

  const colIdx = (names: string[]) =>
    new Set(names.map((n) => input.columns.indexOf(n)).filter((i) => i >= 0));
  const caseSet = colIdx(o.caseColumns);
  const replaceSet = o.replaceColumns.length ? colIdx(o.replaceColumns) : null;

  // 1. Cell level transforms.
  let rows = input.rows.map((row) =>
    row.map((orig, c) => {
      let v = orig;
      if (o.lineBreaks !== "keep" && /[\r\n]/.test(v)) {
        v = v.replace(/\r\n|\r|\n/g, o.lineBreaks === "space" ? " " : "\n");
        if (v !== orig) stats.lineBreaksFixed++;
      }
      if (o.trim) {
        const t = v.trim();
        if (t !== v) stats.cellsTrimmed++;
        v = t;
      }
      if (o.collapseSpaces) {
        const t = v.replace(/[ \t ]{2,}/g, " ");
        if (t !== v) stats.cellsCollapsed++;
        v = t;
      }
      if (caseSet.has(c)) {
        const t = applyCase(v, o.caseMode);
        if (t !== v) stats.cellsCased++;
        v = t;
      }
      if (pattern && (!replaceSet || replaceSet.has(c))) {
        pattern.lastIndex = 0;
        const t = v.replace(pattern, o.replaceWith);
        if (t !== v) stats.cellsReplaced++;
        v = t;
      }
      return v;
    })
  );

  // 2. Drop chosen columns.
  let columns = input.columns.slice();
  let keep = columns.map((_, i) => i);
  const drop = colIdx(o.dropColumns);
  if (drop.size) {
    keep = keep.filter((i) => !drop.has(i));
    stats.columnsDropped = drop.size;
  }

  // 3. Empty rows (judged on remaining columns).
  if (o.removeEmptyRows) {
    const before = rows.length;
    const ignore = colIdx(o.emptyIgnore);
    const judged = keep.filter((i) => !ignore.has(i));
    rows = rows.filter((r) => judged.some((i) => r[i].trim() !== ""));
    stats.emptyRowsRemoved = before - rows.length;
  }

  // 4. Duplicates.
  if (o.dedupe) {
    const keyCols = o.dedupeKeys.length
      ? [...colIdx(o.dedupeKeys)]
      : keep;
    const keyOf = (r: string[]) => JSON.stringify(keyCols.map((i) => r[i]));
    const before = rows.length;
    if (o.dedupeKeep === "first") {
      const seen = new Set<string>();
      rows = rows.filter((r) => {
        const k = keyOf(r);
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    } else {
      const last = new Map<string, number>();
      rows.forEach((r, i) => last.set(keyOf(r), i));
      rows = rows.filter((r, i) => last.get(keyOf(r)) === i);
    }
    stats.duplicatesRemoved = before - rows.length;
  }

  // 5. Empty columns.
  if (o.removeEmptyColumns) {
    const before = keep.length;
    keep = keep.filter((i) => rows.some((r) => r[i].trim() !== ""));
    stats.emptyColumnsRemoved = before - keep.length;
  }

  // 6. Project and rename.
  const names = keep.map((i) => {
    const renamed = o.rename[columns[i]];
    if (renamed !== undefined && renamed.trim() !== "" && renamed !== columns[i]) {
      stats.columnsRenamed++;
      return renamed;
    }
    return columns[i];
  });
  columns = uniqueHeaders(names);
  rows = rows.map((r) => keep.map((i) => r[i]));

  stats.rowsOut = rows.length;
  stats.colsOut = columns.length;
  return { table: { columns, rows }, stats, error };
};

/** Human readable lines describing what changed. */
export const describeStats = (s: CleanStats): string[] => {
  const out: string[] = [];
  const add = (n: number, text: string) => n > 0 && out.push(`${n.toLocaleString()} ${text}`);
  add(s.lineBreaksFixed, "cells with line breaks normalised");
  add(s.cellsTrimmed, "cells trimmed");
  add(s.cellsCollapsed, "cells with repeated spaces collapsed");
  add(s.cellsCased, "cells changed case");
  add(s.cellsReplaced, "cells changed by find & replace");
  add(s.columnsDropped, "columns dropped");
  add(s.emptyRowsRemoved, "empty rows removed");
  add(s.duplicatesRemoved, "duplicate rows removed");
  add(s.emptyColumnsRemoved, "empty columns removed");
  add(s.columnsRenamed, "columns renamed");
  return out;
};
