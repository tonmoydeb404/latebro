import { CURRENCIES, downloadBlob } from "@workspace/tools/lib/business-calculators-format"
import { newId } from "@workspace/tools/lib/expense-log-store"
import { processLogo } from "@workspace/tools/lib/invoice-generator-logo"
import {
  applyDefaults,
  calcTotals,
  cleanDoc,
  formatDocMoney,
  formatPctText,
  formatQty,
  loadDraftStore,
  newDoc,
  newItem,
  saveDraftStore,
  unsupportedChars,
  type TDoc,
  type TDraftStore,
  type TItem,
  type TParty,
} from "@workspace/tools/lib/invoice-generator-model"
import { buildPdf, docFileName } from "@workspace/tools/lib/invoice-generator-pdf"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import { Combobox, type ComboboxOption } from "@workspace/ui/components/combobox"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@workspace/ui/components/input-group"
import { Label } from "@workspace/ui/components/label"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@workspace/ui/components/resizable"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Separator } from "@workspace/ui/components/separator"
import { Spinner } from "@workspace/ui/components/spinner"
import { Switch } from "@workspace/ui/components/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { Textarea } from "@workspace/ui/components/textarea"
import { ToggleGroup, ToggleGroupItem } from "@workspace/ui/components/toggle-group"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import {
  FilePlus,
  FileText,
  FolderOpen,
  ImagePlus,
  Plus,
  Save,
  Trash2,
  TriangleAlert,
  X,
  Download,
} from "lucide-react"
import { useMemo, useRef, useState } from "react"
import { toast } from "sonner"

import { HeaderActions } from "~/components/header-actions"
import { usePersisted } from "~/lib/use-persisted"

const currencyOptions = (): ComboboxOption[] => {
  let names: Intl.DisplayNames | null = null
  try {
    names = new Intl.DisplayNames(undefined, { type: "currency" })
  } catch {
    names = null
  }
  return CURRENCIES.map((c) => {
    const name = names?.of(c) ?? ""
    return { value: c, label: name ? `${c} · ${name}` : c, keywords: [name] }
  })
}

function PartyFields({
  idPrefix,
  title,
  value,
  onChange,
  children,
}: {
  idPrefix: string
  title: string
  value: TParty
  onChange: (p: TParty) => void
  children?: React.ReactNode
}) {
  const set = (patch: Partial<TParty>) => onChange({ ...value, ...patch })
  return (
    <div className="min-w-0 space-y-2.5">
      <h3 className="text-sm font-medium">{title}</h3>
      <Field>
        <FieldLabel htmlFor={`${idPrefix}-name`} className="text-xs text-muted-foreground">Name</FieldLabel>
        <Input id={`${idPrefix}-name`} value={value.name} onChange={(e) => set({ name: e.target.value })} autoComplete="off" />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${idPrefix}-email`} className="text-xs text-muted-foreground">Email</FieldLabel>
        <Input id={`${idPrefix}-email`} type="email" value={value.email} onChange={(e) => set({ email: e.target.value })} autoComplete="off" />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${idPrefix}-addr`} className="text-xs text-muted-foreground">Address</FieldLabel>
        <Textarea id={`${idPrefix}-addr`} rows={3} className="min-h-0 resize-none" value={value.address} onChange={(e) => set({ address: e.target.value })} />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${idPrefix}-tax`} className="text-xs text-muted-foreground">Tax / VAT number</FieldLabel>
        <Input id={`${idPrefix}-tax`} value={value.taxId} onChange={(e) => set({ taxId: e.target.value })} autoComplete="off" />
      </Field>
      {children}
    </div>
  )
}

/* ------------------------------ paper preview ------------------------------ */

function Paper({ doc }: { doc: TDoc }) {
  const t = calcTotals(doc)
  const money = (n: number) => formatDocMoney(n, doc.currency)
  const isQuote = doc.kind === "quote"
  const dim = "text-neutral-500"
  const heading = "text-[9px] font-bold tracking-wide text-neutral-500 uppercase"
  const party = (p: TParty, fallback: string) =>
    p.name || p.address || p.email || p.taxId ? (
      <>
        {p.name && <p className="font-semibold">{p.name}</p>}
        {p.address && <p className="break-words whitespace-pre-line">{p.address}</p>}
        {p.email && <p className="break-all">{p.email}</p>}
        {p.taxId && <p>Tax/VAT no: {p.taxId}</p>}
      </>
    ) : (
      <p className="text-neutral-400">{fallback}</p>
    )
  return (
    <div className="relative mx-auto min-h-[1000px] w-full max-w-[794px] overflow-hidden rounded-sm bg-white p-10 text-[11px] leading-relaxed text-neutral-900 shadow-lg">
      <div className="flex items-start justify-between gap-4">
        <div className="h-14 w-40">
          {doc.logo && (
            <img src={doc.logo.dataUrl} alt="Your logo" className="max-h-14 max-w-40 object-contain object-left" />
          )}
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold">{isQuote ? "QUOTE" : "INVOICE"}</p>
          {doc.number && <p className={dim}># {doc.number}</p>}
        </div>
      </div>
      <div className="mt-6 grid grid-cols-3 gap-4">
        <div className="min-w-0">
          <p className={heading}>From</p>
          {party(doc.from, "Your business")}
        </div>
        <div className="min-w-0">
          <p className={heading}>{isQuote ? "Prepared for" : "Bill to"}</p>
          {party(doc.to, "Client name")}
        </div>
        <div>
          <p className={heading}>Details</p>
          <p>Issued: {doc.issueDate || "-"}</p>
          {doc.dueDate && (
            <p>
              {isQuote ? "Valid until" : "Due"}: {doc.dueDate}
            </p>
          )}
          <p>Currency: {doc.currency}</p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-[1fr_44px_84px_44px_90px] gap-x-2 bg-neutral-800 px-2 py-1.5 font-semibold text-white">
        <span>Description</span>
        <span className="text-right">Qty</span>
        <span className="text-right">Unit price</span>
        <span className="text-right">Tax</span>
        <span className="text-right">Amount</span>
      </div>
      {t.lines.map((l, i) => (
        <div
          key={l.item.id}
          className={`grid grid-cols-[1fr_44px_84px_44px_90px] gap-x-2 px-2 py-1.5 ${i % 2 ? "bg-neutral-50" : ""}`}
        >
          <span className="break-words whitespace-pre-line">{l.item.description || "-"}</span>
          <span className="text-right">{formatQty(l.item.qty)}</span>
          <span className="text-right whitespace-nowrap">
            {money(Number(l.item.price.replace(/,/g, "")) || 0)}
          </span>
          <span className="text-right">{formatPctText(l.item.tax || "0")}</span>
          <span className="text-right whitespace-nowrap">{money(l.net)}</span>
        </div>
      ))}

      <div className="mt-4 ml-auto w-64 space-y-1 text-neutral-700">
        <Row label="Subtotal" value={money(t.subtotal)} />
        {t.discount > 0 && (
          <Row
            label={doc.discountType === "percent" ? `Discount (${formatPctText(doc.discount)})` : "Discount"}
            value={`-${money(t.discount)}`}
          />
        )}
        {t.taxGroups
          .filter((g) => g.rate > 0)
          .map((g) => (
            <Row key={g.rate} label={`Tax ${formatPctText(String(g.rate))}`} value={money(g.tax)} />
          ))}
        {t.shipping > 0 && <Row label="Shipping" value={money(t.shipping)} />}
        <div className="flex justify-between gap-3 border-t border-neutral-800 pt-2 text-sm font-bold text-neutral-900">
          <span>{isQuote ? "Total" : "Total due"}</span>
          <span className="whitespace-nowrap">{money(t.total)}</span>
        </div>
      </div>

      {doc.notes.trim() && (
        <div className="mt-8">
          <p className={heading}>Notes</p>
          <p className="break-words whitespace-pre-line">{doc.notes}</p>
        </div>
      )}
      {doc.terms.trim() && (
        <div className="mt-5">
          <p className={heading}>Payment terms</p>
          <p className="break-words whitespace-pre-line">{doc.terms}</p>
        </div>
      )}
      {doc.paid && !isQuote && (
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-[20deg] rounded-lg border-4 border-green-600/40 px-6 py-1 text-6xl font-extrabold text-green-600/40">
          PAID
        </div>
      )}
    </div>
  )
}

const Row = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between gap-3">
    <span>{label}</span>
    <span className="whitespace-nowrap">{value}</span>
  </div>
)

/* ---------------------------------- tool ---------------------------------- */

const cell = "h-8 px-2 tabular-nums"

export function InvoiceTool() {
  const [store, setStore] = useState<TDraftStore>(loadDraftStore)
  const [raw, setRaw] = usePersisted<TDoc | null>("latebro:invoice:doc", null)
  const [draftId, setDraftId] = usePersisted<string>("latebro:invoice:draft-id", "")
  const [busy, setBusy] = useState(false)
  const [focusId, setFocusId] = useState("")
  const logoRef = useRef<HTMLInputElement>(null)
  const options = useMemo(() => currencyOptions(), [])

  const doc = useMemo<TDoc>(
    () => cleanDoc(raw) ?? applyDefaults(newDoc(), store.defaults),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [raw]
  )
  const update = (patch: Partial<TDoc>) => setRaw({ ...doc, ...patch })
  const totals = useMemo(() => calcTotals(doc), [doc])
  const bad = useMemo(() => unsupportedChars(doc), [doc])
  const isQuote = doc.kind === "quote"
  const money = (n: number) => formatDocMoney(n, doc.currency)

  const setItem = (id: string, patch: Partial<TItem>) =>
    update({ items: doc.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) })
  const addItem = () => {
    const item = newItem()
    setFocusId(item.id)
    update({ items: [...doc.items, item] })
  }
  const removeItem = (id: string) => {
    const items = doc.items.filter((i) => i.id !== id)
    update({ items: items.length ? items : [newItem()] })
  }

  const persist = (next: TDraftStore, message: string) => {
    setStore(next)
    const err = saveDraftStore(next)
    if (err) toast.error(err)
    else toast.success(message)
  }

  const saveDraft = () => {
    const name = `${doc.number || "Untitled"}${doc.to.name ? ` - ${doc.to.name}` : ""}`
    const id = draftId && store.drafts.some((d) => d.id === draftId) ? draftId : newId()
    const draft = { id, name, savedAt: new Date().toISOString(), doc }
    const drafts = store.drafts.some((d) => d.id === id)
      ? store.drafts.map((d) => (d.id === id ? draft : d))
      : [draft, ...store.drafts]
    setDraftId(id)
    persist({ ...store, drafts }, `Saved "${name}"`)
  }

  const loadDraft = (id: string) => {
    const d = store.drafts.find((x) => x.id === id)
    if (!d) return
    setRaw(d.doc)
    setDraftId(id)
    toast.success(`Opened "${d.name}"`)
  }

  const deleteDraft = (id: string) => {
    persist({ ...store, drafts: store.drafts.filter((d) => d.id !== id) }, "Draft deleted")
    if (id === draftId) setDraftId("")
  }

  const saveDefaults = () =>
    persist(
      { ...store, defaults: { from: doc.from, logo: doc.logo, currency: doc.currency, terms: doc.terms } },
      "Your details, logo and terms will prefill new documents"
    )

  const fresh = () => {
    setRaw(applyDefaults(newDoc(), store.defaults))
    setDraftId("")
  }

  const download = async () => {
    if (!totals.valid) {
      toast.error("Fix the numbers marked in red before exporting.")
      return
    }
    setBusy(true)
    try {
      downloadBlob(await buildPdf(doc), docFileName(doc))
      toast.success("PDF saved. It was built in your browser.")
    } catch {
      toast.error("Could not build the PDF. Check the logo and text, then try again.")
    } finally {
      setBusy(false)
    }
  }

  const onLogo = async (file: File | undefined) => {
    if (!file) return
    try {
      update({ logo: await processLogo(file) })
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not use that image.")
    }
  }

  const numInvalid = (v: string) => v.trim() !== "" && !Number.isFinite(Number(v.replace(/,/g, "")))

  return (
    <div className="h-full min-h-0">
      <HeaderActions>
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={doc.kind}
          onValueChange={(v) => {
            if (!v) return
            update({
              kind: v as TDoc["kind"],
              number: doc.number.replace(/^(INV|QUO)/, v === "quote" ? "QUO" : "INV"),
            })
          }}
          aria-label="Document type"
        >
          <ToggleGroupItem value="invoice">Invoice</ToggleGroupItem>
          <ToggleGroupItem value="quote">Quote</ToggleGroupItem>
        </ToggleGroup>
        <Combobox
          options={options}
          value={doc.currency}
          onValueChange={(c) => update({ currency: c })}
          searchPlaceholder="Search currency"
          emptyText="No currency found."
          className="h-8 w-44"
          id="invoice-currency"
        />
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="sm">
              <FolderOpen /> Drafts
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 space-y-3 p-3">
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="flex-1" onClick={saveDraft}>
                <Save /> Save draft
              </Button>
              <Button size="sm" variant="outline" className="flex-1" onClick={fresh}>
                <FilePlus /> New
              </Button>
            </div>
            <Button size="sm" variant="ghost" className="w-full justify-start" onClick={saveDefaults}>
              Use my details and terms for new documents
            </Button>
            <Separator />
            {store.drafts.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No saved drafts. The document you are editing is kept on this device automatically.
              </p>
            ) : (
              <ul className="max-h-60 space-y-0.5 overflow-y-auto">
                {store.drafts.map((d) => (
                  <li key={d.id} className="flex items-center gap-1">
                    <Button
                      variant={d.id === draftId ? "secondary" : "ghost"}
                      size="sm"
                      className="min-w-0 flex-1 justify-start"
                      onClick={() => loadDraft(d.id)}
                    >
                      <FileText />
                      <span className="truncate">{d.name}</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      aria-label={`Delete draft ${d.name}`}
                      onClick={() => deleteDraft(d.id)}
                    >
                      <Trash2 />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </PopoverContent>
        </Popover>
        <Button size="sm" onClick={download} disabled={busy}>
          {busy ? <Spinner /> : <Download />} PDF
        </Button>
      </HeaderActions>

      <ResizablePanelGroup orientation="horizontal" className="h-full">
        <ResizablePanel defaultSize={46} minSize={32}>
          <div className="h-full space-y-6 overflow-y-auto p-5">
            <div className="grid grid-cols-3 gap-3">
              <Field>
                <FieldLabel htmlFor="inv-number" className="text-xs text-muted-foreground">
                  {isQuote ? "Quote" : "Invoice"} number
                </FieldLabel>
                <Input id="inv-number" value={doc.number} onChange={(e) => update({ number: e.target.value })} />
              </Field>
              <Field>
                <FieldLabel htmlFor="inv-issued" className="text-xs text-muted-foreground">Issued</FieldLabel>
                <Input id="inv-issued" type="date" value={doc.issueDate} onChange={(e) => update({ issueDate: e.target.value })} />
              </Field>
              <Field>
                <FieldLabel htmlFor="inv-due" className="text-xs text-muted-foreground">
                  {isQuote ? "Valid until" : "Due"}
                </FieldLabel>
                <Input id="inv-due" type="date" value={doc.dueDate} onChange={(e) => update({ dueDate: e.target.value })} />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-5">
              <PartyFields idPrefix="from" title="From" value={doc.from} onChange={(from) => update({ from })}>
                <div className="flex items-center gap-2">
                  {doc.logo ? (
                    <>
                      <img src={doc.logo.dataUrl} alt="Logo" className="h-8 max-w-24 rounded border bg-white object-contain p-0.5" />
                      <Button variant="ghost" size="sm" onClick={() => update({ logo: null })}>
                        <X /> Remove logo
                      </Button>
                    </>
                  ) : (
                    <Button variant="outline" size="sm" onClick={() => logoRef.current?.click()}>
                      <ImagePlus /> Add logo
                    </Button>
                  )}
                  <input
                    ref={logoRef}
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    tabIndex={-1}
                    aria-label="Upload logo"
                    onChange={(e) => {
                      onLogo(e.target.files?.[0])
                      e.target.value = ""
                    }}
                  />
                </div>
              </PartyFields>
              <PartyFields
                idPrefix="to"
                title={isQuote ? "Prepared for" : "Bill to"}
                value={doc.to}
                onChange={(to) => update({ to })}
              />
            </div>

            <section aria-label="Line items" className="space-y-2">
              <h3 className="text-sm font-medium">Items</h3>
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Description</TableHead>
                      <TableHead className="w-16 text-right">Qty</TableHead>
                      <TableHead className="w-24 text-right">Price</TableHead>
                      <TableHead className="w-16 text-right">Tax %</TableHead>
                      <TableHead className="w-24 text-right">Amount</TableHead>
                      <TableHead className="w-8">
                        <span className="sr-only">Remove</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {totals.lines.map((l, idx) => {
                      const last = idx === doc.items.length - 1
                      const enterAdds = (e: React.KeyboardEvent) => {
                        if (e.key === "Enter" && last) {
                          e.preventDefault()
                          addItem()
                        }
                      }
                      return (
                        <TableRow key={l.item.id}>
                          <TableCell className="p-1">
                            <Input
                              aria-label={`Item ${idx + 1} description`}
                              className="h-8 px-2"
                              value={l.item.description}
                              autoFocus={l.item.id === focusId}
                              placeholder="Design work"
                              onChange={(e) => setItem(l.item.id, { description: e.target.value })}
                              onKeyDown={enterAdds}
                            />
                          </TableCell>
                          <TableCell className="p-1">
                            <Input
                              aria-label={`Item ${idx + 1} quantity`}
                              inputMode="decimal"
                              className={`${cell} text-right`}
                              value={l.item.qty}
                              aria-invalid={numInvalid(l.item.qty) || undefined}
                              onChange={(e) => setItem(l.item.id, { qty: e.target.value })}
                              onKeyDown={enterAdds}
                            />
                          </TableCell>
                          <TableCell className="p-1">
                            <Input
                              aria-label={`Item ${idx + 1} unit price`}
                              inputMode="decimal"
                              className={`${cell} text-right`}
                              value={l.item.price}
                              placeholder="0.00"
                              aria-invalid={numInvalid(l.item.price) || undefined}
                              onChange={(e) => setItem(l.item.id, { price: e.target.value })}
                              onKeyDown={enterAdds}
                            />
                          </TableCell>
                          <TableCell className="p-1">
                            <Input
                              aria-label={`Item ${idx + 1} tax percent`}
                              inputMode="decimal"
                              className={`${cell} text-right`}
                              value={l.item.tax}
                              aria-invalid={numInvalid(l.item.tax) || undefined}
                              onChange={(e) => setItem(l.item.id, { tax: e.target.value })}
                              onKeyDown={enterAdds}
                            />
                          </TableCell>
                          <TableCell className="px-2 text-right text-sm whitespace-nowrap tabular-nums">
                            {money(l.net)}
                          </TableCell>
                          <TableCell className="p-1">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="size-7"
                                  aria-label={`Remove item ${idx + 1}`}
                                  onClick={() => removeItem(l.item.id)}
                                >
                                  <X />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Remove</TooltipContent>
                            </Tooltip>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
              <Button variant="outline" size="sm" onClick={addItem}>
                <Plus /> Add item
              </Button>
            </section>

            <section aria-label="Adjustments" className="grid grid-cols-2 gap-3">
              <Field>
                <FieldLabel htmlFor="inv-discount" className="text-xs text-muted-foreground">Discount</FieldLabel>
                <div className="flex gap-2">
                  <Select value={doc.discountType} onValueChange={(v) => update({ discountType: v as TDoc["discountType"] })}>
                    <SelectTrigger className="w-20 shrink-0" aria-label="Discount type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percent">%</SelectItem>
                      <SelectItem value="amount">Amount</SelectItem>
                    </SelectContent>
                  </Select>
                  <InputGroup>
                    <InputGroupInput
                      id="inv-discount"
                      inputMode="decimal"
                      className="tabular-nums"
                      value={doc.discount}
                      aria-invalid={numInvalid(doc.discount) || undefined}
                      onChange={(e) => update({ discount: e.target.value })}
                    />
                    <InputGroupAddon align="inline-end">
                      <InputGroupText>{doc.discountType === "percent" ? "%" : doc.currency}</InputGroupText>
                    </InputGroupAddon>
                  </InputGroup>
                </div>
              </Field>
              <Field>
                <FieldLabel htmlFor="inv-ship" className="text-xs text-muted-foreground">Shipping</FieldLabel>
                <InputGroup>
                  <InputGroupInput
                    id="inv-ship"
                    inputMode="decimal"
                    className="tabular-nums"
                    value={doc.shipping}
                    aria-invalid={numInvalid(doc.shipping) || undefined}
                    onChange={(e) => update({ shipping: e.target.value })}
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupText>{doc.currency}</InputGroupText>
                  </InputGroupAddon>
                </InputGroup>
              </Field>
            </section>

            <section aria-label="Notes" className="space-y-3">
              <Field>
                <FieldLabel htmlFor="inv-notes" className="text-xs text-muted-foreground">Notes</FieldLabel>
                <Textarea id="inv-notes" rows={2} className="min-h-0 resize-none" value={doc.notes} onChange={(e) => update({ notes: e.target.value })} placeholder="Thank you for your business." />
              </Field>
              <Field>
                <FieldLabel htmlFor="inv-terms" className="text-xs text-muted-foreground">Payment terms</FieldLabel>
                <Textarea id="inv-terms" rows={2} className="min-h-0 resize-none" value={doc.terms} onChange={(e) => update({ terms: e.target.value })} placeholder="Bank details, payment link, late fees" />
              </Field>
              {!isQuote && (
                <div className="flex items-center gap-2">
                  <Switch id="inv-paid" checked={doc.paid} onCheckedChange={(paid) => update({ paid })} />
                  <Label htmlFor="inv-paid">Stamp as paid</Label>
                </div>
              )}
            </section>
          </div>
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={54} minSize={30}>
          <div className="h-full space-y-3 overflow-y-auto bg-muted/40 p-6">
            {!totals.valid && (
              <Alert variant="destructive">
                <TriangleAlert />
                <AlertDescription>
                  Some quantities, prices, tax rates, discount or shipping are not numbers. Totals
                  ignore them until fixed.
                </AlertDescription>
              </Alert>
            )}
            {bad.length > 0 && (
              <Alert>
                <TriangleAlert />
                <AlertDescription>
                  The PDF uses built-in fonts that cannot draw: {bad.slice(0, 12).join(" ")}
                  {bad.length > 12 ? " ..." : ""}. Use Latin characters in the PDF.
                </AlertDescription>
              </Alert>
            )}
            <Paper doc={doc} />
            <p className="text-center text-xs text-muted-foreground">
              Built and saved in this browser. Nothing is uploaded.
            </p>
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  )
}
