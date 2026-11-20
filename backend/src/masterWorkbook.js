import { createHash } from 'node:crypto';
import { unzipSync, strFromU8 } from 'fflate';
import { validateMasterProduct } from './productMaster.js';

const decode = text => text.replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const attribute = (xml, key) => decode(xml.match(new RegExp(`\\b${key}="([^"]*)"`))?.[1] || '');
const runs = xml => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(match => decode(match[1])).join('');
export function parseMasterWorkbook(buffer, fileName = 'PRODUCTS DETAILS.xlsx') {
  if (buffer.length > 25 * 1024 * 1024) throw new Error('Workbook is too large.');
  const zip = unzipSync(buffer, { filter: file => /^(xl\/workbook.xml|xl\/_rels\/workbook.xml.rels|xl\/sharedStrings.xml|xl\/worksheets\/sheet\d+.xml)$/.test(file.name) && file.originalSize <= 20 * 1024 * 1024 });
  const xml = name => zip[name] ? strFromU8(zip[name]) : '';
  const shared = [...xml('xl/sharedStrings.xml').matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map(match => runs(match[1]));
  const fileHash = createHash('sha256').update(buffer).digest('hex');
  const relationships = [...xml('xl/_rels/workbook.xml.rels').matchAll(/<Relationship\b([^>]+)\/?\s*>/g)].map(match => ({ id: attribute(match[1], 'Id'), target: attribute(match[1], 'Target') }));
  const sheets = [...xml('xl/workbook.xml').matchAll(/<sheet\b([^>]+)\/?\s*>/g)].map(match => ({ name: attribute(match[1], 'name'), id: attribute(match[1], 'r:id') }));
  const products = [], seen = new Set();
  for (const sheet of sheets) {
    const target = relationships.find(link => link.id === sheet.id)?.target || '';
    const sheetPath = target.startsWith('/') ? target.slice(1) : 'xl/' + target;
    const data = xml(sheetPath);
    if (!data) throw new Error(`Could not read worksheet ${sheet.name}.`);
    let current = null, header = false;
    const finish = () => {
      if (!current) return;
      const clean = validateMasterProduct(current);
      if (seen.has(current.importKey)) throw new Error('Duplicate product serial in workbook.');
      seen.add(current.importKey); products.push({ ...clean, importKey: current.importKey, source: current.source });
    };
    for (const row of data.matchAll(/<row\b([^>]*)>([\s\S]*?)<\/row>/g)) {
      const rowNumber = Number(attribute(row[1], 'r')), cells = {};
      for (const cell of row[2].matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g)) {
        const ref = attribute(cell[1], 'r'), column = ref.replace(/\d/g, ''), type = attribute(cell[1], 't'), value = cell[2].match(/<v>([\s\S]*?)<\/v>/)?.[1];
        const text = type === 's' ? shared[Number(value)] : type === 'inlineStr' ? runs(cell[2]) : decode(value || '');
        if (text == null) throw new Error(`Invalid shared string at ${ref}.`);
        if (String(text).trim()) cells[column] = String(text);
      }
      if (!Object.keys(cells).length) continue;
      const compact = value => String(value || '').toUpperCase().replace(/[^A-Z]/g, '');
      if (compact(cells.B) === 'PRODUCTNAME') {
        if (compact(cells.F) !== 'PURCHASEPRICE' || compact(cells.G) !== 'SALEPRICE' || compact(cells.E) !== 'GST') throw new Error('Workbook columns do not match the product master format.');
        header = true; continue;
      }
      if (!header) throw new Error(`Missing product headings in ${sheet.name}.`);
      if (cells.B) {
        finish();
        const serial = Number(cells.A);
        if (!Number.isSafeInteger(serial) || serial < 1) throw new Error(`Invalid S NO at row ${rowNumber}.`);
        const number = (key, field) => {
          const value = String(cells[key] || '').trim().replace(/[,₹%\s]/g, '');
          if (!value || !/^\d+(?:\.\d+)?$/.test(value)) throw new Error(`Invalid ${field} at row ${rowNumber}.`);
          return Number(value);
        };
        current = { productCode: 'MST-' + String(serial).padStart(4, '0'), productName: cells.B, specifications: cells.C?.trim() ? [cells.C.trim()] : [], hsnCode: cells.D || '', gstRate: number('E', 'GST'), purchasePrice: number('F', 'purchase price'), salePrice: number('G', 'sale price'), status: 'active', importKey: `products-details:${sheet.name.toLowerCase()}:${serial}`, source: { fileName, sheetName: sheet.name, serialNumber: serial, rowStart: rowNumber, rowEnd: rowNumber, sha256: fileHash, rows: [{ rowNumber, cells }] } };
      } else {
        if (!current || Object.keys(cells).some(key => key !== 'C')) throw new Error(`Unmatched product details at row ${rowNumber}.`);
        if (cells.C?.trim()) current.specifications.push(cells.C.trim());
        current.source.rowEnd = rowNumber;
        current.source.rows.push({ rowNumber, cells });
      }
    }
    finish();
  }
  if (!products.length) throw new Error('No products found in workbook.');
  return { products, fileHash, sheets: sheets.map(sheet => sheet.name), specificationLines: products.reduce((total, product) => total + product.specifications.length, 0) };
}
