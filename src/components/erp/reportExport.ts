import type { ReportData } from './reportTypes';
import { reportValue } from './reportTypes';
import { exportSheets } from './xlsxExport';

async function fetchSignatureDataUrl(url?: string): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function downloadReport(
  data: ReportData,
  format: 'pdf' | 'xlsx',
  employeeLabel: string,
  signature?: { signatureUrl?: string; signerName?: string }
) {
  const filename = `criticare-${data.kind}-${data.month}${data.employeeId ? '-' + data.employeeId : ''}`;
  if (format === 'xlsx') {
    await exportSheets(filename + '.xlsx', [
      { name: 'Report', rows: [data.columns.map(c => c.label), ...data.rows.map(row => data.columns.map(c => {
        const value = row[c.key];
        if (typeof value === 'number') return value;
        return value == null ? '' : c.format === 'date' ? reportValue(value, 'date') : String(value);
      }))] },
      { name: 'Summary', rows: [['Criti Care', data.title], ['Month', data.month], ['Employee', employeeLabel], ['Generated at', data.generatedAt], ['Rows', data.total], [], ['Measure', 'Value'], ...data.summary.map(s => [s.label, s.value]), [], ['Report notes'], ...data.notes.map(note => [note])] },
    ]);
    return;
  }
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: data.columns.length > 6 ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
  const width = doc.internal.pageSize.getWidth(), height = doc.internal.pageSize.getHeight(), margin = 12, content = width - margin * 2, bottom = height - 14;
  const weights = data.columns.map(c => ['employee', 'items', 'location', 'customer', 'product'].includes(c.key) ? (c.key === 'items' || c.key === 'product' ? 3 : 2) : c.format === 'date' ? 1.4 : c.format === 'text' ? 1.5 : 1.2);
  const total = weights.reduce((a, b) => a + b, 0), widths = weights.map(w => content * w / total);
  const clean = (text: string) => text.replace(/→/g, 'to').replace(/—/g, '-').replace(/₹/g, 'INR ');
  let y = margin, tableTop = 0;
  const header = (first: boolean) => {
    doc.setFont('helvetica', 'bold'); doc.setTextColor(15, 23, 42); doc.setFontSize(15);
    doc.text('CRITI CARE MEDICAL EQUIPMENTS', margin, margin + 3);
    doc.setFontSize(12); doc.text(data.title, margin, margin + 11);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8);
    const info = doc.splitTextToSize(`Month: ${data.month}  |  Employee: ${employeeLabel}  |  ${data.total} rows`, content);
    doc.text(info, margin, margin + 17); y = margin + 19 + info.length * 3.5;
    if (first) {
      const summary = doc.splitTextToSize(data.summary.map(s => s.label + ': ' + reportValue(s.value, s.format, true)).join('  |  '), content);
      doc.text(summary, margin, y); y += summary.length * 3.5 + 3;
      doc.setTextColor(71, 85, 105);
      for (const note of data.notes) { const lines = doc.splitTextToSize(clean(note), content); doc.text(lines, margin, y); y += lines.length * 3.5 + 2; }
      doc.setTextColor(15, 23, 42); y += 3;
    }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5);
    const labels = data.columns.map((c, i) => doc.splitTextToSize(c.label, widths[i] - 4));
    const headerHeight = Math.max(...labels.map(lines => lines.length)) * 3.5 + 5;
    doc.setFillColor(15, 23, 42); doc.rect(margin, y, content, headerHeight, 'F');
    doc.setTextColor(255, 255, 255); let x = margin;
    labels.forEach((lines, i) => { doc.text(lines, x + 2, y + 4); x += widths[i]; });
    y += headerHeight; tableTop = y; doc.setFont('helvetica', 'normal'); doc.setTextColor(15, 23, 42);
  };
  header(true);
  data.rows.forEach((row, rowIndex) => {
    const lines: string[][] = data.columns.map((c, i) => doc.splitTextToSize(clean(reportValue(row[c.key], c.format, true)), widths[i] - 4));
    while (lines.some(c => c.length)) {
      let capacity = Math.floor((bottom - y - 5) / 3.5);
      if (capacity < 1) { doc.addPage(); header(false); capacity = Math.floor((bottom - y - 5) / 3.5); }
      const count = Math.min(capacity, Math.max(...lines.map(c => c.length))), rowHeight = count * 3.5 + 5;
      if (rowIndex % 2 === 0) { doc.setFillColor(245, 248, 252); doc.rect(margin, y, content, rowHeight, 'F'); }
      let x = margin; doc.setFontSize(7.5);
      lines.forEach((cell, i) => { const text = cell.splice(0, count); if (text.length) doc.text(text, x + 2, y + 4); x += widths[i]; });
      doc.setDrawColor(210, 218, 230); doc.line(margin, y + rowHeight, width - margin, y + rowHeight); y += rowHeight;
      if (lines.some(c => c.length)) { doc.addPage(); header(false); }
    }
  });
  if (!data.rows.length) doc.text('No records for this period.', margin, tableTop + 8);
  const sigDataUrl = await fetchSignatureDataUrl(signature?.signatureUrl);
  if (sigDataUrl) {
    if (y + 28 > bottom) { doc.addPage(); header(false); }
    const sigW = 38, sigH = 14;
    const sigX = width - margin - sigW;
    const sigY = Math.max(y + 6, bottom - 24);
    try { doc.addImage(sigDataUrl, 'PNG', sigX, sigY, sigW, sigH); } catch { /* ignore */ }
    doc.setDrawColor(148, 163, 184);
    doc.line(sigX, sigY + sigH + 1, sigX + sigW, sigY + sigH + 1);
    doc.setFontSize(7.5); doc.setTextColor(15, 23, 42);
    doc.text(signature?.signerName || employeeLabel || 'Authorized Signatory', sigX + sigW / 2, sigY + sigH + 5, { align: 'center' });
  }
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) { doc.setPage(p); doc.setFontSize(7); doc.setTextColor(71, 85, 105); doc.text(`Generated ${new Date(data.generatedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST`, margin, height - 6); doc.text(`Page ${p} of ${pages}`, width - margin, height - 6, { align: 'right' }); }
  doc.save(filename + '.pdf');
}
