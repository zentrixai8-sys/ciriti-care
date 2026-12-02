import { jsPDF } from 'jspdf';
import logoUrl from '../assets/images/criti_care_full_logo.jpg';
import { quotationCompany } from './quotationCompany';
import type { QuotationSignature } from './quotationSignature';

export interface QuotationPdfData {
  quotationNo?: string;
  quotationDate?: string | Date;
  customer?: { customerName?: string; city?: string };
  salesPerson?: string;
  products?: { productName?: string; hsnCode?: string; quantity?: number; price?: number; total?: number; specifications?: string[]; gstRate?: number }[];
  otherCharges?: { title?: string; amount?: number }[];
  taxSummary?: { subTotal?: number; gstPercentage?: number | null; mixedGstRates?: boolean; taxAmount?: number; otherChargeTotal?: number; grandTotal?: number };
  validity?: { days?: number; expiryDate?: string | Date };
  termsAndConditions?: string | { term?: string }[];
  signature?: QuotationSignature | null;
  service?: { ticketId?: string; equipment?: string; serialNumber?: string; problemObserved?: string };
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
    if (/^https?:\/\//i.test(url)) image.crossOrigin = 'anonymous';
    image.src = url;
  });
  imageCache.set(url, promise);
  return promise;
}

const amount = (value: unknown) => (Number(value) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = (value: unknown) => `Rs. ${amount(value)}`;
const dateStr = (value: unknown) => {
  if (!value) return '-';
  const date = new Date(value as string);
  return isNaN(date.getTime()) ? '-' : date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

function imagePng(image: HTMLImageElement, maxWidth: number, maxHeight: number): string {
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, maxWidth / image.naturalWidth, maxHeight / image.naturalHeight);
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not prepare images for the PDF.');
  context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/png');
}

export async function generateQuotationPdf(data: QuotationPdfData): Promise<Blob> {
  const signatureSource = data.signature?.imageUrl || data.signature?.imageData;
  const [logo, partnerImages, signatureImage] = await Promise.all([
    loadImage(logoUrl),
    Promise.all(partners.map(async ([file, name]) => {
      const image = await loadImage(`${import.meta.env.BASE_URL}logos/trimmed/${file}.webp`);
      return { name, image, png: image ? imagePng(image, 320, 100) : null };
    })),
    signatureSource ? loadImage(signatureSource) : Promise.resolve(null),
  ]);
  if (signatureSource) imageCache.delete(signatureSource);
  if (signatureSource && !signatureImage) throw new Error('Could not load the saved signature. Please try generating the PDF again.');
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
  const M = 15, right = W - M, width = W - 2 * M, bottom = H - 35;
  const NAVY: [number, number, number] = [18, 32, 51];
  const INK: [number, number, number] = [40, 52, 68];
  const MUTED: [number, number, number] = [103, 115, 131];
  const RULE: [number, number, number] = [222, 228, 235];
  const documentTitle = data.service ? 'Service Estimate' : 'Quotation';
  let y = 0;
  const font = (size: number, bold = false, color = INK) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size); doc.setTextColor(...color);
  };
  const rule = (top: number, x = M, end = right) => {
    doc.setLineWidth(0.25); doc.setDrawColor(...RULE); doc.line(x, top, end, top);
  };
  const fitImage = (image: HTMLImageElement, maxW: number, maxH: number) => {
    const scale = Math.min(maxW / image.naturalWidth, maxH / image.naturalHeight);
    return [image.naturalWidth * scale, image.naturalHeight * scale];
  };
  const drawHeader = (continued = false) => {
    const { name, address, phones, email, gstin } = quotationCompany;
    if (logo) {
      const [w, h] = fitImage(logo, 72, 16);
      doc.addImage(logo, 'JPEG', M, 11, w, h, 'company-logo');
    } else if (continued) {
      font(11, true, NAVY); doc.text(name, M, 20);
    }
    const companyTop = logo ? 32 : 17;
    if (!continued) {
      font(13, true, NAVY); doc.text(name, M, companyTop);
      font(8.5, false, INK);
      address.forEach((line, index) => doc.text(line, M, companyTop + 5 + index * 4));
      doc.text('+91 ' + phones.join(', ') + '  |  ' + email, M, companyTop + 18);
      font(8.5, true, NAVY); doc.text('GSTIN:', M, companyTop + 23);
      const gstinX = M + doc.getTextWidth('GSTIN: ');
      font(8.5); doc.text(gstin, gstinX, companyTop + 23);
    }
    const titleY = continued ? 21 : 31;
    font(20, true, NAVY); doc.text(documentTitle, right, titleY, { align: 'right' });
    font(7.5, false, MUTED);
    doc.text(continued ? `${data.quotationNo || documentTitle} | Continued` : 'All amounts in INR', right, titleY + 6, { align: 'right' });
    const ruleY = continued ? 32 : companyTop + 28;
    rule(ruleY);
    doc.setLineWidth(0.6); doc.setDrawColor(...NAVY); doc.line(M, ruleY, M + 18, ruleY);
    return ruleY;
  };
  const nextPage = () => { doc.addPage(); y = drawHeader(true) + 12; };
  const ensureSpace = (height: number) => { if (y + height > bottom) nextPage(); };
  const numberAt = (value: string, x: number, top: number, maxWidth: number, size = 9, bold = false, color = INK) => {
    font(size, bold, color);
    const measured = doc.getTextWidth(value);
    if (measured > maxWidth) doc.setFontSize(Math.max(6, size * maxWidth / measured));
    doc.text(value, x, top, { align: 'right' });
  };
  const metadataTop = drawHeader() + 6;

  // Separate document references from the recipient with a compact metadata band.
  const metadata = [
    { label: data.service ? 'ESTIMATE NO.' : 'QUOTATION NO.', value: data.quotationNo || '-' },
    { label: 'ISSUED ON', value: dateStr(data.quotationDate) },
    data.service
      ? { label: 'SERVICE TICKET', value: data.service.ticketId || '-' }
      : { label: 'VALID UNTIL', value: dateStr(data.validity?.expiryDate) },
  ];
  const metadataWidth = width / metadata.length;
  font(9, true, NAVY);
  const metadataLines: string[][] = metadata.map(item => doc.splitTextToSize(item.value, metadataWidth - 8));
  const metadataHeight = Math.max(20, 12 + Math.max(...metadataLines.map(lines => lines.length)) * 4);
  doc.setFillColor(247, 249, 252); doc.rect(M, metadataTop, width, metadataHeight, 'F');
  metadata.forEach((item, index) => {
    const x = M + index * metadataWidth + 4;
    font(7, true, MUTED); doc.text(item.label, x, metadataTop + 6);
    font(9, true, NAVY); doc.text(metadataLines[index], x, metadataTop + 12);
    if (index) { doc.setLineWidth(0.25); doc.setDrawColor(...RULE); doc.line(x - 4, metadataTop + 4, x - 4, metadataTop + metadataHeight - 4); }
  });

  y = metadataTop + metadataHeight + 10;
  const salesX = M + width * 0.63;
  font(7.5, true, MUTED); doc.text('PREPARED FOR', M, y); doc.text(data.service ? 'SERVICE ENGINEER' : 'SALES REPRESENTATIVE', salesX, y);
  y += 6;
  font(10.5, true, NAVY);
  const customerLines: string[] = doc.splitTextToSize(data.customer?.customerName || '-', salesX - M - 10);
  const salespersonLines: string[] = doc.splitTextToSize(data.salesPerson || '-', right - salesX);
  for (let i = 0; i < Math.max(customerLines.length, salespersonLines.length); i++) {
    ensureSpace(5); font(10.5, true, NAVY);
    if (customerLines[i]) doc.text(customerLines[i], M, y);
    if (salespersonLines[i]) doc.text(salespersonLines[i], salesX, y);
    y += 4.8;
  }
  if (data.customer?.city) {
    font(9, false, MUTED);
    const cityLines: string[] = doc.splitTextToSize(data.customer.city, salesX - M - 10);
    for (const line of cityLines) { ensureSpace(4.3); font(9, false, MUTED); doc.text(line, M, y); y += 4.3; }
  }

  if (data.service) {
    const details = [
      ['Equipment', data.service.equipment],
      ['Serial number', data.service.serialNumber],
      ['Problem observed', data.service.problemObserved],
    ];
    y += 2;
    for (const [label, value] of details) {
      if (!value) continue;
      font(9);
      const lines: string[] = doc.splitTextToSize(`${label}: ${value}`, width);
      for (const line of lines) {
        ensureSpace(4.5);
        font(9, false, INK);
        doc.text(line, M, y);
        y += 4.5;
      }
    }
  }

  y += 8; ensureSpace(14);
  const idxX = M + 2, productX = M + 10, hsnX = M + 92;
  const qtyR = right - 60, rateR = right - 30, amtR = right - 2;
  const tableHeader = () => {
    doc.setFillColor(...NAVY); doc.rect(M, y - 5.5, width, 8, 'F');
    font(7.5, true, [255, 255, 255]);
    doc.text('#', idxX, y); doc.text(data.service ? 'PART / SERVICE' : 'PRODUCT / DESCRIPTION', productX, y); doc.text('HSN / SAC', hsnX, y);
    doc.text('QTY', qtyR, y, { align: 'right' }); doc.text('RATE (INR)', rateR, y, { align: 'right' });
    doc.text('AMOUNT (INR)', amtR, y, { align: 'right' }); y += 8;
  };
  tableHeader();
  (data.products || []).forEach((product, index) => {
    font(9);
    const description = [String(product.productName || '-'), ...(product.specifications || [])].join('\n');
    const names: string[] = doc.splitTextToSize(description, hsnX - productX - 5);
    const codes: string[] = doc.splitTextToSize(String(product.hsnCode || '-'), 17);
    let offset = 0;
    while (offset < Math.max(names.length, codes.length)) {
      if (y + 9 > bottom) { nextPage(); tableHeader(); }
      const count = Math.max(1, Math.floor((bottom - y - 3.5) / 4.3));
      const nameLines = names.slice(offset, offset + count), codeLines = codes.slice(offset, offset + count);
      const rowH = Math.max(9, Math.max(nameLines.length, codeLines.length) * 4.3 + 3.5);
      if (index % 2 === 1) { doc.setFillColor(249, 250, 252); doc.rect(M, y - 4.5, width, rowH, 'F'); }
      if (!offset) {
        const value = product.total ?? (Number(product.quantity) || 0) * (Number(product.price) || 0);
        font(8, false, MUTED); doc.text(String(index + 1), idxX, y);
        numberAt(String(product.quantity ?? '-'), qtyR, y, 9);
        numberAt(amount(product.price), rateR, y, 27);
        numberAt(amount(value), amtR, y, 26, 9, true);
      }
      font(9); if (nameLines.length) doc.text(nameLines, productX, y);
      font(8.5, false, MUTED); if (codeLines.length) doc.text(codeLines, hsnX, y);
      offset += count; y += rowH; rule(y - 4.5);
    }
  });

  // Keep ordinary summaries together and align all amounts to the table's right edge.
  y += 6;
  const t = data.taxSummary || {}, summaryX = right - 73, labelX = summaryX + 4;
  const totals = [
    { label: data.service ? 'Spare Charges (before GST)' : 'Subtotal', value: money(t.subTotal) },
    ...(data.otherCharges || []).map(charge => ({ label: charge.title || 'Charge', value: money(charge.amount) })),
    ...(t.taxAmount != null ? [{ label: t.mixedGstRates ? 'GST (mixed rates)' : `GST (${t.gstPercentage ?? 0}%)`, value: money(t.taxAmount) }] : []),
  ];
  font(9);
  const totalHeight = totals.reduce((sum, entry) => sum + Math.max(6.5, doc.splitTextToSize(entry.label, 30).length * 4.3 + 2), 0) + 14;
  if (totalHeight < bottom - 44) ensureSpace(totalHeight);
  const totalLine = (label: string, value: string) => {
    font(9); const lines: string[] = doc.splitTextToSize(label, 30);
    let offset = 0;
    while (offset < lines.length) {
      ensureSpace(7);
      const count = Math.max(1, Math.floor((bottom - y - 2) / 4.3));
      const chunk = lines.slice(offset, offset + count), height = Math.max(6.5, chunk.length * 4.3 + 2);
      font(9, false, MUTED); doc.text(chunk, labelX, y);
      if (!offset) numberAt(value, amtR, y, 32, 9);
      y += height; offset += count;
    }
  };
  totals.forEach(entry => totalLine(entry.label, entry.value));
  ensureSpace(13); y += 1;
  doc.setFillColor(...NAVY); doc.rect(summaryX, y - 4.8, right - summaryX, 11, 'F');
  font(10, true, [255, 255, 255]); doc.text('Grand total', labelX, y + 1.4);
  numberAt(money(t.grandTotal), amtR, y + 1.4, 40, 11, true, [255, 255, 255]);
  y += 15;

  const terms = Array.isArray(data.termsAndConditions)
    ? data.termsAndConditions.map(term => typeof term === 'string' ? term : term?.term || '').filter(Boolean).join('\n')
    : data.termsAndConditions || '';
  if (terms) {
    const termsHeading = (continued = false) => {
      const heading = data.service ? 'ESTIMATE REMARKS / TERMS' : 'TERMS & CONDITIONS';
      font(7.5, true, MUTED); doc.text(heading + (continued ? ' - CONTINUED' : ''), M, y);
      rule(y + 2.5); y += 8;
    };
    y += 3; ensureSpace(14); termsHeading();
    font(9); const lines: string[] = doc.splitTextToSize(terms, width);
    for (const line of lines) {
      if (y + 4.3 > bottom) { nextPage(); termsHeading(true); }
      font(9, false, MUTED); doc.text(line, M, y); y += 4.3;
    }
  }

  if (data.signature && signatureImage) {
    const signatureWidth = 62, center = right - signatureWidth / 2;
    font(9, true, NAVY);
    const names: string[] = doc.splitTextToSize(data.signature.signedBy, signatureWidth);
    const signatureTop = bottom - 36 - Math.max(0, names.length - 2) * 4;
    if (y + 6 > signatureTop) nextPage();
    const [w, h] = fitImage(signatureImage, 46, 13);
    doc.addImage(imagePng(signatureImage, 900, 400), 'PNG', center - w / 2, signatureTop + 13 - h, w, h);
    rule(signatureTop + 16, right - signatureWidth, right);
    font(9, true, NAVY); doc.text(names, center, signatureTop + 21, { align: 'center' });
    font(7, false, MUTED); doc.text('Salesperson signature', center, bottom - 6, { align: 'center' });
    font(6.5, false, MUTED); doc.text(`Signed: ${dateStr(data.signature.signedAt)}`, center, bottom - 1, { align: 'center' });
  }

  // Show the original partner logo colours in a compact strip at the page bottom.
  const pages = doc.getNumberOfPages(), cellW = width / partners.length;
  const logoTop = H - 22, logoHeight = 6.5;
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    font(7, true, MUTED); doc.text('OUR PARTNER BRANDS', W / 2, H - 25, { align: 'center' });
    partnerImages.forEach(({ name, image, png }, index) => {
      const center = M + (index + 0.5) * cellW;
      if (image && png) {
        const [w, h] = fitImage(image, cellW - 1, logoHeight);
        doc.addImage(png, 'PNG', center - w / 2, logoTop + (logoHeight - h) / 2, w, h, `partner-${index}`);
      } else {
        font(5.5, false, MUTED);
        doc.text(doc.splitTextToSize(name, cellW - 1), center, logoTop + 3, { align: 'center' });
      }
    });
    rule(H - 12);
    font(6.5, true, MUTED); doc.text('Criti Care Medical Equipments', M, H - 8);
    font(6.2, false, [139, 149, 162]); doc.text(data.service ? 'System-generated service estimate' : 'System-generated quotation', W / 2, H - 8, { align: 'center' });
    doc.text(`Page ${page} of ${pages}`, right, H - 8, { align: 'right' });
  }
  return doc.output('blob');
}
