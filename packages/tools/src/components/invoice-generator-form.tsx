import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import { Textarea } from "@workspace/ui/components/textarea";
import { CURRENCIES } from "@workspace/tools/lib/business-calculators-format";
import { processLogo } from "@workspace/tools/lib/invoice-generator-logo";
import { TDoc, TParty, addDays, newItem } from "@workspace/tools/lib/invoice-generator-model";
import { ArrowDown, ArrowUp, Plus, Trash2, X } from "lucide-react";
import { ReactNode, useRef, useState } from "react";

const selectClass = "h-9 w-full rounded-md border bg-background px-2 text-sm";

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="space-y-1">
    <Label className="text-xs">{label}</Label>
    {children}
  </div>
);

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-2.5">
    <h3 className="text-sm font-semibold">{title}</h3>
    {children}
  </section>
);

const PartyFields = ({
  prefix,
  p,
  onChange,
}: {
  prefix: string;
  p: TParty;
  onChange: (p: TParty) => void;
}) => (
  <div className="space-y-2">
    <Field label={`${prefix} name`}>
      <Input value={p.name} onChange={(e) => onChange({ ...p, name: e.target.value })} />
    </Field>
    <Field label={`${prefix} address`}>
      <Textarea rows={3} value={p.address} onChange={(e) => onChange({ ...p, address: e.target.value })} />
    </Field>
    <div className="grid grid-cols-2 gap-2">
      <Field label="Email">
        <Input type="email" value={p.email} onChange={(e) => onChange({ ...p, email: e.target.value })} />
      </Field>
      <Field label="Tax / VAT number">
        <Input value={p.taxId} onChange={(e) => onChange({ ...p, taxId: e.target.value })} />
      </Field>
    </div>
  </div>
);

type Props = { doc: TDoc; setDoc: (d: TDoc) => void; onError: (msg: string) => void };

export const InvoiceGeneratorForm = ({ doc, setDoc, onError }: Props) => {
  const logoRef = useRef<HTMLInputElement>(null);
  const [dueDays, setDueDays] = useState("14");
  const set = (patch: Partial<TDoc>) => setDoc({ ...doc, ...patch });
  const isQuote = doc.kind === "quote";

  const setKind = (kind: TDoc["kind"]) => {
    const from = kind === "quote" ? "INV-" : "QUO-";
    const to = kind === "quote" ? "QUO-" : "INV-";
    set({
      kind,
      number: doc.number.startsWith(from) ? to + doc.number.slice(from.length) : doc.number,
      paid: kind === "quote" ? false : doc.paid,
    });
  };

  const patchItem = (id: string, patch: Partial<TDoc["items"][number]>) =>
    set({ items: doc.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) });

  const move = (index: number, dir: -1 | 1) => {
    const j = index + dir;
    if (j < 0 || j >= doc.items.length) return;
    const items = [...doc.items];
    [items[index], items[j]] = [items[j], items[index]];
    set({ items });
  };

  const onLogo = async (file: File | undefined) => {
    if (!file) return;
    try {
      set({ logo: await processLogo(file) });
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not load the logo.");
    }
  };

  return (
    <div className="space-y-5">
      <Section title="Document">
        <div className="flex gap-2">
          <Button size="sm" variant={!isQuote ? "default" : "outline"} onClick={() => setKind("invoice")}>Invoice</Button>
          <Button size="sm" variant={isQuote ? "default" : "outline"} onClick={() => setKind("quote")}>Quote</Button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label={isQuote ? "Quote number" : "Invoice number"}>
            <Input value={doc.number} onChange={(e) => set({ number: e.target.value })} />
          </Field>
          <Field label="Currency">
            <select aria-label="Currency" className={selectClass} value={doc.currency} onChange={(e) => set({ currency: e.target.value })}>
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Issue date">
            <Input type="date" value={doc.issueDate} onChange={(e) => set({ issueDate: e.target.value })} />
          </Field>
          <Field label={isQuote ? "Valid until" : "Due date"}>
            <Input type="date" value={doc.dueDate} onChange={(e) => set({ dueDate: e.target.value })} />
          </Field>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Due in</span>
          <Input
            aria-label="Days until due"
            className="h-8 w-16"
            inputMode="numeric"
            value={dueDays}
            onChange={(e) => setDueDays(e.target.value)}
          />
          <span className="text-muted-foreground">days</span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const n = Number(dueDays);
              const d = Number.isFinite(n) ? addDays(doc.issueDate, Math.round(n)) : "";
              if (d) set({ dueDate: d });
              else onError("Set a valid issue date and number of days first.");
            }}
          >
            Set date
          </Button>
        </div>
      </Section>

      <Section title="From (you)">
        <PartyFields prefix="Your" p={doc.from} onChange={(from) => set({ from })} />
        <div className="space-y-1">
          <Label className="text-xs">Logo (kept in your browser)</Label>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => logoRef.current?.click()}>
              {doc.logo ? "Replace logo" : "Upload logo"}
            </Button>
            <input
              ref={logoRef}
              type="file"
              accept="image/*"
              aria-label="Upload logo"
              className="hidden"
              onChange={(e) => {
                void onLogo(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            {doc.logo && (
              <>
                <img src={doc.logo.dataUrl} alt="Logo preview" className="h-8 max-w-24 rounded border bg-white object-contain p-0.5" />
                <Button size="icon" variant="ghost" className="size-7" aria-label="Remove logo" onClick={() => set({ logo: null })}>
                  <X className="h-4 w-4" />
                </Button>
              </>
            )}
          </div>
        </div>
      </Section>

      <Section title={isQuote ? "Prepared for (client)" : "Bill to (client)"}>
        <PartyFields prefix="Client" p={doc.to} onChange={(to) => set({ to })} />
      </Section>

      <Section title="Line items">
        <div className="space-y-2">
          {doc.items.map((it, i) => (
            <div key={it.id} className="space-y-1.5 rounded-md border p-2">
              <Input
                aria-label={`Item ${i + 1} description`}
                placeholder="Description"
                value={it.description}
                onChange={(e) => patchItem(it.id, { description: e.target.value })}
              />
              <div className="flex items-end gap-2">
                <div className="grid flex-1 grid-cols-3 gap-2">
                  <Field label="Qty">
                    <Input inputMode="decimal" value={it.qty} onChange={(e) => patchItem(it.id, { qty: e.target.value })} />
                  </Field>
                  <Field label="Unit price">
                    <Input inputMode="decimal" value={it.price} onChange={(e) => patchItem(it.id, { price: e.target.value })} />
                  </Field>
                  <Field label="Tax %">
                    <Input inputMode="decimal" value={it.tax} onChange={(e) => patchItem(it.id, { tax: e.target.value })} />
                  </Field>
                </div>
                <Button size="icon" variant="ghost" className="size-8" aria-label={`Move item ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button size="icon" variant="ghost" className="size-8" aria-label={`Move item ${i + 1} down`} disabled={i === doc.items.length - 1} onClick={() => move(i, 1)}>
                  <ArrowDown className="h-4 w-4" />
                </Button>
                <Button size="icon" variant="ghost" className="size-8" aria-label={`Remove item ${i + 1}`} disabled={doc.items.length === 1} onClick={() => set({ items: doc.items.filter((x) => x.id !== it.id) })}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
        <Button size="sm" variant="outline" onClick={() => set({ items: [...doc.items, newItem()] })}>
          <Plus className="mr-1 h-4 w-4" />Add item
        </Button>
      </Section>

      <Section title="Discount and shipping">
        <div className="grid grid-cols-3 gap-2">
          <Field label="Discount type">
            <select aria-label="Discount type" className={selectClass} value={doc.discountType} onChange={(e) => set({ discountType: e.target.value as TDoc["discountType"] })}>
              <option value="percent">Percent</option>
              <option value="amount">Amount</option>
            </select>
          </Field>
          <Field label={doc.discountType === "percent" ? "Discount %" : "Discount amount"}>
            <Input inputMode="decimal" value={doc.discount} onChange={(e) => set({ discount: e.target.value })} />
          </Field>
          <Field label="Shipping">
            <Input inputMode="decimal" value={doc.shipping} onChange={(e) => set({ shipping: e.target.value })} />
          </Field>
        </div>
      </Section>

      <Section title="Notes and terms">
        <Field label="Notes">
          <Textarea rows={3} value={doc.notes} onChange={(e) => set({ notes: e.target.value })} />
        </Field>
        <Field label="Payment terms (bank details, late fees...)">
          <Textarea rows={3} value={doc.terms} onChange={(e) => set({ terms: e.target.value })} />
        </Field>
        {!isQuote && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={doc.paid} onChange={(e) => set({ paid: e.target.checked })} />
            Show a PAID stamp
          </label>
        )}
      </Section>
    </div>
  );
};
