import { fmtDate, type CallRecord } from './erpApi';

export interface EstimateLineItem {
  name: string;
  qty: number;
  rate: number;
  gstPercent: number;
}

export async function downloadServiceEstimatePdf(
  call: CallRecord,
  opts: {
    estimateNo?: string;
    problemObserved?: string;
    items: EstimateLineItem[];
    notes?: string;
    preparedBy?: string;
  }
) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentW = W - margin * 2;
  const estNo = opts.estimateNo || `EST-${new Date().getFullYear()}-${String(call._id || '0001').slice(-4).toUpperCase()}`;

  // Header band (Quotation style)
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, W, 30, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('CRITI CARE MEDICAL EQUIPMENTS', margin, 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('A Complete Healthcare Solutions · Service & Biomedical Engineering', margin, 19);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('SERVICE ESTIMATE', W - margin, 14, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Estimate No: ${estNo}`, W - margin, 20, { align: 'right' });
  doc.text(`Date: ${fmtDate(new Date().toISOString())}`, W - margin, 25, { align: 'right' });

  // Customer & Equipment box
  let y = 38;
  doc.setTextColor(15, 23, 42);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, contentW, 28, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('CUSTOMER / HOSPITAL', margin + 4, y + 6);
  doc.text('EQUIPMENT DETAILS', margin + contentW / 2 + 2, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(String(call.customerName || '—'), margin + 4, y + 12);
  doc.text(`Contact: ${call.contactPerson || '—'} ${call.phone ? `(${call.phone})` : ''}`, margin + 4, y + 17);
  doc.text(String(call.equipmentName || '—'), margin + contentW / 2 + 2, y + 12);
  doc.text(`Serial No: ${call.serialNumber || '—'}`, margin + contentW / 2 + 2, y + 17);
  doc.text(`Prepared By: ${opts.preparedBy || call.assignedTo || 'Service Engineer'}`, margin + 4, y + 23);

  y += 34;
  if (opts.problemObserved || call.description) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('Problem Observed:', margin, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    const lines = doc.splitTextToSize(opts.problemObserved || call.description || '', contentW);
    doc.text(lines, margin, y);
    y += lines.length * 4 + 4;
  }

  // Itemized Estimate Table
  const cols = [
    { label: '#', w: 10 },
    { label: 'Spare Part / Service Description', w: 84 },
    { label: 'Qty', w: 16 },
    { label: 'Rate (INR)', w: 26 },
    { label: 'GST %', w: 18 },
    { label: 'Amount (INR)', w: 28 },
  ];
  doc.setFillColor(15, 23, 42);
  doc.rect(margin, y, contentW, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  let x = margin;
  cols.forEach((c) => {
    doc.text(c.label, x + 2, y + 5.3);
    x += c.w;
  });
  y += 8;

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'normal');
  let subTotal = 0;
  let gstTotal = 0;
  opts.items.forEach((it, idx) => {
    const base = it.qty * it.rate;
    const gst = base * (it.gstPercent / 100);
    const total = base + gst;
    subTotal += base;
    gstTotal += gst;

    if (idx % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, y, contentW, 8, 'F');
    }
    x = margin;
    const vals = [
      String(idx + 1),
      it.name.slice(0, 48),
      String(it.qty),
      it.rate.toFixed(2),
      `${it.gstPercent}%`,
      total.toFixed(2),
    ];
    vals.forEach((v, i) => {
      doc.text(v, x + 2, y + 5.3);
      x += cols[i].w;
    });
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y + 8, margin + contentW, y + 8);
    y += 8;
  });

  y += 6;
  const grand = subTotal + gstTotal;
  const sumX = margin + contentW - 68;
  doc.setFontSize(9);
  doc.text('Sub Total:', sumX, y);
  doc.text(`INR ${subTotal.toFixed(2)}`, margin + contentW, y, { align: 'right' });
  y += 5;
  doc.text('GST Amount:', sumX, y);
  doc.text(`INR ${gstTotal.toFixed(2)}`, margin + contentW, y, { align: 'right' });
  y += 6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('Estimated Total:', sumX, y);
  doc.text(`INR ${grand.toFixed(2)}`, margin + contentW, y, { align: 'right' });

  if (opts.notes) {
    y += 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('Notes / Terms:', margin, y);
    y += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.text(doc.splitTextToSize(opts.notes, contentW), margin, y);
  }

  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('This is a computer-generated service estimate from Criti Care Medical Equipments.', margin, 285);
  doc.save(`${estNo}.pdf`);
}

export async function downloadServiceClosurePdf(
  call: CallRecord,
  opts: {
    problemObserved?: string;
    closureNote?: string;
    photoUrl?: string;
    signatureUrl?: string;
    signedByName?: string;
    engineerName?: string;
  }
) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentW = W - margin * 2;

  doc.setFillColor(15, 118, 110);
  doc.rect(0, 0, W, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('CRITI CARE MEDICAL EQUIPMENTS', margin, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('SERVICE CALL COMPLETION REPORT', margin, 19);
  doc.text(`Date: ${fmtDate(new Date().toISOString())}`, W - margin, 19, { align: 'right' });

  let y = 36;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`Customer: ${call.customerName || '—'}`, margin, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Equipment: ${call.equipmentName || '—'}   |   S/N: ${call.serialNumber || '—'}`, margin, y);
  y += 6;
  doc.text(`Service Engineer: ${opts.engineerName || call.assignedTo || 'Engineer'}`, margin, y);
  y += 8;

  doc.setFont('helvetica', 'bold');
  doc.text('Problem Reported & Observed:', margin, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  const pLines = doc.splitTextToSize(opts.problemObserved || call.description || '—', contentW);
  doc.text(pLines, margin, y);
  y += pLines.length * 4.5 + 5;

  doc.setFont('helvetica', 'bold');
  doc.text('Action Taken / Closure Summary:', margin, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  const cLines = doc.splitTextToSize(opts.closureNote || call.notes || 'Resolved & verified onsite.', contentW);
  doc.text(cLines, margin, y);
  y += cLines.length * 4.5 + 8;

  const loadDataUrl = async (url?: string): Promise<string | null> => {
    if (!url) return null;
    if (url.startsWith('data:image/')) return url;
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const blob = await res.blob();
      return await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(blob);
      });
    } catch { return null; }
  };

  const [photoData, sigData] = await Promise.all([loadDataUrl(opts.photoUrl), loadDataUrl(opts.signatureUrl)]);
  if (photoData) {
    doc.setFont('helvetica', 'bold');
    doc.text('Job Photo Proof:', margin, y);
    y += 4;
    try { doc.addImage(photoData, 'JPEG', margin, y, 70, 48); } catch { /* ignore */ }
  }
  if (sigData) {
    const sx = W - margin - 60;
    doc.setFont('helvetica', 'bold');
    doc.text('Customer Signature:', sx, y);
    try { doc.addImage(sigData, 'PNG', sx, y + 4, 55, 22); } catch { /* ignore */ }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(opts.signedByName || call.customerName || 'Customer', sx, y + 30);
  }

  doc.save(`Service-Report-${String(call.customerName || 'Client').replace(/\s+/g, '-')}.pdf`);
}
