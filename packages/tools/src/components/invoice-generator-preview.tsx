import {
  TDoc,
  TParty,
  calcTotals,
  formatDocMoney,
  formatPctText,
  formatQty,
} from "@workspace/tools/lib/invoice-generator-model";

const Party = ({ heading, p }: { heading: string; p: TParty }) => (
  <div className="min-w-0">
    <div className="text-[10px] font-bold uppercase tracking-wide text-neutral-500">{heading}</div>
    {p.name && <div className="font-semibold">{p.name}</div>}
    {p.address && <div className="whitespace-pre-line break-words">{p.address}</div>}
    {p.email && <div className="break-all">{p.email}</div>}
    {p.taxId && <div>Tax/VAT no: {p.taxId}</div>}
  </div>
);

/** On-screen approximation of the PDF. White "paper" colours are intentional. */
export const InvoicePreview = ({ doc }: { doc: TDoc }) => {
  const t = calcTotals(doc);
  const money = (n: number) => formatDocMoney(n, doc.currency);
  const isQuote = doc.kind === "quote";
  return (
    <div className="relative mx-auto w-full max-w-[794px] overflow-hidden rounded-md border bg-white p-8 text-xs leading-relaxed text-neutral-900 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div className="h-14 w-40">
          {doc.logo && (
            <img src={doc.logo.dataUrl} alt="Logo" className="max-h-14 max-w-40 object-contain object-left" />
          )}
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold">{isQuote ? "QUOTE" : "INVOICE"}</div>
          {doc.number && <div className="text-neutral-500"># {doc.number}</div>}
        </div>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-4">
        <Party heading="From" p={doc.from} />
        <Party heading={isQuote ? "Prepared for" : "Bill to"} p={doc.to} />
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wide text-neutral-500">Details</div>
          <div>Issued: {doc.issueDate || "-"}</div>
          {doc.dueDate && <div>{isQuote ? "Valid until" : "Due"}: {doc.dueDate}</div>}
          <div>Currency: {doc.currency}</div>
        </div>
      </div>
      <table className="mt-5 w-full border-collapse">
        <thead>
          <tr className="bg-neutral-800 text-left text-white">
            <th className="p-2">Description</th>
            <th className="p-2 text-right">Qty</th>
            <th className="p-2 text-right">Unit price</th>
            <th className="p-2 text-right">Tax</th>
            <th className="p-2 text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {t.lines.map((l, i) => (
            <tr key={l.item.id} className={i % 2 ? "bg-neutral-50" : ""}>
              <td className="whitespace-pre-line break-words p-2">{l.item.description || "-"}</td>
              <td className="p-2 text-right">{formatQty(l.item.qty)}</td>
              <td className="whitespace-nowrap p-2 text-right">{money(Number(l.item.price.replace(/,/g, "")) || 0)}</td>
              <td className="p-2 text-right">{formatPctText(l.item.tax || "0")}</td>
              <td className="whitespace-nowrap p-2 text-right">{money(l.net)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="ml-auto mt-4 w-72 space-y-1">
        <Row label="Subtotal" value={money(t.subtotal)} />
        {t.discount > 0 && (
          <Row
            label={doc.discountType === "percent" ? `Discount (${formatPctText(doc.discount)})` : "Discount"}
            value={`-${money(t.discount)}`}
          />
        )}
        {t.taxGroups.filter((g) => g.rate > 0).map((g) => (
          <Row key={g.rate} label={`Tax ${formatPctText(String(g.rate))}`} value={money(g.tax)} />
        ))}
        {t.shipping > 0 && <Row label="Shipping" value={money(t.shipping)} />}
        <div className="flex justify-between border-t border-neutral-800 pt-2 text-sm font-bold">
          <span>{isQuote ? "Total" : "Total due"}</span>
          <span>{money(t.total)}</span>
        </div>
      </div>
      {doc.notes.trim() && (
        <div className="mt-6">
          <div className="text-[10px] font-bold uppercase tracking-wide text-neutral-500">Notes</div>
          <div className="whitespace-pre-line break-words">{doc.notes}</div>
        </div>
      )}
      {doc.terms.trim() && (
        <div className="mt-4">
          <div className="text-[10px] font-bold uppercase tracking-wide text-neutral-500">Payment terms</div>
          <div className="whitespace-pre-line break-words">{doc.terms}</div>
        </div>
      )}
      {doc.paid && !isQuote && (
        <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-[20deg] rounded-lg border-4 border-green-600/40 px-6 py-1 text-6xl font-extrabold text-green-600/40">
          PAID
        </div>
      )}
    </div>
  );
};

const Row = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between gap-3 text-neutral-700">
    <span>{label}</span>
    <span className="whitespace-nowrap">{value}</span>
  </div>
);
