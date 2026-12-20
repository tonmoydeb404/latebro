import { InvoiceGeneratorForm } from "@workspace/tools/components/invoice-generator-form";
import { InvoicePreview } from "@workspace/tools/components/invoice-generator-preview";
import { Button } from "@workspace/ui/components/button";
import { downloadBlob } from "@workspace/tools/lib/business-calculators-format";
import { newId } from "@workspace/tools/lib/expense-log-store";
import { buildPdf, docFileName } from "@workspace/tools/lib/invoice-generator-pdf";
import {
  TDoc,
  TDraftStore,
  applyDefaults,
  calcTotals,
  formatDocMoney,
  loadDraftStore,
  newDoc,
  saveDraftStore,
  unsupportedChars,
} from "@workspace/tools/lib/invoice-generator-model";
import { openFullView } from "@workspace/tools/lib/site";
import { TToolProps } from "@workspace/tools/types/tool";
import { Download, ExternalLink, FilePlus, Loader2, Save, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";

type Msg = { text: string; error: boolean } | null;

export const InvoiceGenerator = ({ mode = "popup" }: TToolProps) => {
  const isPage = mode === "page";
  const [store, setStore] = useState<TDraftStore>(loadDraftStore);
  const [doc, setDoc] = useState<TDoc>(() => applyDefaults(newDoc(), loadDraftStore().defaults));
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);
  const [draftId, setDraftId] = useState("");

  const totals = useMemo(() => calcTotals(doc), [doc]);
  const bad = useMemo(() => unsupportedChars(doc), [doc]);
  const flash = (text: string, error = false) => setMsg({ text, error });

  const persist = (next: TDraftStore, ok: string) => {
    setStore(next);
    const err = saveDraftStore(next);
    if (err) flash(err, true);
    else flash(ok);
  };

  const download = async () => {
    if (!totals.valid) return flash("Fix the highlighted numbers first: quantities, prices, tax, discount and shipping must be valid numbers.", true);
    setBusy(true);
    try {
      downloadBlob(await buildPdf(doc), docFileName(doc));
      flash("PDF downloaded. It was generated in your browser.");
    } catch {
      flash("Could not create the PDF. Check the logo and text, then try again.", true);
    } finally {
      setBusy(false);
    }
  };

  const saveDraft = () => {
    const name = `${doc.number || "Untitled"}${doc.to.name ? ` - ${doc.to.name}` : ""}`;
    const id = draftId || newId();
    const draft = { id, name, savedAt: new Date().toISOString(), doc };
    const drafts = store.drafts.some((d) => d.id === id)
      ? store.drafts.map((d) => (d.id === id ? draft : d))
      : [draft, ...store.drafts];
    setDraftId(id);
    persist({ ...store, drafts }, `Draft saved as "${name}".`);
  };

  const loadDraft = (id: string) => {
    setDraftId(id);
    const d = store.drafts.find((x) => x.id === id);
    if (d) {
      setDoc(d.doc);
      flash(`Loaded "${d.name}".`);
    }
  };

  const deleteDraft = () => {
    if (!draftId) return;
    persist({ ...store, drafts: store.drafts.filter((d) => d.id !== draftId) }, "Draft deleted.");
    setDraftId("");
  };

  const saveDefaults = () =>
    persist(
      { ...store, defaults: { from: doc.from, logo: doc.logo, currency: doc.currency, terms: doc.terms } },
      "Saved your details and payment terms as defaults for new documents."
    );

  const newDocument = () => {
    setDoc(applyDefaults(newDoc(), store.defaults));
    setDraftId("");
    flash("Started a new document.");
  };

  const toolbar = (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={download} disabled={busy}>
          {busy ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Download className="mr-1 h-4 w-4" />}
          Download PDF
        </Button>
        <Button size="sm" variant="outline" onClick={saveDraft}>
          <Save className="mr-1 h-4 w-4" />Save draft
        </Button>
        <Button size="sm" variant="outline" onClick={saveDefaults}>Save as default sender</Button>
        <Button size="sm" variant="outline" onClick={newDocument}>
          <FilePlus className="mr-1 h-4 w-4" />New
        </Button>
        {!isPage && (
          <Button size="sm" variant="secondary" onClick={() => openFullView("invoice-generator")}>
            <ExternalLink className="mr-1 h-4 w-4" />Open full view
          </Button>
        )}
      </div>
      {store.drafts.length > 0 && (
        <div className="flex items-center gap-2">
          <select
            aria-label="Saved drafts"
            className="h-8 min-w-0 flex-1 rounded-md border bg-background px-2 text-sm"
            value={draftId}
            onChange={(e) => loadDraft(e.target.value)}
          >
            <option value="">Load a saved draft...</option>
            {store.drafts.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          <Button size="icon" variant="ghost" className="size-8" aria-label="Delete selected draft" disabled={!draftId} onClick={deleteDraft}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      )}
      {bad.length > 0 && (
        <p role="alert" className="rounded-md border border-red-500/50 p-2 text-xs text-red-500">
          The PDF uses built-in fonts that cannot draw these characters: {bad.slice(0, 12).join(" ")}
          {bad.length > 12 ? " ..." : ""}. They would appear corrupted. Replace them with Latin
          characters, or use a different tool for non-Latin scripts.
        </p>
      )}
      {!totals.valid && (
        <p role="alert" className="text-xs text-red-500">
          Some numbers are invalid. Totals ignore them until fixed.
        </p>
      )}
      {msg && (
        <p role="status" className={`text-xs ${msg.error ? "text-red-500" : "text-green-600"}`}>{msg.text}</p>
      )}
      <p className="text-xs text-muted-foreground">
        Everything stays in your browser. Nothing is uploaded. Drafts and defaults are saved only in
        this browser profile (the extension and the website keep separate copies).
      </p>
    </div>
  );

  const form = <InvoiceGeneratorForm doc={doc} setDoc={setDoc} onError={(t) => flash(t, true)} />;

  if (!isPage) {
    return (
      <div className="space-y-3">
        {toolbar}
        <div className="rounded-md border bg-muted/30 p-2 text-sm">
          Total: <strong>{formatDocMoney(totals.total, doc.currency)}</strong>
        </div>
        {form}
      </div>
    );
  }

  return (
    <div className="grid h-full min-h-0 grid-cols-1 gap-6 lg:grid-cols-[minmax(380px,460px)_1fr]">
      <div className="min-h-0 space-y-4 overflow-auto pr-2">
        {toolbar}
        {form}
      </div>
      <div className="min-h-0 overflow-auto rounded-lg bg-muted/40 p-4">
        <InvoicePreview doc={doc} />
      </div>
    </div>
  );
};
