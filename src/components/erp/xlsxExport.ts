// SheetJS is pulled from a CDN the first time an export runs, so the app ships
// no spreadsheet dependency and pays nothing for it until someone exports.
/* eslint-disable @typescript-eslint/no-explicit-any */

let xlsxPromise: Promise<any> | null = null;

function loadXlsx(): Promise<any> {
  const w = window as unknown as { XLSX?: unknown };
  if (w.XLSX) return Promise.resolve(w.XLSX);
  if (!xlsxPromise) {
    xlsxPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
      s.async = true;
      const fail = () => { clearTimeout(timeout); xlsxPromise = null; s.remove(); reject(new Error('Could not load the spreadsheet library. Check your connection and try again.')); };
      const timeout = window.setTimeout(fail, 15000);
      s.onload = () => {
        clearTimeout(timeout);
        const library = (window as unknown as { XLSX?: any }).XLSX;
        if (!library?.utils?.book_new || !library?.writeFile) { fail(); return; }
        resolve(library);
      };
      s.onerror = fail;
      document.body.appendChild(s);
    });
  }
  return xlsxPromise;
}

export interface SheetSpec {
  name: string;
  /** First row is the header; every later row is a record. */
  rows: (string | number)[][];
}

/** Column widths are derived from content so nothing lands truncated in Excel. */
function autoWidth(rows: (string | number)[][]) {
  if (rows.length === 0) return [];
  const cols = Math.max(...rows.map((r) => r.length));
  return Array.from({ length: cols }, (_, i) => ({
    wch: Math.min(48, Math.max(10, ...rows.map((r) => String(r[i] ?? '').length + 2))),
  }));
}

export async function exportSheets(fileName: string, sheets: SheetSpec[]): Promise<void> {
  const XLSX = await loadXlsx();
  const wb = XLSX.utils.book_new();

  for (const sheet of sheets) {
    const ws = XLSX.utils.aoa_to_sheet(sheet.rows);
    ws['!cols'] = autoWidth(sheet.rows);
    if (sheet.rows.length > 0) ws['!freeze'] = { xSplit: 0, ySplit: 1 };
    // Excel caps sheet names at 31 chars and rejects a few symbols.
    XLSX.utils.book_append_sheet(wb, ws, sheet.name.replace(/[\\/?*[\]:]/g, '').slice(0, 31));
  }

  XLSX.writeFile(wb, fileName);
}

/** Read the first sheet of an .xlsx/.csv file into row objects keyed by header. */
export async function readSheet(file: File): Promise<Record<string, string>[]> {
  const XLSX = await loadXlsx();
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array', cellDates: false });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  if (!sheet) return [];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false }) as Record<string, unknown>[];
  return rows.map(row => Object.fromEntries(Object.entries(row).map(([key, value]) => [String(key).trim(), String(value ?? '').trim()])));
}
