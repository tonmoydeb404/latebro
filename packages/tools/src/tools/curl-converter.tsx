import { Button } from "@workspace/ui/components/button";
import { Label } from "@workspace/ui/components/label";
import { Textarea } from "@workspace/ui/components/textarea";
import { TARGETS, generate, type TTarget } from "@workspace/tools/lib/curl-converter-generate";
import { parseCurl } from "@workspace/tools/lib/curl-converter-parse";
import { openFullView, readHandoff } from "@workspace/tools/lib/site";
import { TToolProps } from "@workspace/tools/types/tool";
import { Check, Copy, Download, ExternalLink } from "lucide-react";
import { useMemo, useState } from "react";

const selectClass = "h-8 rounded-md border bg-background px-2 text-sm";

const SAMPLE = `curl -X POST 'https://api.example.com/v1/users' \\
  -H 'Content-Type: application/json' \\
  -H 'Authorization: Bearer YOUR_TOKEN' \\
  -d '{"name":"Ada","roles":["admin","dev"]}'`;

export const CurlConverter = ({ mode = "popup" }: TToolProps) => {
  const isPage = mode === "page";
  const [input, setInput] = useState(() => readHandoff());
  const [target, setTarget] = useState<TTarget>("fetch");
  const [copied, setCopied] = useState(false);

  const parsed = useMemo(() => parseCurl(input), [input]);
  const output = useMemo(
    () => (parsed.ok ? generate(parsed.request, target) : ""),
    [parsed, target]
  );
  const warnings = parsed.ok ? parsed.request.warnings : [];
  const error = !parsed.ok ? parsed.error : "";

  const copy = async () => {
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const download = () => {
    const ext = TARGETS.find((t) => t.id === target)?.ext ?? "txt";
    const url = URL.createObjectURL(new Blob([output], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `request.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const controls = (
    <div className="flex flex-wrap items-center gap-2">
      <select
        aria-label="Output language"
        className={selectClass}
        value={target}
        onChange={(e) => setTarget(e.target.value as TTarget)}
      >
        {TARGETS.map((t) => (
          <option key={t.id} value={t.id}>
            {t.label}
          </option>
        ))}
      </select>
      <Button size="sm" variant="outline" onClick={copy} disabled={!output}>
        {copied ? <Check className="mr-1 h-4 w-4" /> : <Copy className="mr-1 h-4 w-4" />}
        {copied ? "Copied" : "Copy"}
      </Button>
      {isPage && (
        <Button size="sm" variant="outline" onClick={download} disabled={!output}>
          <Download className="mr-1 h-4 w-4" />
          Download
        </Button>
      )}
      <Button size="sm" variant="ghost" onClick={() => setInput(SAMPLE)}>
        Sample
      </Button>
    </div>
  );

  const messages = (
    <>
      {error && (
        <div role="alert" className="text-sm text-red-500">
          {error}
        </div>
      )}
      {warnings.length > 0 && (
        <ul className="space-y-0.5 text-xs text-amber-600 dark:text-amber-400">
          {warnings.map((w, i) => (
            <li key={i}>Warning: {w}</li>
          ))}
        </ul>
      )}
    </>
  );

  if (isPage) {
    return (
      <div className="flex h-full flex-col gap-3">
        {controls}
        {messages}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex min-h-0 flex-col gap-2">
            <Label htmlFor="curl-in">cURL command</Label>
            <Textarea
              id="curl-in"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="curl https://api.example.com ..."
              spellCheck={false}
              className="min-h-[300px] flex-1 resize-none font-mono text-sm"
            />
          </div>
          <div className="flex min-h-0 flex-col gap-2">
            <Label htmlFor="curl-out">Generated code</Label>
            <Textarea
              id="curl-out"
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
        aria-label="cURL command"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="Paste a cURL command..."
        spellCheck={false}
        className="min-h-[110px] font-mono text-xs"
      />
      {controls}
      {messages}
      {output && (
        <Textarea
          aria-label="Generated code"
          value={output}
          readOnly
          spellCheck={false}
          className="min-h-[180px] font-mono text-xs"
        />
      )}
      <div className="flex justify-end">
        <Button size="sm" variant="secondary" onClick={() => openFullView("curl-converter", input)}>
          <ExternalLink className="mr-1 h-4 w-4" />
          Open full view
        </Button>
      </div>
    </div>
  );
};
