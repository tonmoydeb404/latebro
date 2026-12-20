import { DiffView } from "@workspace/tools/components/diff-checker-view";
import { Button } from "@workspace/ui/components/button";
import { Label } from "@workspace/ui/components/label";
import { Textarea } from "@workspace/ui/components/textarea";
import {
  LARGE_INPUT_CHARS,
  computeDiff,
  unifiedPatch,
  type TDiffMode,
} from "@workspace/tools/lib/diff-checker-core";
import { openFullView, readHandoff } from "@workspace/tools/lib/site";
import { TToolProps } from "@workspace/tools/types/tool";
import { ArrowLeftRight, Check, Copy, ExternalLink } from "lucide-react";
import { useMemo, useState } from "react";

const selectClass = "h-8 rounded-md border bg-background px-2 text-sm";

export const DiffChecker = ({ mode = "popup" }: TToolProps) => {
  const isPage = mode === "page";
  const [original, setOriginal] = useState(() => readHandoff());
  const [changed, setChanged] = useState("");
  const [diffMode, setDiffMode] = useState<TDiffMode>("lines");
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [view, setView] = useState<"split" | "unified">(isPage ? "split" : "unified");
  const [allowLarge, setAllowLarge] = useState(false);
  const [copied, setCopied] = useState(false);

  const total = original.length + changed.length;
  const tooLarge = total > LARGE_INPUT_CHARS && !allowLarge;
  const hasInput = original !== "" || changed !== "";

  const opts = useMemo(
    () => ({ mode: diffMode, ignoreWhitespace, ignoreCase }),
    [diffMode, ignoreWhitespace, ignoreCase]
  );

  const result = useMemo(
    () => (tooLarge || !hasInput ? null : computeDiff(original, changed, opts)),
    [original, changed, opts, tooLarge, hasInput]
  );

  const edit = (setter: (v: string) => void) => (v: string) => {
    setter(v);
    setAllowLarge(false);
  };

  const swap = () => {
    setOriginal(changed);
    setChanged(original);
  };

  const copyPatch = async () => {
    await navigator.clipboard.writeText(unifiedPatch(original, changed, opts));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const identical = result && result.stats.added === 0 && result.stats.removed === 0;

  const controls = (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <select
        aria-label="Compare by"
        className={selectClass}
        value={diffMode}
        onChange={(e) => setDiffMode(e.target.value as TDiffMode)}
      >
        <option value="lines">Compare lines</option>
        <option value="words">Compare words</option>
        <option value="chars">Compare characters</option>
      </select>
      <label className="flex items-center gap-1.5 text-sm">
        <input
          type="checkbox"
          checked={ignoreWhitespace}
          disabled={diffMode === "chars"}
          onChange={(e) => setIgnoreWhitespace(e.target.checked)}
        />
        Ignore whitespace
      </label>
      <label className="flex items-center gap-1.5 text-sm">
        <input
          type="checkbox"
          checked={ignoreCase}
          onChange={(e) => setIgnoreCase(e.target.checked)}
        />
        Ignore case
      </label>
      {isPage && (
        <select
          aria-label="View"
          className={selectClass}
          value={view}
          onChange={(e) => setView(e.target.value as "split" | "unified")}
        >
          <option value="split">Side by side</option>
          <option value="unified">Inline</option>
        </select>
      )}
      <Button size="sm" variant="outline" onClick={swap}>
        <ArrowLeftRight className="mr-1 h-4 w-4" />
        Swap
      </Button>
      <Button size="sm" variant="outline" onClick={copyPatch} disabled={!hasInput}>
        {copied ? <Check className="mr-1 h-4 w-4" /> : <Copy className="mr-1 h-4 w-4" />}
        {copied ? "Copied" : "Copy patch"}
      </Button>
    </div>
  );

  const status = (
    <div className="text-sm" aria-live="polite">
      {tooLarge ? (
        <span className="text-amber-600 dark:text-amber-400">
          Inputs total {total.toLocaleString()} characters; comparing may be slow.{" "}
          <button className="underline" onClick={() => setAllowLarge(true)}>
            Compare anyway
          </button>
        </span>
      ) : result ? (
        <span>
          <span className="font-medium text-green-600 dark:text-green-400">
            +{result.stats.added}
          </span>{" "}
          <span className="font-medium text-red-600 dark:text-red-400">
            -{result.stats.removed}
          </span>{" "}
          <span className="text-muted-foreground">
            {result.stats.unchanged} unchanged {result.stats.unit}
            {identical ? " (identical)" : ""}
          </span>
        </span>
      ) : (
        <span className="text-muted-foreground">
          Paste text on both sides to see the differences.
        </span>
      )}
    </div>
  );

  const inputBox = (
    id: string,
    label: string,
    value: string,
    set: (v: string) => void,
    cls: string
  ) => (
    <div className="flex min-h-0 flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Textarea
        id={id}
        value={value}
        onChange={(e) => set(e.target.value)}
        spellCheck={false}
        placeholder={label}
        className={`resize-none font-mono text-xs ${cls}`}
      />
    </div>
  );

  if (isPage) {
    return (
      <div className="flex h-full flex-col gap-3">
        {controls}
        <div className="grid h-[28%] min-h-[130px] grid-cols-2 gap-4">
          {inputBox("diff-a", "Original", original, edit(setOriginal), "min-h-0 flex-1")}
          {inputBox("diff-b", "Changed", changed, edit(setChanged), "min-h-0 flex-1")}
        </div>
        {status}
        {result && <DiffView result={result} split={view === "split"} />}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {inputBox("diff-a", "Original", original, edit(setOriginal), "min-h-[80px]")}
      {inputBox("diff-b", "Changed", changed, edit(setChanged), "min-h-[80px]")}
      {controls}
      {status}
      {result && (
        <div className="flex max-h-72 flex-col">
          <DiffView result={result} split={false} />
        </div>
      )}
      <div className="flex justify-end">
        <Button size="sm" variant="secondary" onClick={() => openFullView("diff-checker", original)}>
          <ExternalLink className="mr-1 h-4 w-4" />
          Open full view
        </Button>
      </div>
    </div>
  );
};
