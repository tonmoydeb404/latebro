import { Button } from "@workspace/ui/components/button";
import { Label } from "@workspace/ui/components/label";
import { Textarea } from "@workspace/ui/components/textarea";
import { openFullView, readHandoff } from "@workspace/tools/lib/site";
import { TToolProps } from "@workspace/tools/types/tool";
import { Check, Copy, Download, ExternalLink } from "lucide-react";
import { useMemo, useState } from "react";

export type TFormatOptions = { indent: number; sortKeys: boolean };

export type TFormatterAction = {
  id: string;
  label: string;
  /** Throws on invalid input. */
  run: (input: string, options: TFormatOptions) => string;
};

export type TFormatterConfig = {
  /** Registry key, used for "Open full view". */
  toolKey: string;
  placeholder: string;
  /** Output file for Download, e.g. "formatted.json". */
  fileName: string;
  mime: string;
  supportsSort?: boolean;
  /** First action is the default. Put Format first, then Minify, then conversions. */
  actions: TFormatterAction[];
  /** Optional nicer error text (e.g. add line/column). */
  describeError?: (input: string, err: unknown) => string;
};

type Result = { ok: true; text: string } | { ok: false; error: string };

export const FormatterShell = ({
  config,
  mode = "popup",
}: TToolProps & { config: TFormatterConfig }) => {
  const isPage = mode === "page";
  const [input, setInput] = useState(() => readHandoff());
  const [actionId, setActionId] = useState(config.actions[0].id);
  const [indent, setIndent] = useState(2);
  const [sortKeys, setSortKeys] = useState(false);
  const [copied, setCopied] = useState(false);

  const action =
    config.actions.find((a) => a.id === actionId) ?? config.actions[0];
  const usesIndent = action.id === config.actions[0].id;

  const result = useMemo<Result>(() => {
    if (!input.trim()) return { ok: true, text: "" };
    try {
      return { ok: true, text: action.run(input, { indent, sortKeys }) };
    } catch (err) {
      const error = config.describeError
        ? config.describeError(input, err)
        : err instanceof Error
        ? err.message
        : String(err);
      return { ok: false, error };
    }
  }, [input, action, indent, sortKeys, config]);

  const output = result.ok ? result.text : "";

  const copy = async () => {
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([output], { type: config.mime }));
    const a = document.createElement("a");
    a.href = url;
    a.download = config.fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const controls = (
    <div className="flex flex-wrap items-center gap-2">
      {config.actions.map((a) => (
        <Button
          key={a.id}
          size="sm"
          variant={a.id === action.id ? "default" : "outline"}
          onClick={() => setActionId(a.id)}
        >
          {a.label}
        </Button>
      ))}
      {usesIndent && (
        <select
          aria-label="Indent"
          className="h-8 rounded-md border bg-background px-2 text-sm"
          value={indent}
          onChange={(e) => setIndent(Number(e.target.value))}
        >
          <option value={2}>2 spaces</option>
          <option value={4}>4 spaces</option>
          <option value={1}>1 space</option>
        </select>
      )}
      {config.supportsSort && (
        <label className="flex items-center gap-1.5 text-sm">
          <input
            type="checkbox"
            checked={sortKeys}
            onChange={(e) => setSortKeys(e.target.checked)}
          />
          Sort keys
        </label>
      )}
    </div>
  );

  const actionButtons = (
    <div className="flex gap-2">
      <Button size="sm" variant="outline" onClick={copy} disabled={!output}>
        {copied ? (
          <Check className="h-4 w-4 mr-1" />
        ) : (
          <Copy className="h-4 w-4 mr-1" />
        )}
        {copied ? "Copied" : "Copy"}
      </Button>
      {isPage && (
        <Button size="sm" variant="outline" onClick={download} disabled={!output}>
          <Download className="h-4 w-4 mr-1" />
          Download
        </Button>
      )}
    </div>
  );

  const error = !result.ok && (
    <div className="text-red-500 text-sm font-mono break-words">
      {result.error}
    </div>
  );

  if (isPage) {
    return (
      <div className="flex h-full flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {controls}
          {actionButtons}
        </div>
        {error}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex min-h-0 flex-col gap-2">
            <Label>Input</Label>
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={config.placeholder}
              spellCheck={false}
              className="min-h-[300px] flex-1 resize-none font-mono text-sm"
            />
          </div>
          <div className="flex min-h-0 flex-col gap-2">
            <Label>Output</Label>
            <Textarea
              value={output}
              readOnly
              spellCheck={false}
              className="min-h-[300px] flex-1 resize-none font-mono text-sm"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <Textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder={config.placeholder}
        spellCheck={false}
        className="min-h-[120px] font-mono text-xs"
      />
      {controls}
      {error}
      {output && (
        <Textarea
          value={output}
          readOnly
          spellCheck={false}
          className="min-h-[140px] font-mono text-xs"
        />
      )}
      <div className="flex items-center justify-between">
        {actionButtons}
        <Button
          size="sm"
          variant="secondary"
          onClick={() => openFullView(config.toolKey, input)}
        >
          <ExternalLink className="h-4 w-4 mr-1" />
          Open full view
        </Button>
      </div>
    </div>
  );
};
