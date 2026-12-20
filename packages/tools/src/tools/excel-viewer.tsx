import { DataTable } from "@workspace/tools/components/data-table";
import { FileDrop } from "@workspace/tools/components/file-drop";
import { FullViewLauncher } from "@workspace/tools/components/full-view-launcher";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { baseName, downloadBlob, XLSX_MIME } from "@workspace/tools/lib/csv-cleaner-io";
import { TToolProps } from "@workspace/tools/types/tool";
import Papa from "papaparse";
import { useMemo, useState } from "react";
import * as XLSX from "xlsx";

const WARN_BYTES = 50 * 1024 * 1024;
const TEXT_EXT = /\.(csv|tsv|txt)$/i;

type Loaded = { name: string; size: number; wb: XLSX.WorkBook };

const readError = (e: unknown, name: string) => {
  const msg = e instanceof Error ? e.message : String(e);
  if (/password|encrypt/i.test(msg))
    return `${name} is password-protected. Remove the password in Excel and open it again.`;
  return `Could not read ${name}. The file may be corrupt or in an unsupported format (${msg}).`;
};

const sheetRows = (wb: XLSX.WorkBook, sheetName: string): string[][] => {
  const sheet = wb.Sheets[sheetName];
  if (!sheet) return [];
  const raw = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    raw: false,
    defval: "",
  });
  return raw.map((r) => r.map((c) => (c == null ? "" : String(c))));
};

const ExcelPage = () => {
  const [data, setData] = useState<Loaded | null>(null);
  const [active, setActive] = useState("");
  const [hasHeader, setHasHeader] = useState(true);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  const rows = useMemo(
    () => (data && active ? sheetRows(data.wb, active) : []),
    [data, active]
  );

  const load = async (file: File) => {
    setError("");
    setStatus("");
    if (file.size > WARN_BYTES) {
      const ok = window.confirm(
        `This file is ${(file.size / 1048576).toFixed(0)} MB. It may be slow or run out of memory. Continue?`
      );
      if (!ok) return;
    }
    setLoading(true);
    // Let the "Reading file..." state paint before the heavy parse.
    await new Promise((r) => setTimeout(r, 30));
    try {
      const wb = TEXT_EXT.test(file.name)
        ? XLSX.read(await file.text(), { type: "string", cellDates: true })
        : XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true });
      if (!wb.SheetNames.length) throw new Error("the workbook has no sheets");
      setData({ name: file.name, size: file.size, wb });
      setActive(wb.SheetNames[0]);
      setFilter("");
    } catch (e) {
      setError(readError(e, file.name));
    } finally {
      setLoading(false);
    }
  };

  if (!data) {
    return (
      <div className="mx-auto h-full max-w-3xl space-y-3">
        <FileDrop
          accept=".xlsx,.xlsm,.xls,.xlsb,.ods,.csv,.tsv"
          label={loading ? "Reading file..." : "Open an Excel, ODS or CSV file"}
          onFile={load}
        />
        {error && <p className="text-sm text-red-500">{error}</p>}
      </div>
    );
  }

  const columnCount = rows.reduce((m, r) => Math.max(m, r.length), 0);
  const first = rows[0] ?? [];
  const columns = Array.from({ length: columnCount }, (_, i) =>
    hasHeader ? first[i] ?? "" : `Column ${i + 1}`
  );
  const body = (hasHeader ? rows.slice(1) : rows).map((r) =>
    Array.from({ length: columnCount }, (_, i) => r[i] ?? "")
  );
  const isEmpty = rows.length === 0 || columnCount === 0;

  const exportCsv = () => {
    downloadBlob(Papa.unparse(rows), `${baseName(data.name)}-${active}.csv`, "text/csv;charset=utf-8");
    setStatus(`Exported "${active}" as CSV.`);
  };
  const exportXlsx = () => {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), active.slice(0, 31) || "Sheet1");
    const bytes = XLSX.write(wb, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
    downloadBlob(bytes, `${baseName(data.name)}-${active}.xlsx`, XLSX_MIME);
    setStatus(`Exported "${active}" as XLSX.`);
  };

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="text-sm">
          <span className="font-medium">{data.name}</span>{" "}
          <span className="text-muted-foreground">({(data.size / 1024).toFixed(1)} KB)</span>
        </div>
        <Input
          aria-label="Search all cells"
          placeholder="Search all cells..."
          className="max-w-xs"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <label className="flex items-center gap-1.5 text-sm">
          <input
            type="checkbox"
            checked={hasHeader}
            onChange={(e) => setHasHeader(e.target.checked)}
          />
          First row is header
        </label>
        <Button size="sm" variant="outline" onClick={exportCsv} disabled={isEmpty}>
          Export sheet as CSV
        </Button>
        <Button size="sm" variant="outline" onClick={exportXlsx} disabled={isEmpty}>
          Export sheet as XLSX
        </Button>
        <Button size="sm" variant="outline" onClick={() => setData(null)}>
          Open another file
        </Button>
        {status && (
          <span role="status" className="text-xs text-green-600">
            {status}
          </span>
        )}
      </div>

      <div role="tablist" aria-label="Sheets" className="flex gap-1 overflow-x-auto border-b">
        {data.wb.SheetNames.map((n) => (
          <button
            key={n}
            role="tab"
            aria-selected={n === active}
            onClick={() => {
              setActive(n);
              setFilter("");
            }}
            className={`shrink-0 border-b-2 px-3 py-1.5 text-sm ${
              n === active
                ? "border-primary font-medium"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {n}
          </button>
        ))}
      </div>

      <div className="text-xs text-muted-foreground">
        Sheet "{active}": {rows.length.toLocaleString()} rows, {columnCount} columns. Values are
        shown as formatted in the file.
      </div>

      <div className="flex min-h-0 flex-1 flex-col">
        {isEmpty ? (
          <p className="text-sm text-muted-foreground">This sheet is empty.</p>
        ) : (
          <DataTable key={active} columns={columns} rows={body} filter={filter} />
        )}
      </div>
    </div>
  );
};

export const ExcelViewer = ({ mode = "popup" }: TToolProps) => {
  if (mode !== "page") {
    return (
      <FullViewLauncher
        toolKey="excel-viewer"
        text="The Excel viewer needs a full page to show your spreadsheet."
      />
    );
  }
  return <ExcelPage />;
};
