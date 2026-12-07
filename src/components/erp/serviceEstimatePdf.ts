import type { CallRecord } from './erpApi';
import { resolveServerFileUrl } from '../../utils/cloudinary';

export interface EstimateLineItem {
  name: string;
  qty: number;
  rate: number;
  gstPercent: number;
  hsnCode?: string;
}

export async function downloadServiceEstimatePdf(
  call: CallRecord,
  opts: {
    estimateNo?: string;
    preparedAt?: string;
    problemObserved?: string;
    items: EstimateLineItem[];
    notes?: string;
    preparedBy?: string;
    labourCharges?: number;
    otherCharges?: number;
  }
) {
  const { generateQuotationPdf } = await import('../../utils/quotationPdf');
  const savedEstimate = call.workflow?.estimate;
  const labour = opts.labourCharges === undefined ? savedEstimate?.labourCharges : Math.round(opts.labourCharges * 100) / 100;
  const other = opts.otherCharges === undefined ? savedEstimate?.otherCharges : Math.round(opts.otherCharges * 100) / 100;
  const issuedOn = opts.preparedAt || savedEstimate?.preparedAt || new Date();
  const year = new Date(issuedOn).getFullYear();
  const estNo = opts.estimateNo || savedEstimate?.estimateNo || `EST-${year}-${String(call._id || '0001').slice(-4).toUpperCase()}`;
  const gstRates = new Set<number>();
  let subTotal = 0;
  let taxAmount = 0;

  const products = opts.items.map(item => {
    const total = item.qty * item.rate;
    subTotal += total;
    taxAmount += total * item.gstPercent / 100;
    gstRates.add(item.gstPercent);
    return {
      productName: item.name,
      hsnCode: item.hsnCode,
      quantity: item.qty,
      price: item.rate,
      total,
      specifications: [`GST: ${item.gstPercent}%`],
    };
  });

  const pdf = await generateQuotationPdf({
    quotationNo: estNo,
    quotationDate: issuedOn,
    customer: {
      customerName: call.customerName,
      city: [call.customerAddress, [call.contactPerson, call.phone].filter(Boolean).join(' | ')].filter(Boolean).join('\n'),
    },
    salesPerson: opts.preparedBy || call.assignedTo || 'Service Engineer',
    service: {
      ticketId: call._id,
      equipment: call.equipmentName,
      serialNumber: call.serialNumber,
      problemObserved: opts.problemObserved || call.description,
    },
    products,
    otherCharges: [
      ...(labour === undefined ? [] : [{ title: 'Service Charges', amount: labour }]),
      ...(other === undefined ? [] : [{ title: 'Other Charges', amount: other }]),
    ],
    taxSummary: {
      subTotal,
      taxAmount,
      gstPercentage: gstRates.values().next().value ?? 0,
      mixedGstRates: gstRates.size > 1,
      grandTotal: Math.round((Math.round((subTotal + taxAmount) * 100) / 100 + (labour ?? 0) + (other ?? 0)) * 100) / 100,
    },
    termsAndConditions: opts.notes,
  });

  const url = URL.createObjectURL(pdf);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${estNo}.pdf`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

type ServiceReportDetails = Pick<NonNullable<NonNullable<CallRecord['workflow']>['report']>,
  'defectiveComponents' | 'replacedComponents' | 'engineerRemarks' | 'charges' | 'labourCharges' | 'otherCharges'>;

const reportDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'short', timeZone: 'Asia/Kolkata' });
const reportTime = new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' });

function reportTimestamp(value?: string | null, showTime = true) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  if (!showTime) return reportDate.format(date);
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? `${reportDate.format(date)} (time unavailable)`
    : `${reportDate.format(date)}  ${reportTime.format(date).toUpperCase()} IST`;
}

async function reportImage(url?: string, format?: 'jpg' | 'png'): Promise<string | ArrayBuffer | null> {
  if (!url) return null;
  if (url.startsWith('data:image/')) return url;
  const original = format ? resolveServerFileUrl(url) : url;
  const cloudinaryImage = /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//i;
  const standard = format && cloudinaryImage.test(original)
    ? original.replace(cloudinaryImage, prefix => `${prefix}c_limit,w_1800,f_${format}/`)
    : original;
  for (const candidate of new Set([standard, original])) {
    try {
      const response = await fetch(candidate);
      if (response.ok && response.headers.get('content-type')?.startsWith('image/')) return await response.arrayBuffer();
    } catch {
      // Try the original delivery URL if the image transformation failed.
    }
  }
  return null;
}

export async function createServiceClosurePdf(
  call: CallRecord,
  opts: ServiceReportDetails & {
    problemObserved?: string;
    closureNote?: string;
    photoUrl?: string;
    extraPhotoUrls?: string[];
    signatureUrl?: string;
    signedByName?: string;
    engineerName?: string;
  }
) {
  const photoUrl = opts.photoUrl || call.workflow?.proof?.photoUrl;
  const extraPhotoUrls = (opts.extraPhotoUrls || call.workflow?.proof?.extraPhotoUrls || []).slice(0, 8);
  const signatureUrl = opts.signatureUrl || call.workflow?.signature?.signatureUrl;
  const [{ jsPDF }, logo, photo, signature] = await Promise.all([
    import('jspdf'),
    reportImage('/images/criti_care_emblem.jpg'),
    reportImage(photoUrl, 'jpg'),
    reportImage(signatureUrl, 'png'),
  ]);
  const extraPhotos = await Promise.all(extraPhotoUrls.map((url) => reportImage(url, 'jpg')));
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const margin = 7;
  const width = doc.internal.pageSize.getWidth();
  const right = width - margin;
  const content = width - 2 * margin;
  const mid = width / 2;
  const pageBottom = 283;
  const wf = call.workflow;
  const report = wf?.report;
  const closedAt = report?.closedAt || wf?.phone?.closedAt;
  const raisedAt = call.ticketRaisedAt ?? (call.source === 'servicetasks' ? null : call.createdAt);
  const ticketId = call._id || call.requestId || '-';
  const reportNo = ticketId.slice(-4);
  const engineer = opts.engineerName || report?.closedBy || wf?.phone?.closedBy || call.assignedTo || '-';
  const remote = wf?.phone?.canClosePhone;
  let y = 0;

  const font = (size = 9, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
  };
  const wrap = (value: string, maxWidth: number): string[] => doc.splitTextToSize(value, maxWidth);
  const image = (data: string | ArrayBuffer | null, x: number, top: number, maxWidth: number, maxHeight: number) => {
    if (!data) return false;
    try {
      const input = typeof data === 'string' ? data : new Uint8Array(data);
      const properties = doc.getImageProperties(input);
      const scale = Math.min(maxWidth / properties.width, maxHeight / properties.height);
      const w = properties.width * scale;
      const h = properties.height * scale;
      doc.addImage(input, properties.fileType, x + (maxWidth - w) / 2, top, w, h);
      return true;
    } catch {
      return false;
    }
  };

  const header = (continued = false) => {
    image(logo, margin + 7, 9, 25, 24);
    const companyCenter = mid + 20;
    font(15);
    doc.text('CRITI CARE MEDICAL EQUIPMENTS', companyCenter, 17, { align: 'center' });
    font();
    doc.text('104, 1st Floor, Salasar Greens Commercial Complex Sarona, RAIPUR. (C.G.)', companyCenter, 23, { align: 'center' });
    doc.text('Ph: 0771-7133811   Mobile: 09303455393, 09425504049', companyCenter, 28, { align: 'center' });
    doc.text('Email: criticaremed@gmail.com', companyCenter, 33, { align: 'center' });
    doc.line(margin, 41, right, 41);
    font(16);
    const suffix = continued ? ' (CONTINUED)' : call.status !== 'Resolved' ? ' (DRAFT)' : '';
    doc.text('FIELD SERVICE REPORT' + suffix, mid, 51, { align: 'center' });
    y = 58;
  };

  const fit = (height: number) => {
    if (y + height <= pageBottom) return;
    doc.addPage();
    header(true);
  };

  const pair = (left: string[], rightSide: string[]) => {
    font();
    const col = content / 2;
    const wrapCell = (entries: string[]) => entries.flatMap(entry => wrap(entry, col - 6));
    const leftLines = wrapCell(left);
    const rightLines = wrapCell(rightSide);
    const height = 6 + Math.max(leftLines.length, rightLines.length) * 4.4;
    fit(height);
    doc.rect(margin, y, content, height);
    doc.line(mid, y, mid, y + height);
    leftLines.forEach((line, i) => doc.text(line, margin + 3, y + 5 + i * 4.4));
    rightLines.forEach((line, i) => doc.text(line, mid + 3, y + 5 + i * 4.4));
    y += height;
  };

  const ruled = (label: string, value?: string) => {
    font();
    const lines = wrap(value?.trim() || '-', content - 4);
    fit(15);
    font(9, true);
    doc.text(label, margin, y + 4);
    y += 8;
    for (const line of lines) {
      fit(5);
      font();
      doc.text(line, margin + 1, y);
      doc.line(margin, y + 1.2, right, y + 1.2);
      y += 4.8;
    }
    y += 2;
  };

  header();
  pair([`Sr. No.: ${reportNo}`], [`Report date: ${reportTimestamp(closedAt, false)}`]);
  pair([
    'TICKET RAISED',
    `Ticket ID: ${ticketId}`,
    `Raised by: ${call.createdByName || '-'}`,
    `Raised on: ${reportTimestamp(raisedAt)}`,
  ], [
    `Priority: ${call.priority || '-'}   |   Status: ${call.status || '-'}`,
    `Category: ${call.category || '-'}`,
    `Visit scheduled: ${reportTimestamp(wf?.onsite?.visitDate || call.scheduledDate, false)}${(wf?.onsite?.visitTime || call.taskTime) ? ` ${wf?.onsite?.visitTime || call.taskTime} IST` : ''}`,
    `Closed on: ${reportTimestamp(closedAt)}`,
  ]);
  pair([
    'NAME & ADDRESS OF CUSTOMER',
    call.customerName || '-',
    ...(call.contactPerson && call.contactPerson !== call.customerName && call.contactPerson !== call.customerAddress ? [call.contactPerson] : []),
    ...(call.customerAddress ? [call.customerAddress.slice(0, 650)] : []),
    `Ph: ${call.phone || '-'}`,
    ...(call.customerEmail ? [`Email: ${call.customerEmail}`] : []),
  ], [
    `Model: ${call.equipmentName || '-'}`,
    `Sr. No.: ${call.serialNumber || '-'}`,
    ...(call.equipmentDetails?.brand ? [`Make: ${call.equipmentDetails.brand}`] : []),
    `Warranty / Coverage: ${wf?.asset?.warrantyStatus || call.equipmentDetails?.coverageLabel || '-'}`,
    `Repair At: ${remote ? 'Over the call' : call.siteType || (wf?.onsite?.visitDate ? 'Onsite' : '-')}`,
  ]);
  y += 2;
  ruled('Problem Reported', call.description);
  ruled('Problem Identified / Observation', opts.problemObserved || wf?.observation?.problemObserved);
  ruled('Action Taken', opts.closureNote || report?.closureNote || wf?.phone?.resolutionNote);

  const parts = opts.charges ?? report?.charges ?? wf?.estimate?.spareCharges ?? call.charges;
  const labour = opts.labourCharges ?? report?.labourCharges ?? wf?.estimate?.labourCharges ?? call.labourCharges;
  const other = opts.otherCharges ?? report?.otherCharges ?? wf?.estimate?.otherCharges ?? call.otherCharges;
  const hasReportAmounts = [opts.charges, opts.labourCharges, opts.otherCharges, report?.charges, report?.labourCharges, report?.otherCharges, wf?.estimate?.spareCharges].some(amount => amount !== undefined);
  const total = (hasReportAmounts ? undefined : call.grandTotal) ?? ([parts, labour, other].some(amount => amount !== undefined) ? (parts ?? 0) + (labour ?? 0) + (other ?? 0) : undefined);
  const amounts = [
    ['Spare Charges', parts],
    ['Service Charges', labour],
    ['Other Charges', other],
    ['Total Amount', total],
  ] as const;
  const divider = margin + content * 0.60;
  const components = [
    ...wrap(`Defective Components: ${opts.defectiveComponents || report?.defectiveComponents || '-'}`, divider - margin - 6),
    '',
    ...wrap(`Replaced Components: ${opts.replacedComponents || report?.replacedComponents || '-'}`, divider - margin - 6),
  ];
  const boxHeight = Math.max(39, 7 + components.length * 4.4);
  fit(boxHeight);
  font();
  doc.rect(margin, y, content, boxHeight);
  doc.line(divider, y, divider, y + boxHeight);
  components.forEach((line, i) => doc.text(line, margin + 3, y + 6 + i * 4.4));
  font(9, true);
  doc.text('Payment Details', divider + 2, y + 6);
  doc.text('Amount (Rs.)', right - 2, y + 6, { align: 'right' });
  doc.line(divider, y + 8, right, y + 8);
  amounts.forEach(([label, amount], i) => {
    const baseline = y + 14 + i * 6;
    font(9, i === amounts.length - 1);
    doc.text(label, divider + 2, baseline);
    doc.text(amount === undefined ? '-' : amount.toFixed(2), right - 2, baseline, { align: 'right' });
  });
  y += boxHeight + 3;
  ruled('Engineer Remarks', opts.engineerRemarks || report?.engineerRemarks || call.notes);

  fit(36);
  font(8.5, true);
  doc.text('FOR CRITI CARE MEDICAL EQUIPMENTS', margin, y + 4);
  if (!remote) {
    doc.text(['I HAVE RECEIVED THE EQUIPMENT IN', 'SATISFACTORY WORKING CONDITION'], right, y + 4, { align: 'right' });
    const signaturePrinted = image(signature, right - 48, y + 9, 45, 15);
    font(8);
    if (!signaturePrinted) doc.text(signatureUrl ? 'Signature unavailable' : 'Signature not attached', right, y + 18, { align: 'right' });
    doc.text('SIGN & STAMP OF CUSTOMER', right, y + 28, { align: 'right' });
    const signer = opts.signedByName || wf?.signature?.signedByName;
    if (signer && signaturePrinted) doc.text(wrap(signer, content / 2 - 5), right, y + 33, { align: 'right' });
  }
  font(8);
  doc.line(margin, y + 25, margin + 67, y + 25);
  doc.text('ENGINEER NAME & SIGNATURE', margin, y + 28);
  doc.text(wrap(engineer, content / 2 - 5), margin, y + 33);

  if (photoUrl || (call.status === 'Resolved' && !remote)) {
    doc.addPage();
    font(15);
    doc.text('MACHINE PHOTO', mid, 15, { align: 'center' });
    font();
    doc.text(`Field Service Report ${reportNo}`, mid, 22, { align: 'center' });
    if (!image(photo, margin, 27, content, 248)) doc.text(photoUrl ? 'Machine photo unavailable.' : 'Machine photo not attached.', mid, 35, { align: 'center' });
  }

  // Extra equipment shots go on their own page, two per row, so the required proof photo
  // above keeps a full page to itself.
  const printableExtras = extraPhotos.filter(Boolean);
  if (printableExtras.length) {
    doc.addPage();
    font(15);
    doc.text('EQUIPMENT PHOTOS', mid, 15, { align: 'center' });
    font();
    doc.text(`Field Service Report ${reportNo}`, mid, 22, { align: 'center' });
    const cellWidth = (content - 6) / 2;
    const cellHeight = 80;
    printableExtras.forEach((data, index) => {
      const column = index % 2;
      const row = Math.floor(index / 2) % 3;
      if (index && column === 0 && row === 0) {
        doc.addPage();
        font(15);
        doc.text('EQUIPMENT PHOTOS', mid, 15, { align: 'center' });
        font();
      }
      image(data, margin + column * (cellWidth + 6), 28 + row * (cellHeight + 6), cellWidth, cellHeight);
    });
  }

  const customer = (call.customerName || 'Client').replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 70);
  return { blob: doc.output('blob'), filename: `Service-Report-${reportNo}-${customer}.pdf` };
}
