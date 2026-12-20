import { useVirtualizer } from "@tanstack/react-virtual";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useMemo, useRef, useState } from "react";

type Props = {
  columns: string[];
  rows: string[][];
  /** Case-insensitive text filter across all cells. */
  filter?: string;
};

const ROW_HEIGHT = 32;
const COL_WIDTH = 160;
const INDEX_WIDTH = 64;

const compare = (a: string, b: string) => {
  const na = Number(a);
  const nb = Number(b);
  if (a !== "" && b !== "" && !Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
};

/** Virtualised table: stays fast with hundreds of thousands of rows. */
export const DataTable = ({ columns, rows, filter = "" }: Props) => {
  const [sort, setSort] = useState<{ col: number; dir: "asc" | "desc" } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const order = useMemo(() => {
    const q = filter.trim().toLowerCase();
    let idx = rows.map((_, i) => i);
    if (q) idx = idx.filter((i) => rows[i].some((c) => c.toLowerCase().includes(q)));
    if (sort) {
      const { col, dir } = sort;
      idx.sort((x, y) => {
        const r = compare(rows[x][col] ?? "", rows[y][col] ?? "");
        return dir === "asc" ? r : -r;
      });
    }
    return idx;
  }, [rows, filter, sort]);

  const virtualizer = useVirtualizer({
    count: order.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 12,
  });

  const width = INDEX_WIDTH + columns.length * COL_WIDTH;
  const template = `${INDEX_WIDTH}px repeat(${columns.length}, ${COL_WIDTH}px)`;

  const toggleSort = (col: number) =>
    setSort((cur) =>
      !cur || cur.col !== col
        ? { col, dir: "asc" }
        : cur.dir === "asc"
        ? { col, dir: "desc" }
        : null
    );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mb-2 text-sm text-muted-foreground">
        {order.length.toLocaleString()}
        {order.length !== rows.length && ` of ${rows.length.toLocaleString()}`} rows,{" "}
        {columns.length} columns
      </div>
      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-auto rounded-md border text-sm"
      >
        <div style={{ width, minWidth: "100%" }}>
          <div
            className="sticky top-0 z-10 grid border-b bg-muted font-medium"
            style={{ gridTemplateColumns: template }}
          >
            <div className="px-2 py-1.5 text-muted-foreground">#</div>
            {columns.map((c, i) => (
              <button
                key={i}
                onClick={() => toggleSort(i)}
                title="Click to sort"
                className="flex items-center gap-1 truncate px-2 py-1.5 text-left hover:bg-accent"
              >
                <span className="truncate">{c || `Column ${i + 1}`}</span>
                {sort?.col === i &&
                  (sort.dir === "asc" ? (
                    <ArrowUp className="h-3 w-3 shrink-0" />
                  ) : (
                    <ArrowDown className="h-3 w-3 shrink-0" />
                  ))}
              </button>
            ))}
          </div>
          <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
            {virtualizer.getVirtualItems().map((v) => {
              const rowIndex = order[v.index];
              const row = rows[rowIndex];
              return (
                <div
                  key={v.key}
                  className="absolute left-0 grid w-full border-b hover:bg-accent/50"
                  style={{
                    top: 0,
                    height: ROW_HEIGHT,
                    transform: `translateY(${v.start}px)`,
                    gridTemplateColumns: template,
                  }}
                >
                  <div className="px-2 py-1.5 text-muted-foreground">
                    {rowIndex + 1}
                  </div>
                  {columns.map((_, c) => (
                    <div key={c} className="truncate px-2 py-1.5" title={row[c]}>
                      {row[c]}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
