import { DataTable } from "@workspace/tools/components/data-table";
import { FileDrop } from "@workspace/tools/components/file-drop";
import { FullViewLauncher } from "@workspace/tools/components/full-view-launcher";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { TToolProps } from "@workspace/tools/types/tool";
import Papa from "papaparse";
import { useState } from "react";

type Loaded = { name: string; size: number; rows: string[][] };

const WARN_BYTES = 200 * 1024 * 1024;

export const CSVViewer = ({ mode = "popup" }: TToolProps) => {
  const [data, setData] = useState<Loaded | null>(null);
  const [hasHeader, setHasHeader] = useState(true);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (mode !== "page") {
    return (
      <FullViewLauncher
        toolKey="csv-viewer"
        text="The CSV viewer needs a full page to show your table."
      />
    );
  }

  const load = (file: File) => {
    setError("");
    if (file.size > WARN_BYTES) {
      const ok = window.confirm(
        `This file is ${(file.size / 1048576).toFixed(0)} MB. It may be slow or run out of memory. Continue?`
      );
      if (!ok) return;
    }
    setLoading(true);
    Papa.parse<string[]>(file, {
      skipEmptyLines: true,
      worker: true,
      complete: (res) => {
        setLoading(false);
        if (!res.data.length) {
          setError("No rows found in this file.");
          return;
        }
        setData({ name: file.name, size: file.size, rows: res.data });
        setFilter("");
      },
      error: (err) => {
        setLoading(false);
        setError(err.message);
      },
    });
  };

  if (!data) {
    return (
      <div className="mx-auto h-full max-w-3xl space-y-3">
        <FileDrop
          accept=".csv,.tsv,.txt,text/csv"
          label={loading ? "Reading file..." : "Open a CSV or TSV file"}
          onFile={load}
        />
        {error && <p className="text-sm text-red-500">{error}</p>}
      </div>
    );
  }

  const columnCount = Math.max(...data.rows.slice(0, 1000).map((r) => r.length));
  const first = data.rows[0];
  const columns = hasHeader
    ? Array.from({ length: columnCount }, (_, i) => first[i] ?? "")
    : Array.from({ length: columnCount }, (_, i) => `Column ${i + 1}`);
  const body = hasHeader ? data.rows.slice(1) : data.rows;

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="text-sm">
          <span className="font-medium">{data.name}</span>{" "}
          <span className="text-muted-foreground">
            ({(data.size / 1024).toFixed(1)} KB)
          </span>
        </div>
        <Input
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
        <Button size="sm" variant="outline" onClick={() => setData(null)}>
          Open another file
        </Button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col">
        <DataTable columns={columns} rows={body} filter={filter} />
      </div>
    </div>
  );
};
