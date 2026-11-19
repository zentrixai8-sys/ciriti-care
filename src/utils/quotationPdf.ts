import { jsPDF } from 'jspdf';
import logoUrl from '../assets/images/criti_care_full_logo.jpg';
import type { QuotationSignature } from './quotationSignature';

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
  signature?: QuotationSignature | null;
}

// The authorised partner brands already displayed on the company website.
const partners = [
  ['fujifilm', 'FUJIFILM'], ['fisher_paykel', 'Fisher & Paykel'],
  ['cardiolabs', 'Cardiolabs'], ['contec', 'CONTEC'],
  ['lifeline', 'Life Line Biz'], ['zeal', 'Zeal Medical'],
  ['plenumtek', 'Plenumtek'], ['medinain', 'MEDINAIN'],
  ['yonker', 'Yonker'], ['shalya', 'Shalya'],
  ['nebula', 'Nebula'], ['youwell', 'Youwell'],
] as const;
const imageCache = new Map<string, Promise<HTMLImageElement | null>>();
function loadImage(url: string): Promise<HTMLImageElement | null> {
  const cached = imageCache.get(url);
  if (cached) return cached;
  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const image = new Image();
    const timeout = window.setTimeout(() => { imageCache.delete(url); resolve(null); }, 8000);
    image.onload = () => { clearTimeout(timeout); resolve(image); };
    image.onerror = () => { clearTimeout(timeout); imageCache.delete(url); resolve(null); };
    image.src = url;
  });
  imageCache.set(url, promise);
  return promise;
}

const money = (value: unknown) => `Rs. ${(Number(value) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const dateStr = (value: unknown) => {
  if (!value) return '-';
  const date = new Date(value as string);
  return isNaN(date.getTime()) ? '-' : date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

function fadedLogo(image: HTMLImageElement): string {
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 520 / image.naturalWidth, 180 / image.naturalHeight);
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not prepare partner logos for the PDF.');
  context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height);
  context.globalAlpha = 0.28;
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/png');
}

export async function generateQuotationPdf(data: QuotationPdfData): Promise<Blob> {
  const [logo, partnerImages, signatureImage] = await Promise.all([
    loadImage(logoUrl),
    Promise.all(partners.map(async ([file, name]) => {
      const image = await loadImage(`${import.meta.env.BASE_URL}logos/trimmed/${file}.webp`);
      return { name, image, png: image ? fadedLogo(image) : null };
    })),
    data.signature?.imageData ? loadImage(data.signature.imageData) : Promise.resolve(null),
  ]);
  if (data.signature?.imageData) imageCache.delete(data.signature.imageData);
  if (data.signature?.imageData && !signatureImage) throw new Error('Could not load the saved signature. Please try generating the PDF again.');
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
  const M = 14, bottom = H - 47;
  const NAVY: [number, number, number] = [10, 19, 36];
  let y = 42;
  const nextPage = () => {
    doc.addPage(); y = 22;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...NAVY);
    doc.text(`QUOTATION ${data.quotationNo || ''} - continued`, M, 13);
  };
  const ensureSpace = (height: number) => { if (y + height > bottom) nextPage(); };
  const fitImage = (image: HTMLImageElement, maxW: number, maxH: number) => {
    const scale = Math.min(maxW / image.naturalWidth, maxH / image.naturalHeight);
    return [image.naturalWidth * scale, image.naturalHeight * scale];
  };

  if (logo) {
    const [w, h] = fitImage(logo, 78, 17); doc.addImage(logo, 'JPEG', M, 11, w, h);
  } else {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(...NAVY);
    doc.text('CRITI CARE MEDICAL EQUIPMENTS', M, 20);
  }
  doc.setFont('helvetica', 'bold'); doc.setFontSize(22); doc.setTextColor(...NAVY);
  doc.text('QUOTATION', W - M, 22, { align: 'right' });
  doc.setFillColor(...NAVY); doc.rect(M, 31, W - 2 * M, 1.3, 'F');
  doc.setFontSize(10); doc.text(`Quotation No: ${data.quotationNo || '-'}`, M, y);
  doc.setFont('helvetica', 'normal'); doc.setTextColor(71, 85, 105);
  doc.text(`Date: ${dateStr(data.quotationDate)}`, W - M, y, { align: 'right' });
  if (data.validity?.expiryDate) { y += 5.5; doc.text(`Valid till: ${dateStr(data.validity.expiryDate)}`, W - M, y, { align: 'right' }); }

  y += 9;
  doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.setTextColor(100, 116, 139);
  doc.text('BILL TO', M, y); doc.text('SALES PERSON', W / 2, y);
  y += 5;
  doc.setFontSize(11); doc.setTextColor(...NAVY);
  const customerLines = doc.splitTextToSize(data.customer?.customerName || '-', W / 2 - M - 7);
  const salespersonLines = doc.splitTextToSize(data.salesPerson || '-', W / 2 - M);
  doc.text(customerLines, M, y); doc.text(salespersonLines, W / 2, y);
  y += Math.max(customerLines.length, salespersonLines.length) * 4.5;
  if (data.customer?.city) {
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(100, 116, 139);
    const cityLines = doc.splitTextToSize(data.customer.city, W / 2 - M - 7);
    doc.text(cityLines, M, y); y += cityLines.length * 4;
  }

  y += 7;
  const idxX = M + 2, productX = M + 9, hsnX = M + 88;
  const qtyR = M + 116, rateR = M + 150, amtR = W - M - 2;
  const tableHeader = () => {
    doc.setFillColor(...NAVY); doc.rect(M, y - 5.5, W - 2 * M, 8, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.setTextColor(255, 255, 255);
    doc.text('#', idxX, y); doc.text('PRODUCT', productX, y); doc.text('HSN', hsnX, y);
    doc.text('QTY', qtyR, y, { align: 'right' }); doc.text('RATE', rateR, y, { align: 'right' });
    doc.text('AMOUNT', amtR, y, { align: 'right' }); y += 6.5;
  };
  tableHeader();
  (data.products || []).forEach((product, index) => {
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
    const names: string[] = doc.splitTextToSize(String(product.productName || '-'), hsnX - productX - 3);
    const codes: string[] = doc.splitTextToSize(String(product.hsnCode || '-'), 19);
    let offset = 0;
    while (offset < Math.max(names.length, codes.length)) {
      if (y + 7 > bottom) { nextPage(); tableHeader(); }
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(30, 41, 59);
      const count = Math.max(1, Math.floor((bottom - y - 2.5) / 4.4));
      const nameLines = names.slice(offset, offset + count), codeLines = codes.slice(offset, offset + count);
      const rowH = Math.max(7, Math.max(nameLines.length, codeLines.length) * 4.4 + 2.5);
      if (index % 2 === 1) { doc.setFillColor(248, 250, 252); doc.rect(M, y - 4.5, W - 2 * M, rowH, 'F'); }
      if (!offset) {
        const amount = product.total ?? (Number(product.quantity) || 0) * (Number(product.price) || 0);
        doc.text(String(index + 1), idxX, y); doc.text(String(product.quantity ?? '-'), qtyR, y, { align: 'right' });
        doc.text(money(product.price), rateR, y, { align: 'right' }); doc.text(money(amount), amtR, y, { align: 'right' });
      }
      if (nameLines.length) doc.text(nameLines, productX, y);
      if (codeLines.length) doc.text(codeLines, hsnX, y);
      offset += count; y += rowH;
    }
  });
  doc.setDrawColor(203, 213, 225); doc.line(M, y - 2, W - M, y - 2);

  y += 6;
  const t = data.taxSummary || {}, labelX = W - M - 62;
  const totalLine = (label: string, value: string, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(bold ? 11 : 9.5);
    const lines: string[] = doc.splitTextToSize(label, 28);
    const height = Math.max(bold ? 9 : 6, lines.length * 4.2 + 2);
    ensureSpace(height);
    doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(bold ? 11 : 9.5);
    if (bold) { doc.setFillColor(238, 242, 255); doc.rect(labelX - 3, y - 5.5, amtR - labelX + 5, height, 'F'); }
    doc.setTextColor(...(bold ? NAVY : [71, 85, 105] as [number, number, number]));
    doc.text(lines, labelX, y); doc.text(value, amtR, y, { align: 'right' }); y += height;
  };
  ensureSpace(28);
  totalLine('Subtotal', money(t.subTotal));
  (data.otherCharges || []).forEach((charge) => totalLine(charge.title || 'Charge', money(charge.amount)));
  if (t.taxAmount != null) totalLine(`GST (${t.gstPercentage ?? 0}%)`, money(t.taxAmount));
  y += 2; totalLine('Grand Total', money(t.grandTotal), true);

  const terms = Array.isArray(data.termsAndConditions)
    ? data.termsAndConditions.map((term) => typeof term === 'string' ? term : term?.term || '').filter(Boolean).join('\n')
    : data.termsAndConditions || '';
  if (terms) {
    y += 8; ensureSpace(12);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.setTextColor(100, 116, 139);
    doc.text('TERMS & CONDITIONS', M, y); y += 5;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
    const lines: string[] = doc.splitTextToSize(terms, W - 2 * M);
    for (const line of lines) {
      ensureSpace(4.4); doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(71, 85, 105);
      doc.text(line, M, y); y += 4.4;
    }
  }

  if (data.signature && signatureImage) {
    // Reserve a separate block above the watermark band on the final page.
    const signatureTop = bottom - 37;
    if (y + 6 > signatureTop) nextPage();
    const x = W - M - 65, center = x + 32.5;
    const [w, h] = fitImage(signatureImage, 58, 15);
    doc.addImage(signatureImage, 'PNG', center - w / 2, signatureTop + 15 - h, w, h);
    doc.setDrawColor(148, 163, 184); doc.line(x, signatureTop + 17, W - M, signatureTop + 17);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...NAVY);
    const names: string[] = doc.splitTextToSize(data.signature.signedBy, 65);
    doc.text(names.slice(0, 2), center, signatureTop + 22, { align: 'center' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(100, 116, 139);
    doc.text('Salesperson signature', center, bottom - 6, { align: 'center' });
    doc.text(`Signed: ${dateStr(data.signature.signedAt)}`, center, bottom - 1, { align: 'center' });
  }

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(6.5); doc.setTextColor(165, 174, 185);
    doc.text('OUR PARTNER BRANDS', W / 2, H - 39, { align: 'center' });
    const cellW = (W - 2 * M) / 6;
    partnerImages.forEach(({ name, image, png }, index) => {
      const center = M + (index % 6 + 0.5) * cellW, top = H - 35 + Math.floor(index / 6) * 10;
      if (image && png) {
        const [w, h] = fitImage(image, 25, 6.8);
        doc.addImage(png, 'PNG', center - w / 2, top + (6.8 - h) / 2, w, h, `partner-${index}`);
      } else doc.text(name, center, top + 4, { align: 'center' });
    });
    doc.setDrawColor(226, 232, 240); doc.line(M, H - 12, W - M, H - 12);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(6.5); doc.setTextColor(148, 163, 184);
    doc.text('This is a system-generated quotation from Criti Care Medical Equipments.', M, H - 8);
    doc.text('Thank you for your business!', W - M, H - 8, { align: 'right' });
    if (pages > 1) doc.text(`${page} / ${pages}`, W - M, H - 4, { align: 'right' });
  }
  return doc.output('blob');
}
