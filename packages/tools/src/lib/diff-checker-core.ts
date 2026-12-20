import {
  createTwoFilesPatch,
  diffChars,
  diffArrays,
  diffWords,
  diffWordsWithSpace,
  type ChangeObject,
} from "diff";

export type TDiffMode = "lines" | "words" | "chars";
export type TDiffKind = "same" | "add" | "del";

export type TDiffOptions = {
  mode: TDiffMode;
  ignoreWhitespace: boolean;
  ignoreCase: boolean;
};

/** One line in a line diff. */
export type TDiffLine = {
  kind: TDiffKind;
  oldNo?: number;
  newNo?: number;
  text: string;
};

/** A row of the side-by-side view (either side can be empty). */
export type TSideRow = { left?: TDiffLine; right?: TDiffLine };

/** Inline fragment for word/char diffs. */
export type TDiffSegment = { kind: TDiffKind; text: string };

export type TDiffStats = { added: number; removed: number; unchanged: number; unit: string };

export type TDiffResult =
  | { mode: "lines"; lines: TDiffLine[]; rows: TSideRow[]; stats: TDiffStats }
  | { mode: "words" | "chars"; segments: TDiffSegment[]; stats: TDiffStats };

export const LARGE_INPUT_CHARS = 200_000;

const kindOf = (c: ChangeObject<string>): TDiffKind =>
  c.added ? "add" : c.removed ? "del" : "same";

const splitLines = (value: string): string[] => {
  const parts = value.split("\n");
  if (parts[parts.length - 1] === "") parts.pop();
  return parts;
};

const buildSideRows = (lines: TDiffLine[]): TSideRow[] => {
  const rows: TSideRow[] = [];
  let i = 0;
  while (i < lines.length) {
    if (lines[i].kind === "same") {
      rows.push({ left: lines[i], right: lines[i] });
      i++;
      continue;
    }
    const dels: TDiffLine[] = [];
    const adds: TDiffLine[] = [];
    while (i < lines.length && lines[i].kind !== "same") {
      (lines[i].kind === "del" ? dels : adds).push(lines[i]);
      i++;
    }
    const n = Math.max(dels.length, adds.length);
    for (let k = 0; k < n; k++) rows.push({ left: dels[k], right: adds[k] });
  }
  return rows;
};

export const computeDiff = (
  original: string,
  changed: string,
  o: TDiffOptions
): TDiffResult => {
  if (o.mode === "lines") {
    // Diff line arrays so a custom comparator can ignore case / whitespace.
    const norm = (t: string) => {
      const v = o.ignoreWhitespace ? t.trim() : t.replace(/\r$/, "");
      return o.ignoreCase ? v.toLowerCase() : v;
    };
    const changes = diffArrays(splitLines(original), splitLines(changed), {
      comparator: (x, y) => norm(x) === norm(y),
    });
    const lines: TDiffLine[] = [];
    let oldNo = 1;
    let newNo = 1;
    const stats: TDiffStats = { added: 0, removed: 0, unchanged: 0, unit: "lines" };
    for (const c of changes) {
      const kind: TDiffKind = c.added ? "add" : c.removed ? "del" : "same";
      for (const text of c.value) {
        if (kind === "same") {
          lines.push({ kind, oldNo: oldNo++, newNo: newNo++, text });
          stats.unchanged++;
        } else if (kind === "del") {
          lines.push({ kind, oldNo: oldNo++, text });
          stats.removed++;
        } else {
          lines.push({ kind, newNo: newNo++, text });
          stats.added++;
        }
      }
    }
    return { mode: "lines", lines, rows: buildSideRows(lines), stats };
  }

  const opts = { ignoreCase: o.ignoreCase };
  const changes =
    o.mode === "chars"
      ? diffChars(original, changed, opts)
      : o.ignoreWhitespace
      ? diffWords(original, changed, opts)
      : diffWordsWithSpace(original, changed, opts);
  const unit = o.mode === "chars" ? "chars" : "words";
  const stats: TDiffStats = { added: 0, removed: 0, unchanged: 0, unit };
  const segments: TDiffSegment[] = changes.map((c) => {
    const kind = kindOf(c);
    const size =
      o.mode === "chars" ? c.value.length : (c.value.match(/\S+/g) ?? []).length;
    if (kind === "add") stats.added += size;
    else if (kind === "del") stats.removed += size;
    else stats.unchanged += size;
    return { kind, text: c.value };
  });
  return { mode: o.mode, segments, stats };
};

export const unifiedPatch = (original: string, changed: string, o: TDiffOptions) =>
  createTwoFilesPatch("original", "changed", original, changed, "", "", {
    context: 3,
    ignoreWhitespace: o.ignoreWhitespace,
  });
