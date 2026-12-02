import { quotationCompany } from '../../utils/quotationCompany';
import type { StockMovement } from './storeTypes';

const indiaDate = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Kolkata',
});
const amountText = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export async function createStoreChallan(movement: StockMovement) {
  const [{ jsPDF }, logo] = await Promise.all([
    import('jspdf'),
    fetch('/images/criti_care_emblem.jpg')
      .then(response => response.ok ? response.arrayBuffer() : null)
      .catch(() => null),
  ]);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const date = new Date(movement.createdAt || '');
  const dateText = indiaDate.format(date);
  const [day, month, year] = dateText.split('/');
  const number = `CH-${year}${month}${day}-${movement.requestId.replace(/-/g, '').slice(0, 12).toUpperCase()}`;
  const details = movement.challan;
  const price = details?.unitPrice;
  const total = price === undefined ? undefined : price * movement.quantity;
  const left = 10.5, right = 199.5, width = right - left;
  let y = 53;

  const font = (size: number) => doc.setFontSize(size);
  const wrap = (value: string, maxWidth: number): string[] => doc.splitTextToSize(value, maxWidth);
  const fit = (height: number) => {
    if (y + height <= 282) return;
    doc.addPage();
    font(11);
    doc.text(`DELIVERY CHALLAN  ${number}`, left, 15);
    doc.line(left, 19, right, 19);
    y = 25;
  };
  const amount = (value: number | undefined, x: number, baseline: number) => {
    const text = value === undefined ? '-' : amountText.format(value);
    doc.text(text, x, baseline, { align: 'right' });
    if (value === undefined) return;
    const start = x - doc.getTextWidth(text) - 3.2;
    const scale = doc.getFontSize() / 10;
    const top = baseline - 2.6 * scale;
    const edge = start + 1.8 * scale;
    // Draw the rupee symbol with paths since the built-in PDF font has no rupee glyph.
    doc.setLineWidth(0.16 * scale);
    doc.line(start, top, edge, top);
    doc.line(start, top + 0.55 * scale, edge, top + 0.55 * scale);
    doc.lines([[0.8 * scale, 0.4 * scale], [-0.25 * scale, 0.65 * scale], [-0.95 * scale, 0.2 * scale], [1.3 * scale, 1.2 * scale]], start + 0.55 * scale, top);
    doc.setLineWidth(0.19);
  };
  const section = (title: string) => {
    font(12);
    doc.text(title, left, y);
    y += 4;
  };

  doc.setFont('helvetica', 'normal');
  doc.setLineWidth(0.19);
  if (logo) doc.addImage(new Uint8Array(logo), 'JPEG', 16.5, 17.2, 21.5, 21.5);
  font(16);
  doc.text(quotationCompany.name.toUpperCase(), 107, 16.7, { align: 'center' });
  font(10);
  const letterhead = [
    '104, 1st Floor, Salasar Greens Commercial Complex',
    'Sarona, RAIPUR. (C.G.)',
    `0771-7133811  ${quotationCompany.email}`,
    'State Name: CHHATTISGARH - 22',
    `GSTIN: ${quotationCompany.gstin}`,
  ];
  const letterheadLines = [23.4, 28.3, 33.2, 39.2, 45.6];
  letterhead.forEach((line, index) => doc.text(line, 107, letterheadLines[index], { align: 'center' }));
  font(20);
  doc.text('DELIVERY', right, 26.5, { align: 'right' });
  doc.text('CHALLAN', right, 36, { align: 'right' });
  doc.setLineWidth(0.38);
  doc.line(left, y, right, y);
  doc.setLineWidth(0.19);
  font(11);
  doc.text(`Challan No: ${number}`, left, 62);
  doc.text(`Date: ${dateText}`, right, 62, { align: 'right' });

  font(13.5);
  doc.text('CUSTOMER DETAILS', left, 75.4);
  doc.text('RECEIVER DETAILS', right, 75.4, { align: 'right' });
  font(11.5);
  const customerLines = wrap(details?.customerName || movement.recipient || '-', 90);
  const receiverLines = wrap(details?.receiverName || movement.recipient || '-', 90);
  doc.text(customerLines, left, 82.8, { lineHeightFactor: 1.22 });
  doc.text(receiverLines, right, 82.8, { align: 'right', lineHeightFactor: 1.22 });
  font(10);
  const addressLines = details?.address ? wrap(details.address, 90) : [];
  let customerY = 83.5 + customerLines.length * 5;
  if (addressLines.length) {
    doc.text(addressLines, left, customerY, { lineHeightFactor: 1.32 });
    customerY += addressLines.length * 4.7;
  }
  if (details?.customerPhone) {
    doc.text(`Phone: ${details.customerPhone}`, left, customerY);
    customerY += 5;
  }
  const receiverY = 83.5 + receiverLines.length * 5;
  if (details?.receiverPhone) doc.text(`Phone: ${details.receiverPhone}`, right, receiverY, { align: 'right' });
  y = Math.max(111.5, customerY + 7, receiverY + 10);
  fit(31);

  const table = (titles: string[], columns: number[], values: string[][], priced: boolean) => {
    const header = 10;
    const body = Math.max(8.6, Math.max(...values.map(lines => lines.length)) * 4.1 + 4);
    doc.setFillColor(236, 236, 236);
    doc.rect(left, y, width, header, 'F');
    doc.rect(left, y, width, header + body);
    doc.line(left, y + header, right, y + header);
    font(9);
    titles.forEach((title, index) => {
      const x = columns[index], end = columns[index + 1];
      if (index > 0) doc.line(x, y, x, y + header + body);
      if (index === 1) doc.text(title, x + 2.7, y + 6.2);
      else doc.text(title, (x + end) / 2, y + 6.2, { align: 'center' });
      const baseline = y + header + 5.5;
      if (priced && index >= titles.length - 2) amount(index === titles.length - 2 ? price : total, end - 2.2, baseline);
      else if (index === 1) doc.text(values[index], x + 2.1, baseline, { lineHeightFactor: 1.26 });
      else doc.text(values[index], (x + end) / 2, baseline, { align: 'center', lineHeightFactor: 1.26 });
    });
    y += header + body;
  };

  section('PRODUCTS');
  font(9);
  const productColumns = [left, 21.2, 90, 118.3, 136, 164.2, right];
  table(['#', 'DESCRIPTION', 'CODE', 'QTY', 'PRICE', 'TOTAL'], productColumns, [
    ['1'], wrap(details?.itemName || movement.itemName || 'Stock item', 64),
    wrap(details?.sku || movement.sku || '-', 25), [String(movement.quantity)], [''], [''],
  ], true);
  y += 11.5;
  fit(29);
  section('ADDITIONAL PRODUCTS');
  table(['#', 'DESCRIPTION', 'QTY', 'PRICE', 'TOTAL'], [left, 21.2, 118.3, 136, 164.2, right], [['-'], ['-'], ['-'], ['-'], ['-']], false);
  y += 7;

  fit(28);
  const deliveryTop = y;
  const totalLeft = 121.8;
  doc.rect(totalLeft, deliveryTop, right - totalLeft, 14.3);
  font(12);
  doc.text('TOTAL AMOUNT:', totalLeft + 4, deliveryTop + 8.7);
  amount(total, right - 4.2, deliveryTop + 8.7);
  font(11);
  doc.text('DELIVERY DETAILS', left, y + 4.2);
  y += 12;
  font(10);
  for (const value of [
    `Delivery Date: ${dateText}`,
    `Reference: ${movement.referenceLabel || movement.reference}`,
    movement.referenceLabel && `Dispatch reference: ${movement.reference}`,
    movement.location && `Store: ${movement.location}`,
    movement.notes && `Notes: ${movement.notes}`,
    ...((movement.allocations || []).map(entry => [entry.serialNumber && `S/N: ${entry.serialNumber}`, entry.batchNumber && `Batch: ${entry.batchNumber}`].filter(Boolean).join('  |  '))),
  ]) {
    if (!value) continue;
    for (const line of wrap(value, totalLeft - left - 5)) {
      fit(5.5);
      font(10);
      doc.text(line, left, y);
      y += 5.5;
    }
  }

  y = Math.max(y + 7, 212);
  fit(37);
  font(9);
  doc.text('FOR CRITI CARE MEDICAL EQUIPMENTS', right, y + 2.5, { align: 'right' });
  y += 31;
  doc.line(left, y, 60, y);
  font(8);
  doc.text("RECEIVER'S SIGNATURE", left, y + 4.5);
  doc.text('ENGINEER NAME & SIGNATURE', right, y, { align: 'right' });
  font(9);
  doc.text(movement.createdByName || 'Store', right, y + 4.3, { align: 'right' });

  return { doc, filename: `${number}.pdf` };
}

export async function downloadStoreChallan(movement: StockMovement) {
  const { doc, filename } = await createStoreChallan(movement);
  doc.save(filename);
}
