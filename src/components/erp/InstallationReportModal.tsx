import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, Download, X, Loader2, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { erpApi, fmtMoney, type CompanySettings } from './erpApi';
import { formatShortDate, type SalesOrderItem, type SalesOrderRow } from './orderWorkflowUtils';

const DEFAULT_COMPANY: Partial<CompanySettings> = {
  companyName: 'CRITI CARE MEDICAL EQUIPMENTS',
  companyAddress: 'Medical Equipment Sales, Installation & Biomedical Service Division',
  companyPhone: '',
  companyEmail: '',
  gstNumber: '',
};

interface InstallationReportModalProps {
  order: SalesOrderRow;
  items: SalesOrderItem[];
  onClose: () => void;
}

export const InstallationReportModal: React.FC<InstallationReportModalProps> = ({
  order,
  items,
  onClose,
}) => {
  const [company, setCompany] = useState<Partial<CompanySettings>>(DEFAULT_COMPANY);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let alive = true;
    erpApi
      .companySettings()
      .then((res) => {
        if (alive && res?.settings) setCompany({ ...DEFAULT_COMPANY, ...res.settings });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const reportNo =
    items.find((i) => i.reportNumber)?.reportNumber ||
    `INST-${String(order.orderNumber || order._id || '').slice(-6).toUpperCase()}`;
  const primaryInstallDate = items.find((i) => i.installationDate)?.installationDate;
  const engineerName = items.find((i) => i.installedBy)?.installedBy || order.salesPersonName || 'Service Engineer';
  const customer = order.shippingAddress || {};

  const buildPrintHtml = () => {
    const esc = (v?: string | number | null) =>
      String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    const rowsHtml = items
      .map((item, idx) => {
        const amcText = item.amcEnabled
          ? `<strong>YES — ${item.amcYears} Year${(item.amcYears || 1) > 1 ? 's' : ''}</strong><br/>${esc(formatShortDate(item.amcStartDate))} to ${esc(formatShortDate(item.amcEndDate))}${item.amcTotalAmount ? `<br/>AMC Value: ${esc(fmtMoney(item.amcTotalAmount))}` : ''}`
          : 'No AMC';
        return `
          <tr>
            <td style="text-align:center;">${idx + 1}</td>
            <td>
              <strong>${esc(item.productName)}</strong>
              ${item.siteLocation ? `<div style="font-size:10px;color:#475569;">Location: ${esc(item.siteLocation)}</div>` : ''}
              ${item.installationNotes ? `<div style="font-size:10px;color:#475569;">Notes: ${esc(item.installationNotes)}</div>` : ''}
            </td>
            <td style="text-align:center;">${esc(item.quantity)}</td>
            <td style="font-family:monospace;font-weight:700;">${esc(item.serialNumber || '—')}</td>
            <td style="text-align:center;">${esc(formatShortDate(item.installationDate))}</td>
            <td>${amcText}</td>
          </tr>
        `;
      })
      .join('');

    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Installation Report - ${esc(reportNo)}</title>
  <style>
    @page { size: A4; margin: 12mm; }
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 0; font-size: 12px; line-height: 1.45; }
    .sheet { border: 1.5px solid #0f172a; padding: 18px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 14px; }
    .brand-title { font-size: 18px; font-weight: 800; letter-spacing: 0.4px; margin: 0; color: #0f172a; }
    .brand-sub { font-size: 11px; color: #334155; margin: 3px 0 0; }
    .doc-badge { text-align: right; }
    .doc-title { font-size: 14px; font-weight: 800; background: #0f172a; color: #fff; padding: 5px 10px; display: inline-block; letter-spacing: 0.5px; }
    .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 14px; }
    .box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 12px; }
    .box-title { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px; color: #475569; margin: 0 0 6px; }
    .kv { margin: 2px 0; font-size: 11.5px; }
    .kv strong { color: #0f172a; }
    table { width: 100%; border-collapse: collapse; margin: 12px 0 16px; }
    th, td { border: 1px solid #334155; padding: 7px 8px; vertical-align: top; font-size: 11px; }
    th { background: #f1f5f9; font-weight: 700; text-align: left; text-transform: uppercase; font-size: 10px; letter-spacing: 0.4px; }
    .checklist { border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 12px; background: #f8fafc; margin-bottom: 16px; }
    .checklist ul { margin: 6px 0 0; padding-left: 18px; }
    .checklist li { margin: 3px 0; font-size: 11px; }
    .declaration { font-size: 11px; color: #334155; margin-bottom: 24px; }
    .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-top: 28px; }
    .sig-box { border: 1px solid #94a3b8; border-radius: 6px; padding: 12px; min-height: 110px; display: flex; flex-direction: column; justify-content: space-between; }
    .sig-line { border-top: 1px dashed #475569; margin-top: 48px; padding-top: 6px; font-size: 11px; font-weight: 700; }
    .sig-sub { font-size: 10px; color: #475569; margin-top: 2px; }
    .footer-note { margin-top: 14px; text-align: center; font-size: 10px; color: #64748b; }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div>
        <h1 class="brand-title">${esc(company.companyName || DEFAULT_COMPANY.companyName)}</h1>
        <p class="brand-sub">${esc(company.companyAddress || '')}</p>
        <p class="brand-sub">
          ${company.companyPhone ? `Phone: ${esc(company.companyPhone)}` : ''}
          ${company.companyPhone && company.companyEmail ? ' | ' : ''}
          ${company.companyEmail ? `Email: ${esc(company.companyEmail)}` : ''}
          ${company.gstNumber ? ` | GSTIN: ${esc(company.gstNumber)}` : ''}
        </p>
      </div>
      <div class="doc-badge">
        <div class="doc-title">INSTALLATION &amp; COMMISSIONING REPORT</div>
        <div style="margin-top:6px;font-size:11px;"><strong>Report No:</strong> ${esc(reportNo)}</div>
        <div style="font-size:11px;"><strong>Date:</strong> ${esc(formatShortDate(primaryInstallDate))}</div>
      </div>
    </div>

    <div class="meta-grid">
      <div class="box">
        <p class="box-title">Customer / Hospital Details</p>
        <div class="kv"><strong>${esc(customer.name || 'Customer')}</strong></div>
        ${customer.phone ? `<div class="kv">Phone: ${esc(customer.phone)}</div>` : ''}
        ${customer.city ? `<div class="kv">City: ${esc(customer.city)}</div>` : ''}
        ${customer.address ? `<div class="kv">Address: ${esc(customer.address)}</div>` : ''}
      </div>
      <div class="box">
        <p class="box-title">Order &amp; Installation Reference</p>
        <div class="kv"><strong>Sales Order No:</strong> ${esc(order.orderNumber || order._id)}</div>
        <div class="kv"><strong>Order Date:</strong> ${esc(formatShortDate(order.orderDate || order.createdAt))}</div>
        <div class="kv"><strong>Installation Engineer:</strong> ${esc(engineerName)}</div>
        <div class="kv"><strong>Salesperson:</strong> ${esc(order.salesPersonName || order.createdByName || 'Admin')}</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width:6%;text-align:center;">#</th>
          <th style="width:30%;">Product / Equipment Details</th>
          <th style="width:7%;text-align:center;">Qty</th>
          <th style="width:19%;">Serial Number</th>
          <th style="width:14%;text-align:center;">Install Date</th>
          <th style="width:24%;">AMC Details</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <div class="checklist">
      <p class="box-title">Installation &amp; Commissioning Verification Checklist</p>
      <ul>
        <li>Physical inspection completed; equipment received in good and damage-free condition.</li>
        <li>Equipment installed, power-tested, calibrated, and verified for satisfactory operation.</li>
        <li>Operational training &amp; safety briefing demonstrated to hospital / biomedical staff.</li>
        <li>Serial number(s) and AMC coverage period verified as documented above.</li>
      </ul>
    </div>

    <p class="declaration">
      <strong>Customer Acceptance Declaration:</strong> We hereby confirm that the equipment listed above has been delivered, installed, tested, and demonstrated to our complete satisfaction.
    </p>

    <div class="sigs">
      <div class="sig-box">
        <div class="box-title">For ${esc(company.companyName || 'Criti Care Medical Equipments')}</div>
        <div>
          <div class="sig-line">Installation / Service Engineer Signature</div>
          <div class="sig-sub">Name: ${esc(engineerName)} &nbsp;|&nbsp; Date: ${esc(formatShortDate(primaryInstallDate))}</div>
        </div>
      </div>
      <div class="sig-box">
        <div class="box-title">Customer / Hospital Authorized Signatory</div>
        <div>
          <div class="sig-line">Authorized Signature &amp; Hospital Seal</div>
          <div class="sig-sub">Name &amp; Designation: _______________________ &nbsp;|&nbsp; Date: ___________</div>
        </div>
      </div>
    </div>

    <p class="footer-note">Please sign, stamp, and upload a scanned copy / photo of this report in the ERP to finalize the installation process.</p>
  </div>
</body>
</html>`;
  };

  const handlePrint = () => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(iframe);
      return;
    }
    doc.open();
    doc.write(buildPrintHtml());
    doc.close();
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        if (iframe.parentNode) document.body.removeChild(iframe);
      }, 1500);
    }, 200);
  };

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF({ unit: 'mm', format: 'a4' });
      const pageWidth = 210;
      const margin = 14;
      let y = 16;

      // Header band
      doc.setFillColor(15, 23, 42);
      doc.rect(margin, y - 6, pageWidth - margin * 2, 16, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(13);
      doc.setFont('helvetica', 'bold');
      doc.text(String(company.companyName || DEFAULT_COMPANY.companyName), margin + 4, y + 1);
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.text('INSTALLATION & COMMISSIONING REPORT', margin + 4, y + 6.5);
      doc.setFont('helvetica', 'bold');
      doc.text(`Report No: ${reportNo}`, pageWidth - margin - 4, y + 1, { align: 'right' });
      doc.setFont('helvetica', 'normal');
      doc.text(`Date: ${formatShortDate(primaryInstallDate)}`, pageWidth - margin - 4, y + 6.5, { align: 'right' });

      y += 16;
      doc.setTextColor(15, 23, 42);
      if (company.companyAddress) {
        doc.setFontSize(8.5);
        doc.text(String(company.companyAddress), margin, y);
        y += 5;
      }

      // Two info boxes
      const boxW = (pageWidth - margin * 2 - 6) / 2;
      doc.setDrawColor(203, 213, 225);
      doc.roundedRect(margin, y, boxW, 28, 2, 2);
      doc.roundedRect(margin + boxW + 6, y, boxW, 28, 2, 2);

      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(100, 116, 139);
      doc.text('CUSTOMER / HOSPITAL DETAILS', margin + 3, y + 5);
      doc.text('ORDER & INSTALLATION REFERENCE', margin + boxW + 9, y + 5);

      doc.setTextColor(15, 23, 42);
      doc.setFontSize(9.5);
      doc.text(String(customer.name || 'Customer').slice(0, 42), margin + 3, y + 11);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.text(`Phone: ${customer.phone || '—'}`, margin + 3, y + 16);
      doc.text(`City: ${customer.city || '—'}`, margin + 3, y + 21);
      if (customer.address) doc.text(`Address: ${String(customer.address).slice(0, 48)}`, margin + 3, y + 25.5);

      doc.text(`Sales Order: ${order.orderNumber || order._id}`, margin + boxW + 9, y + 11);
      doc.text(`Order Date: ${formatShortDate(order.orderDate || order.createdAt)}`, margin + boxW + 9, y + 16);
      doc.text(`Engineer: ${engineerName}`, margin + boxW + 9, y + 21);
      doc.text(`Salesperson: ${order.salesPersonName || order.createdByName || 'Admin'}`, margin + boxW + 9, y + 25.5);

      y += 35;

      // Table Header
      doc.setFillColor(241, 245, 249);
      doc.rect(margin, y, pageWidth - margin * 2, 8, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text('#', margin + 2, y + 5.2);
      doc.text('PRODUCT / EQUIPMENT', margin + 10, y + 5.2);
      doc.text('QTY', margin + 74, y + 5.2);
      doc.text('SERIAL NUMBER', margin + 86, y + 5.2);
      doc.text('INSTALL DATE', margin + 124, y + 5.2);
      doc.text('AMC DETAILS', margin + 148, y + 5.2);
      y += 8;

      doc.setFont('helvetica', 'normal');
      for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
        const rowH = it.amcEnabled ? 16 : 11;
        if (y + rowH > 250) {
          doc.addPage();
          y = 20;
        }
        doc.rect(margin, y, pageWidth - margin * 2, rowH);
        doc.setFontSize(8.5);
        doc.text(String(i + 1), margin + 2, y + 5);
        doc.setFont('helvetica', 'bold');
        doc.text(String(it.productName || '').slice(0, 34), margin + 10, y + 5);
        doc.setFont('helvetica', 'normal');
        if (it.siteLocation) {
          doc.setFontSize(7.5);
          doc.text(`Site: ${String(it.siteLocation).slice(0, 32)}`, margin + 10, y + 9.5);
          doc.setFontSize(8.5);
        }
        doc.text(String(it.quantity ?? 1), margin + 75, y + 5);
        doc.setFont('courier', 'bold');
        doc.text(String(it.serialNumber || '—').slice(0, 20), margin + 86, y + 5);
        doc.setFont('helvetica', 'normal');
        doc.text(formatShortDate(it.installationDate), margin + 124, y + 5);
        if (it.amcEnabled) {
          doc.setFont('helvetica', 'bold');
          doc.text(`YES (${it.amcYears} Yr)`, margin + 148, y + 5);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.5);
          doc.text(`${formatShortDate(it.amcStartDate)} - ${formatShortDate(it.amcEndDate)}`, margin + 148, y + 9.5);
          if (it.amcTotalAmount) {
            doc.text(`Amt: INR ${Number(it.amcTotalAmount).toLocaleString('en-IN')}`, margin + 148, y + 13.5);
          }
          doc.setFontSize(8.5);
        } else {
          doc.text('No AMC', margin + 148, y + 5);
        }
        y += rowH;
      }

      y += 8;
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(margin, y, pageWidth - margin * 2, 26, 2, 2, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text('COMMISSIONING VERIFICATION & ACCEPTANCE DECLARATION', margin + 3, y + 5.5);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.text('1. Equipment inspected physically and found free from transit damage.', margin + 3, y + 11);
      doc.text('2. Installed, calibrated, power-tested, and operational training provided to user staff.', margin + 3, y + 16);
      doc.text('3. Customer confirms satisfactory commissioning and agrees to the serial & AMC terms above.', margin + 3, y + 21);

      y += 34;
      // Signature boxes
      doc.roundedRect(margin, y, boxW, 34, 2, 2);
      doc.roundedRect(margin + boxW + 6, y, boxW, 34, 2, 2);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text('INSTALLATION / SERVICE ENGINEER', margin + 3, y + 6);
      doc.text('CUSTOMER / HOSPITAL AUTHORIZED SIGNATORY', margin + boxW + 9, y + 6);

      doc.setDrawColor(148, 163, 184);
      doc.line(margin + 3, y + 23, margin + boxW - 3, y + 23);
      doc.line(margin + boxW + 9, y + 23, pageWidth - margin - 3, y + 23);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.text(`Name: ${engineerName}`, margin + 3, y + 28);
      doc.text('Signature, Name, Designation & Hospital Seal', margin + boxW + 9, y + 28);

      doc.save(`${reportNo.replace(/[^a-z0-9_-]/gi, '-')}.pdf`);
    } finally {
      setDownloading(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[170] flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Installation and Commissioning Report"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        {/* Top Action Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Installation &amp; Commissioning Report</h2>
            <p className="text-xs text-slate-600">
              Print this report, collect customer signature &amp; hospital stamp, then attach the signed copy to finalize.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloading}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50"
            >
              {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              Download PDF
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white shadow-sm hover:bg-black"
            >
              <Printer className="h-4 w-4" />
              Print Report
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close report preview"
              className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 hover:bg-slate-200/70"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Printable Document Preview */}
        <div className="min-h-0 flex-1 overflow-y-auto bg-slate-100/80 p-4 sm:p-6">
          <div className="mx-auto max-w-3xl rounded-2xl border border-slate-300 bg-white p-6 shadow-md sm:p-8">
            {/* Document Header */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-900 pb-4">
              <div>
                <h3 className="text-lg font-extrabold tracking-tight text-slate-950">
                  {company.companyName || DEFAULT_COMPANY.companyName}
                </h3>
                {company.companyAddress && <p className="mt-0.5 text-xs text-slate-600">{company.companyAddress}</p>}
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {[company.companyPhone && `Ph: ${company.companyPhone}`, company.companyEmail, company.gstNumber && `GSTIN: ${company.gstNumber}`]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <span className="inline-block rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white">
                  Installation Report
                </span>
                <p className="mt-1.5 text-xs font-bold text-slate-900">Report No: {reportNo}</p>
                <p className="text-xs text-slate-600">Date: {formatShortDate(primaryInstallDate)}</p>
              </div>
            </div>

            {/* Customer & Order Meta */}
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Customer / Hospital</p>
                <p className="mt-1 text-sm font-bold text-slate-900">{customer.name || 'Customer'}</p>
                {customer.phone && <p className="text-xs text-slate-600">Phone: {customer.phone}</p>}
                {customer.city && <p className="text-xs text-slate-600">City: {customer.city}</p>}
                {customer.address && <p className="text-xs text-slate-600">{customer.address}</p>}
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Order &amp; Commissioning</p>
                <p className="mt-1 text-xs text-slate-700">
                  <strong className="text-slate-900">Order No:</strong> {order.orderNumber || order._id}
                </p>
                <p className="text-xs text-slate-700">
                  <strong className="text-slate-900">Order Date:</strong> {formatShortDate(order.orderDate || order.createdAt)}
                </p>
                <p className="text-xs text-slate-700">
                  <strong className="text-slate-900">Engineer:</strong> {engineerName}
                </p>
                <p className="text-xs text-slate-700">
                  <strong className="text-slate-900">Salesperson:</strong> {order.salesPersonName || order.createdByName || 'Admin'}
                </p>
              </div>
            </div>

            {/* Equipment Table */}
            <div className="mt-5 overflow-x-auto rounded-xl border border-slate-300">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-700">
                    <th className="border-b border-r border-slate-300 px-3 py-2 text-center">#</th>
                    <th className="border-b border-r border-slate-300 px-3 py-2">Product / Equipment</th>
                    <th className="border-b border-r border-slate-300 px-3 py-2 text-center">Qty</th>
                    <th className="border-b border-r border-slate-300 px-3 py-2">Serial Number</th>
                    <th className="border-b border-r border-slate-300 px-3 py-2">Install Date</th>
                    <th className="border-b border-slate-300 px-3 py-2">AMC Coverage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {items.map((item, idx) => (
                    <tr key={`${item.productName}-${idx}`} className="align-top">
                      <td className="border-r border-slate-200 px-3 py-2.5 text-center font-semibold">{idx + 1}</td>
                      <td className="border-r border-slate-200 px-3 py-2.5">
                        <p className="font-bold text-slate-900">{item.productName}</p>
                        {item.siteLocation && <p className="text-[11px] text-slate-500">Site: {item.siteLocation}</p>}
                        {item.installationNotes && <p className="text-[11px] text-slate-500">{item.installationNotes}</p>}
                      </td>
                      <td className="border-r border-slate-200 px-3 py-2.5 text-center font-semibold">{item.quantity}</td>
                      <td className="border-r border-slate-200 px-3 py-2.5 font-mono font-bold text-slate-900">
                        {item.serialNumber || '—'}
                      </td>
                      <td className="border-r border-slate-200 px-3 py-2.5 whitespace-nowrap">
                        {formatShortDate(item.installationDate)}
                      </td>
                      <td className="px-3 py-2.5">
                        {item.amcEnabled ? (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                              <ShieldCheck className="h-3 w-3" />
                              YES · {item.amcYears} Year{(item.amcYears || 1) > 1 ? 's' : ''}
                            </span>
                            <p className="text-[11px] font-medium text-slate-700">
                              {formatShortDate(item.amcStartDate)} → {formatShortDate(item.amcEndDate)}
                            </p>
                            {item.amcTotalAmount ? (
                              <p className="text-[11px] font-semibold text-slate-900">
                                AMC Total: {fmtMoney(item.amcTotalAmount)}
                              </p>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-slate-500">No AMC</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Verification Checklist */}
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                Commissioning Verification Checklist
              </p>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  Equipment physically inspected and verified damage-free upon delivery.
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  Installed, power-on self-tested, calibrated, and demonstrated satisfactorily.
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  Serial numbers and AMC contract coverage confirmed by customer representative.
                </li>
              </ul>
            </div>

            {/* Signature Blocks */}
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="flex min-h-[115px] flex-col justify-between rounded-xl border border-slate-300 p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Installation / Service Engineer
                </p>
                <div className="border-t border-dashed border-slate-400 pt-2">
                  <p className="text-xs font-bold text-slate-900">{engineerName}</p>
                  <p className="text-[11px] text-slate-500">Signature &amp; Date: {formatShortDate(primaryInstallDate)}</p>
                </div>
              </div>
              <div className="flex min-h-[115px] flex-col justify-between rounded-xl border border-slate-300 p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Customer / Hospital Authorized Signatory
                </p>
                <div className="border-t border-dashed border-slate-400 pt-2">
                  <p className="text-xs font-bold text-slate-900">Authorized Signature &amp; Stamp</p>
                  <p className="text-[11px] text-slate-500">Name, Designation &amp; Date</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
};
