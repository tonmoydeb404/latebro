import {
  TDoc,
  TParty,
  calcTotals,
  formatDocMoney,
  formatPctText,
  formatQty,
} from "./invoice-generator-model";

const MARGIN = 16;
const PAGE_W = 210;
const PAGE_H = 297;
const CONTENT_W = PAGE_W - MARGIN * 2;

const partyLines = (p: TParty): string[] => [
  ...(p.name ? [p.name] : []),
  ...p.address.split(/\r?\n/).filter(Boolean),
  ...(p.email ? [p.email] : []),
  ...(p.taxId ? [`Tax/VAT no: ${p.taxId}`] : []),
];

export const docFileName = (doc: TDoc): string => {
  const base = (doc.number || doc.kind).replace(/[^\w.-]+/g, "_");
  return `${base}.pdf`;
};

/** Builds an A4 PDF with built-in fonts. Returns the PDF as a Blob. */
export const buildPdf = async (doc: TDoc): Promise<Blob> => {
  const [{ jsPDF }, autoTableMod] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const autoTable = autoTableMod.default;
  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const t = calcTotals(doc);
  const money = (n: number) => formatDocMoney(n, doc.currency);
  const isQuote = doc.kind === "quote";
  const MUTED = 110;

  pdf.setProperties({ title: `${isQuote ? "Quote" : "Invoice"} ${doc.number}` });

  // Header: logo left, title right.
  let y = MARGIN;
  let logoBottom = y;
  if (doc.logo) {
    const maxW = 50;
    const maxH = 20;
    const scale = Math.min(maxW / doc.logo.width, maxH / doc.logo.height);
    const w = doc.logo.width * scale;
    const h = doc.logo.height * scale;
    try {
      pdf.addImage(doc.logo.dataUrl, "PNG", MARGIN, y, w, h);
      logoBottom = y + h;
    } catch {
      /* unreadable logo: skip it rather than failing the export */
    }
  }
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(24);
  pdf.setTextColor(30);
  pdf.text(isQuote ? "QUOTE" : "INVOICE", PAGE_W - MARGIN, y + 7, { align: "right" });
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.setTextColor(MUTED);
  if (doc.number) pdf.text(`# ${doc.number}`, PAGE_W - MARGIN, y + 13, { align: "right" });
  y = Math.max(logoBottom, y + 16) + 8;

  // From / To / Dates in three columns.
  const colW = CONTENT_W / 3;
  const block = (x: number, heading: string, lines: string[]) => {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(MUTED);
    pdf.text(heading.toUpperCase(), x, y);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.setTextColor(30);
    const wrapped = lines.flatMap((l) => pdf.splitTextToSize(l, colW - 4) as string[]);
    pdf.text(wrapped, x, y + 5);
    return y + 5 + wrapped.length * 4.6;
  };
  const b1 = block(MARGIN, "From", partyLines(doc.from));
  const b2 = block(MARGIN + colW, isQuote ? "Prepared for" : "Bill to", partyLines(doc.to));
  const dates = [`Issued: ${doc.issueDate || "-"}`];
  if (doc.dueDate) dates.push(`${isQuote ? "Valid until" : "Due"}: ${doc.dueDate}`);
  dates.push(`Currency: ${doc.currency}`);
  const b3 = block(MARGIN + colW * 2, "Details", dates);
  y = Math.max(b1, b2, b3) + 6;

  // Line items.
  const body = t.lines.map((l) => [
    l.item.description || "-",
    formatQty(l.item.qty),
    money(Number(l.item.price.replace(/,/g, "")) || 0),
    formatPctText(l.item.tax || "0"),
    money(l.net),
  ]);
  autoTable(pdf, {
    startY: y,
    margin: { left: MARGIN, right: MARGIN, bottom: 20 },
    head: [["Description", "Qty", "Unit price", "Tax", "Amount"]],
    body,
    theme: "striped",
    styles: { font: "helvetica", fontSize: 9, cellPadding: 2.5, textColor: 30 },
    headStyles: { fillColor: [40, 40, 40], textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [247, 247, 247] },
    columnStyles: {
      0: { cellWidth: "auto" },
      1: { halign: "right", cellWidth: 18 },
      2: { halign: "right", cellWidth: 30 },
      3: { halign: "right", cellWidth: 16 },
      4: { halign: "right", cellWidth: 32 },
    },
    showHead: "everyPage",
  });
  const tableEnd = (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  y = tableEnd + 8;

  const ensure = (needed: number) => {
    if (y + needed > PAGE_H - 20) {
      pdf.addPage();
      y = MARGIN;
    }
  };

  // Totals block, right aligned.
  const rows: [string, string, boolean?][] = [["Subtotal", money(t.subtotal)]];
  if (t.discount > 0) {
    const label =
      doc.discountType === "percent" ? `Discount (${formatPctText(doc.discount)})` : "Discount";
    rows.push([label, `-${money(t.discount)}`]);
  }
  for (const g of t.taxGroups) {
    if (g.rate > 0) rows.push([`Tax ${formatPctText(String(g.rate))} on ${money(g.base)}`, money(g.tax)]);
  }
  if (t.shipping > 0) rows.push(["Shipping", money(t.shipping)]);
  rows.push([isQuote ? "Total" : "Total due", money(t.total), true]);
  ensure(rows.length * 6 + 10);
  const labelX = PAGE_W - MARGIN - 80;
  for (const [label, value, strong] of rows) {
    pdf.setFont("helvetica", strong ? "bold" : "normal");
    pdf.setFontSize(strong ? 12 : 10);
    pdf.setTextColor(strong ? 30 : 70);
    if (strong) {
      pdf.setDrawColor(40);
      pdf.line(labelX, y - 4.5, PAGE_W - MARGIN, y - 4.5);
      y += 1;
    }
    pdf.text(label, labelX, y);
    pdf.text(value, PAGE_W - MARGIN, y, { align: "right" });
    y += strong ? 8 : 6;
  }

  // Notes and payment terms.
  const textSection = (heading: string, text: string) => {
    if (!text.trim()) return;
    const lines = pdf.splitTextToSize(text, CONTENT_W) as string[];
    ensure(10);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(MUTED);
    pdf.text(heading.toUpperCase(), MARGIN, y);
    y += 5;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9.5);
    pdf.setTextColor(50);
    for (const line of lines) {
      ensure(5);
      pdf.text(line, MARGIN, y);
      y += 4.6;
    }
    y += 4;
  };
  y += 4;
  textSection("Notes", doc.notes);
  textSection("Payment terms", doc.terms);

  // Page numbers.
  const pages = pdf.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    pdf.setPage(i);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(MUTED);
    pdf.text(`Page ${i} of ${pages}`, PAGE_W / 2, PAGE_H - 10, { align: "center" });
  }

  // PAID stamp on the first page.
  if (doc.paid && !isQuote) {
    pdf.setPage(1);
    pdf.saveGraphicsState();
    const GState = (pdf as unknown as { GState: new (o: { opacity: number }) => object }).GState;
    pdf.setGState(new GState({ opacity: 0.35 }) as Parameters<typeof pdf.setGState>[0]);
    pdf.setTextColor(30, 150, 60);
    pdf.setDrawColor(30, 150, 60);
    pdf.setLineWidth(1.2);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(60);
    pdf.text("PAID", 105, 150, { align: "center", angle: 20 });
    pdf.restoreGraphicsState();
  }

  return pdf.output("blob");
};
