import {
  type TDiffKind,
  type TDiffLine,
  type TDiffResult,
  type TDiffSegment,
} from "@workspace/tools/lib/diff-checker-core";

const MAX_ROWS = 5000;

const lineBg: Record<TDiffKind, string> = {
  same: "",
  add: "bg-green-500/15",
  del: "bg-red-500/15",
};
const segBg: Record<TDiffKind, string> = {
  same: "",
  add: "bg-green-500/30 text-green-800 dark:text-green-300",
  del: "bg-red-500/30 text-red-800 dark:text-red-300 line-through decoration-red-500/50",
};
const sign: Record<TDiffKind, string> = { same: " ", add: "+", del: "-" };

const Gutter = ({ n }: { n?: number }) => (
  <span className="w-10 shrink-0 select-none px-1 text-right text-muted-foreground">
    {n ?? ""}
  </span>
);

const LineRow = ({ line, showBoth }: { line: TDiffLine; showBoth: boolean }) => (
  <div className={`flex ${lineBg[line.kind]}`}>
    <Gutter n={line.oldNo} />
    {showBoth && <Gutter n={line.newNo} />}
    <span className="w-4 shrink-0 select-none text-center text-muted-foreground">
      {sign[line.kind]}
    </span>
    <span className="min-w-0 flex-1 whitespace-pre-wrap break-all pr-2">
      {line.text || " "}
    </span>
  </div>
);

const SideCell = ({ line, side }: { line?: TDiffLine; side: "left" | "right" }) => {
  if (!line) return <div className="flex-1 bg-muted/40" />;
  return (
    <div className={`flex min-w-0 flex-1 ${lineBg[line.kind]}`}>
      <Gutter n={side === "left" ? line.oldNo : line.newNo} />
      <span className="w-4 shrink-0 select-none text-center text-muted-foreground">
        {sign[line.kind]}
      </span>
      <span className="min-w-0 flex-1 whitespace-pre-wrap break-all pr-2">
        {line.text || " "}
      </span>
    </div>
  );
};

const Segments = ({
  segments,
  hide,
}: {
  segments: TDiffSegment[];
  hide?: TDiffKind;
}) => (
  <div className="whitespace-pre-wrap break-words p-2">
    {segments
      .filter((s) => s.kind !== hide)
      .map((s, i) => (
        <span key={i} className={segBg[s.kind]}>
          {s.text}
        </span>
      ))}
  </div>
);

export const DiffView = ({
  result,
  split,
}: {
  result: TDiffResult;
  split: boolean;
}) => {
  const frame =
    "min-h-0 flex-1 overflow-auto rounded-md border bg-background font-mono text-xs";

  if (result.mode !== "lines") {
    if (split) {
      return (
        <div className={`${frame} grid grid-cols-2 divide-x`}>
          <Segments segments={result.segments} hide="add" />
          <Segments segments={result.segments} hide="del" />
        </div>
      );
    }
    return (
      <div className={frame}>
        <Segments segments={result.segments} />
      </div>
    );
  }

  const truncated = result.lines.length > MAX_ROWS;
  return (
    <div className={frame}>
      {result.lines.length === 0 ? (
        <div className="p-3 text-muted-foreground">Nothing to compare.</div>
      ) : split ? (
        result.rows.slice(0, MAX_ROWS).map((r, i) => (
          <div key={i} className="flex divide-x">
            <SideCell line={r.left} side="left" />
            <SideCell line={r.right} side="right" />
          </div>
        ))
      ) : (
        result.lines
          .slice(0, MAX_ROWS)
          .map((l, i) => <LineRow key={i} line={l} showBoth />)
      )}
      {truncated && (
        <div className="p-2 text-muted-foreground">
          Showing the first {MAX_ROWS} lines of {result.lines.length}. Copy the patch to see everything.
        </div>
      )}
    </div>
  );
};
