import { jsPDF } from 'jspdf';
import { quotationCompany } from '../../utils/quotationCompany';
import type { OrthoImplantCase } from './erpApi';

export function createImplantChallan(orthoCase: OrthoImplantCase) {
  const handover = orthoCase.handover;
  const items = handover?.challanItems ?? orthoCase.items.filter(item => item.kind === 'Implant' && item.dispatchedQty > 0);
  if (!items.length) throw new Error('No delivered implants are recorded on this challan.');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const margin = 14, right = 196;
  const number = orthoCase.challanNo || orthoCase.caseNo;
  const deliveredAt = handover?.handoverConfirmedAt;
  const delivered = deliveredAt ? new Date(deliveredAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }) : '-';
  const copies = ['Doctor / HOD', 'Hospital records', 'Delivery acknowledgement', 'Office records'];
  let y = 0;

  const header = (copy: string, index: number, continued = false) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text(quotationCompany.name, margin, 20);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(quotationCompany.address.join(', '), margin, 26);
    doc.text(`GSTIN: ${quotationCompany.gstin} | ${quotationCompany.email}`, margin, 31);
    doc.line(margin, 35, right, 35);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('IMPLANT DELIVERY CHALLAN', margin, 43);
    doc.setFontSize(9);
    doc.text(`Copy ${index + 1} of 4: ${copy}${continued ? ' (continued)' : ''}`, margin, 49);
    doc.setFont('helvetica', 'normal');
    doc.text(`Challan: ${number}  |  Case: ${orthoCase.caseNo}`, margin, 56);
    y = 62;
  };
  const table = () => {
    doc.setFillColor(235, 240, 246);
    doc.rect(margin, y, right - margin, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.text('Implant', margin + 2, y + 5);
    doc.text('Batch / lot', 99, y + 5);
    doc.text('Serial no.', 144, y + 5);
    doc.text('Qty', right - 2, y + 5, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    y += 13;
  };
  copies.forEach((copy, index) => {
    if (index) doc.addPage();
    header(copy, index);
    const details = [
      `Hospital: ${orthoCase.hospitalName}`,
      `Received by: ${[handover?.receiverName || orthoCase.surgeonName, handover?.receiverRole, handover?.receiverPhone].filter(Boolean).join(' | ')}`,
      `Handover date: ${delivered}`,
      `Delivered by: ${orthoCase.deliveryExecutive || '-'}`,
    ];
    for (const line of details) {
      const lines: string[] = doc.splitTextToSize(line, right - margin);
      doc.text(lines, margin, y);
      y += lines.length * 4.5;
    }
    y += 4;
    table();
    for (const item of items) {
      const name: string[] = doc.splitTextToSize(item.itemName, 78);
      const lot: string[] = doc.splitTextToSize(item.batchLotNo || '-', 41);
      const serial: string[] = doc.splitTextToSize(item.serialNo || '-', 38);
      const height = Math.max(name.length, lot.length, serial.length) * 4.3 + 4;
      if (y + height > 268) { doc.addPage(); header(copy, index, true); table(); }
      doc.text(name, margin + 2, y);
      doc.text(lot, 99, y);
      doc.text(serial, 144, y);
      doc.text(String(item.dispatchedQty), right - 2, y, { align: 'right' });
      y += height;
    }
    if (y + 19 > 278) { doc.addPage(); header(copy, index, true); }
    doc.line(margin, y + 10, 77, y + 10);
    doc.line(130, y + 10, right, y + 10);
    doc.text('Delivered by', margin, y + 16);
    doc.text('Doctor / HOD signature and stamp', 130, y + 16);
  });
  return new File([doc.output('blob')], `Implant-Challan-${number.replace(/[^a-zA-Z0-9-]/g, '-')}.pdf`, { type: 'application/pdf' });
}
