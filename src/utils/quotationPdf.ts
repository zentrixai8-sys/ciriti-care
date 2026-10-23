import { jsPDF } from 'jspdf';
import logoUrl from '../assets/images/criti_care_full_logo.jpg';

// Generate a clean, branded quotation PDF (as a Blob) with the company logo.
// Standard PDF fonts have no ₹ glyph, so amounts use "Rs.".

export interface QuotationPdfData {
  quotationNo?: string;
  quotationDate?: string | Date;
  customer?: { customerName?: string; city?: string };
  salesPerson?: string;
  products?: { productName?: string; hsnCode?: string; quantity?: number; price?: number; total?: number }[];
  otherCharges?: { title?: string; amount?: number }[];
  taxSummary?: { subTotal?: number; gstPercentage?: number; taxAmount?: number; otherChargeTotal?: number; grandTotal?: number };
  validity?: { days?: number; expiryDate?: string | Date };
  termsAndConditions?: string | { term?: string }[];
}

const money = (n: unknown) => {
  const v = Number(n) || 0;
  return `Rs. ${v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};
const dateStr = (v: unknown) => {
  if (!v) return '-';
  const d = new Date(v as string);
  return isNaN(d.getTime()) ? String(v) : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

let logoImg: HTMLImageElement | null = null;
async function getLogo(): Promise<HTMLImageElement | null> {
  if (logoImg) return logoImg;
  try {
    const img = new Image();
    img.src = logoUrl;
    await img.decode();
    logoImg = img;
    return img;
  } catch {
    return null;
  }
}

export async function generateQuotationPdf(data: QuotationPdfData): Promise<Blob> {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 14;
  const NAVY: [number, number, number] = [10, 19, 36];
  let y = 0;

  // ── Header: logo + QUOTATION + accent ──
  const logo = await getLogo();
  if (logo) {
    const maxH = 17, maxW = 78;
    let w = maxH * (logo.naturalWidth / logo.naturalHeight);
    let h = maxH;
    if (w > maxW) { w = maxW; h = maxW * (logo.naturalHeight / logo.naturalWidth); }
    doc.addImage(logo, 'JPEG', M, 11, w, h);
  } else {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.setTextColor(...NAVY);
    doc.text('CRITI CARE MEDICAL EQUIPMENTS', M, 20);
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(...NAVY);
  doc.text('QUOTATION', W - M, 22, { align: 'right' });
  // accent bar
  doc.setFillColor(...NAVY);
  doc.rect(M, 31, W - 2 * M, 1.3, 'F');

  // ── Meta ──
  y = 42;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(`Quotation No: ${data.quotationNo || '-'}`, M, y);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Date: ${dateStr(data.quotationDate)}`, W - M, y, { align: 'right' });
  if (data.validity?.expiryDate) {
    y += 5.5;
    doc.text(`Valid till: ${dateStr(data.validity.expiryDate)}`, W - M, y, { align: 'right' });
  }

  // ── Bill to / Sales person ──
  y += 9;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text('BILL TO', M, y);
  doc.text('SALES PERSON', W / 2, y);
  y += 5;
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(data.customer?.customerName || '-', M, y);
  doc.text(data.salesPerson || '-', W / 2, y);
  if (data.customer?.city) {
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(data.customer.city, M, y);
  }

  // ── Items table ──
  y += 10;
  const idxX = M + 2, productX = M + 9, hsnX = M + 88;
  const qtyR = M + 116, rateR = M + 150, amtR = W - M - 2;
  const productW = hsnX - productX - 3;

  doc.setFillColor(...NAVY);
  doc.rect(M, y - 5.5, W - 2 * M, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text('#', idxX, y);
  doc.text('PRODUCT', productX, y);
  doc.text('HSN', hsnX, y);
  doc.text('QTY', qtyR, y, { align: 'right' });
  doc.text('RATE', rateR, y, { align: 'right' });
  doc.text('AMOUNT', amtR, y, { align: 'right' });
  y += 6.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  (data.products || []).forEach((p, i) => {
    if (y > 250) { doc.addPage(); y = 22; }
    const amount = p.total != null ? p.total : (Number(p.quantity) || 0) * (Number(p.price) || 0);
    const nameLines = doc.splitTextToSize(String(p.productName || '-'), productW);
    const rowH = Math.max(7, nameLines.length * 4.4 + 2.5);
    if (i % 2 === 1) { doc.setFillColor(248, 250, 252); doc.rect(M, y - 4.5, W - 2 * M, rowH, 'F'); }
    doc.setTextColor(30, 41, 59);
    doc.text(String(i + 1), idxX, y);
    doc.text(nameLines, productX, y);
    doc.text(String(p.hsnCode || '-'), hsnX, y);
    doc.text(String(p.quantity ?? '-'), qtyR, y, { align: 'right' });
    doc.text(money(p.price), rateR, y, { align: 'right' });
    doc.text(money(amount), amtR, y, { align: 'right' });
    y += rowH;
  });
  doc.setDrawColor(203, 213, 225);
  doc.line(M, y - 2, W - M, y - 2);

  // ── Totals ──
  y += 6;
  const t = data.taxSummary || {};
  const labelX = W - M - 62;
  const totalLine = (label: string, val: string, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(bold ? 11.5 : 9.5);
    if (bold) doc.setTextColor(...NAVY); else doc.setTextColor(71, 85, 105);
    doc.text(label, labelX, y);
    doc.text(val, amtR, y, { align: 'right' });
    y += bold ? 7.5 : 6;
  };
  totalLine('Subtotal', money(t.subTotal));
  (data.otherCharges || []).forEach((c) => totalLine(c.title || 'Charge', money(c.amount)));
  if (t.taxAmount != null) totalLine(`GST (${t.gstPercentage ?? 0}%)`, money(t.taxAmount));
  doc.setDrawColor(203, 213, 225);
  doc.line(labelX, y - 2.5, amtR, y - 2.5);
  y += 2;
  // grand total highlight band
  doc.setFillColor(238, 242, 255);
  doc.rect(labelX - 3, y - 5.5, amtR - labelX + 5, 9, 'F');
  totalLine('Grand Total', money(t.grandTotal), true);

  // ── Terms ──
  const termsStr = Array.isArray(data.termsAndConditions)
    ? (data.termsAndConditions as { term?: string }[]).map((x) => (typeof x === 'string' ? x : x?.term ?? '')).filter(Boolean).join('\n')
    : (data.termsAndConditions || '');
  if (termsStr) {
    y += 8;
    if (y > 258) { doc.addPage(); y = 22; }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('TERMS & CONDITIONS', M, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    const termLines = doc.splitTextToSize(termsStr, W - 2 * M);
    doc.text(termLines, M, y);
  }

  // ── Footer ──
  doc.setDrawColor(226, 232, 240);
  doc.line(M, H - 16, W - M, H - 16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text('This is a system-generated quotation from Criti Care Medical Equipments.', M, H - 10);
  doc.text('Thank you for your business!', W - M, H - 10, { align: 'right' });

  return doc.output('blob');
}
