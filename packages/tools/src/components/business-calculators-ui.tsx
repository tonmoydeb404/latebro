import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import { cn } from "@workspace/ui/lib/utils";
import { Check, Copy } from "lucide-react";
import { ReactNode, useId, useState } from "react";

export const selectClass =
  "h-9 w-full rounded-md border bg-background px-2 text-sm";

export const NumField = ({
  label,
  value,
  onChange,
  suffix,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  suffix?: string;
  hint?: string;
}) => {
  const id = useId();
  return (
    <div className="space-y-1">
      <Label htmlFor={id} className="text-xs">
        {label}
        {suffix && <span className="text-muted-foreground"> ({suffix})</span>}
      </Label>
      <Input
        id={id}
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
};

export type TResultRow = { label: string; value: string; strong?: boolean };

export const Results = ({
  title,
  rows,
  empty,
}: {
  title: string;
  rows: TResultRow[] | null;
  empty: string;
}) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    if (!rows) return;
    const text = [title, ...rows.map((r) => `${r.label}: ${r.value}`)].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  };
  return (
    <div className="space-y-2 rounded-lg border bg-muted/30 p-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        <Button size="sm" variant="outline" onClick={copy} disabled={!rows}>
          {copied ? <Check className="mr-1 h-4 w-4" /> : <Copy className="mr-1 h-4 w-4" />}
          {copied ? "Copied" : "Copy results"}
        </Button>
      </div>
      {rows ? (
        <dl className="space-y-1">
          {rows.map((r) => (
            <div
              key={r.label}
              className={cn(
                "flex items-baseline justify-between gap-3 text-sm",
                r.strong && "text-base font-semibold"
              )}
            >
              <dt className={r.strong ? "" : "text-muted-foreground"}>{r.label}</dt>
              <dd className="tabular-nums">{r.value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-sm text-muted-foreground">{empty}</p>
      )}
    </div>
  );
};

export const HowNote = ({ children }: { children: ReactNode }) => (
  <details className="rounded-md border p-2 text-xs text-muted-foreground">
    <summary className="cursor-pointer font-medium text-foreground">
      How it is calculated
    </summary>
    <div className="mt-1 space-y-1">{children}</div>
  </details>
);
