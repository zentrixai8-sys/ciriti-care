import React from 'react';
import type { Billing, CompanySettings } from './erpApi';

// Pixel-faithful rebuild of the Tally GST tax-invoice layout. Rendered on screen
// and printed as-is — `print.css` rules at the bottom strip the surrounding app.

const money = (n?: number) =>
  (Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const dmy = (d?: string | null) => {
  if (!d) return '';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return '';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${String(date.getDate()).padStart(2, '0')}-${months[date.getMonth()]}-${String(date.getFullYear()).slice(-2)}`;
};

const Cell: React.FC<{ label: string; value?: string; className?: string }> = ({ label, value, className = '' }) => (
  <div className={`border-b border-r border-black px-1 py-0.5 ${className}`}>
    <div className="text-[8px] leading-tight text-black">{label}</div>
    <div className="min-h-[13px] text-[10px] font-bold leading-tight text-black">{value || ' '}</div>
  </div>
);

export const InvoicePrint: React.FC<{ bill: Billing; company: CompanySettings }> = ({ bill, company }) => {
  const c = bill.sellerSnapshot || company;
  const t = bill.tax;
  const items = bill.items || [];
  const blankRows = Math.max(0, 8 - items.length);

  return (
    <div id="invoice-print-area" className="mx-auto w-[210mm] bg-white p-[8mm] font-sans text-black">
      <h1 className="mb-1 text-center text-[13px] font-bold tracking-wide">TAX INVOICE</h1>

      {/* Wrapper draws the left and top rules; every section below supplies its own
          `border-b`/`border-r`, which together close the right and bottom edges at a
          uniform 1px. Adding a full border here would double those two sides. */}
      <div className="border-l border-t border-black">
        {/* ── seller + invoice meta ── */}
        <div className="grid grid-cols-2">
          {/* seller */}
          <div className="border-b border-r border-black p-2">
            <div className="flex gap-2">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e01f26] text-sm font-bold italic text-white">
                Cc
              </div>
              <div className="min-w-0 leading-tight">
                <p className="text-[11px] font-bold">
                  {c.companyName}{c.financialYear ? `  ${c.financialYear}` : ''}
                </p>
                <p className="text-[8px]">{c.companyAddress}</p>
                {c.form20B && <p className="text-[9px]">FORM 20 B : {c.form20B}</p>}
                {c.form21B && <p className="text-[9px]">FORM 21 B : {c.form21B}</p>}
                {c.gstNumber && <p className="text-[9px]">GSTIN/UIN: {c.gstNumber}</p>}
                <p className="text-[9px]">State Name : {c.stateName} , Code : {c.stateCode}</p>
                {c.companyPhone && <p className="text-[9px]">Contact : {c.companyPhone}</p>}
                {c.companyEmail && <p className="text-[9px]">E-Mail : {c.companyEmail}</p>}
                {c.website && <p className="text-[9px]">{c.website}</p>}
              </div>
            </div>
          </div>

          {/* invoice meta grid */}
          <div className="grid grid-cols-2">
            <Cell label="Invoice No." value={String(bill.invoiceNo)} />
            <Cell label="Dated" value={dmy(bill.invoiceDate)} />
            <Cell label="Delivery Note" value={bill.deliveryNote} />
            <Cell label="Mode/Terms of Payment" value={bill.modeTermsOfPayment} />
            <Cell label="Reference No. & Date." value={bill.referenceNoAndDate} />
            <Cell label="Other References" value={bill.otherReferences} />
            <Cell label="Buyer's Order No." value={bill.buyersOrderNo} />
            <Cell label="Dated" value={dmy(bill.buyersOrderDate)} />
            <Cell label="Dispatch Doc No." value={bill.dispatchDocNo} />
            <Cell label="Delivery Note Date" value={bill.deliveryNoteDate} />
            <Cell label="Dispatched through" value={bill.dispatchedThrough} />
            <Cell label="Destination" value={bill.destination} />
            <Cell label="Terms of Delivery" value={bill.termsOfDelivery} className="col-span-2" />
          </div>
        </div>

        {/* ── buyer ── */}
        <div className="grid grid-cols-2">
          <div className="border-b border-r border-black px-2 py-1">
            <p className="text-[8px]">Buyer (Bill to)</p>
            <p className="text-[11px] font-bold leading-tight">{bill.buyer?.name}</p>
            {bill.buyer?.address && <p className="text-[9px] leading-tight">{bill.buyer.address}</p>}
            {bill.buyer?.gstin && <p className="text-[9px] leading-tight">GSTIN/UIN : {bill.buyer.gstin}</p>}
            <p className="text-[9px] leading-tight">
              State Name&nbsp;&nbsp;&nbsp; : {bill.buyer?.stateName}, Code : {bill.buyer?.stateCode}
            </p>
          </div>
          <div className="border-b border-r border-black" />
        </div>

        {/* ── line items ── */}
        <table className="w-full border-collapse">
          <thead>
            <tr>
              {[
                ['Sl No.', 'w-[4%]'], ['Description of\nServices', 'w-[29%]'], ['HSN/SAC', 'w-[9%]'],
                ['Batch', 'w-[7%]'], ['Exp', 'w-[6%]'], ['Quantity', 'w-[9%]'],
                ['Rate\n(Incl. of Tax )', 'w-[8%]'], ['Rate', 'w-[9%]'], ['per', 'w-[5%]'], ['Amount', 'w-[14%]'],
              ].map(([label, w]) => (
                <th key={label} className={`${w} whitespace-pre-line border-b border-r border-black px-1 py-0.5 text-center align-middle text-[9px] font-normal`}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((it, i) => (
              <tr key={it._id || i} className="align-top">
                <td className="border-r border-black px-1 text-center text-[10px] font-bold">{i + 1}</td>
                <td className="border-r border-black px-1 text-[10px] font-bold">
                  {it.description}
                  {it.subDescription && <div className="pl-2 text-[9px] font-normal italic">{it.subDescription}</div>}
                </td>
                <td className="border-r border-black px-1 text-center text-[9px]">{it.hsnSac}</td>
                <td className="border-r border-black px-1 text-center text-[9px]">{it.batch}</td>
                <td className="border-r border-black px-1 text-center text-[9px]">{it.exp}</td>
                <td className="whitespace-nowrap border-r border-black px-1 text-right text-[10px] font-bold">{it.quantity} {it.unit}</td>
                <td className="border-r border-black px-1" />
                <td className="whitespace-nowrap border-r border-black px-1 text-right text-[10px]">{money(it.rate)}</td>
                <td className="border-r border-black px-1 text-center text-[9px]">{it.ratePer}</td>
                <td className="whitespace-nowrap border-r border-black px-1 text-right text-[10px] font-bold">{money(it.amount)}</td>
              </tr>
            ))}

            {/* tax lines sit in the amount column, as Tally prints them */}
            {t?.interState ? (
              <tr className="align-top">
                <td className="border-r border-black" /><td className="border-r border-black px-1 text-right text-[10px] font-bold italic">IGST</td>
                <td className="border-r border-black" /><td className="border-r border-black" /><td className="border-r border-black" />
                <td className="border-r border-black" /><td className="border-r border-black" /><td className="border-r border-black" /><td className="border-r border-black" />
                <td className="whitespace-nowrap border-r border-black px-1 text-right text-[10px] font-bold">{money(t.igstAmount)}</td>
              </tr>
            ) : (
              <>
                <tr className="align-top">
                  <td className="border-r border-black" /><td className="border-r border-black px-1 text-right text-[10px] font-bold italic">CGST</td>
                  <td className="border-r border-black" /><td className="border-r border-black" /><td className="border-r border-black" />
                  <td className="border-r border-black" /><td className="border-r border-black" /><td className="border-r border-black" /><td className="border-r border-black" />
                  <td className="whitespace-nowrap border-r border-black px-1 text-right text-[10px] font-bold">{money(t?.cgstAmount)}</td>
                </tr>
                <tr className="align-top">
                  <td className="border-r border-black" /><td className="border-r border-black px-1 text-right text-[10px] font-bold italic">SGST</td>
                  <td className="border-r border-black" /><td className="border-r border-black" /><td className="border-r border-black" />
                  <td className="border-r border-black" /><td className="border-r border-black" /><td className="border-r border-black" /><td className="border-r border-black" />
                  <td className="whitespace-nowrap border-r border-black px-1 text-right text-[10px] font-bold">{money(t?.sgstAmount)}</td>
                </tr>
              </>
            )}

            {!!t?.roundOff && (
              <tr className="align-top">
                <td className="border-r border-black" /><td className="border-r border-black px-1 text-right text-[10px] italic">Round Off</td>
                <td className="border-r border-black" /><td className="border-r border-black" /><td className="border-r border-black" />
                <td className="border-r border-black" /><td className="border-r border-black" /><td className="border-r border-black" /><td className="border-r border-black" />
                <td className="whitespace-nowrap border-r border-black px-1 text-right text-[10px]">{money(t.roundOff)}</td>
              </tr>
            )}

            {/* filler keeps the invoice body a consistent height */}
            {Array.from({ length: blankRows }, (_, i) => (
              <tr key={`blank-${i}`}>
                {Array.from({ length: 10 }, (_, j) => <td key={j} className="border-r border-black px-1 py-1.5">&nbsp;</td>)}
              </tr>
            ))}

            {/* Borders live on the cells, not the row — a `border-t` on <tr> is
                dropped by browsers under border-collapse, leaving a broken rule. */}
            <tr>
              <td className="border-y border-r border-black" />
              <td className="border-y border-r border-black px-1 py-0.5 text-right text-[10px] font-bold">Total</td>
              <td className="border-y border-r border-black" /><td className="border-y border-r border-black" /><td className="border-y border-r border-black" />
              <td className="whitespace-nowrap border-y border-r border-black px-1 text-right text-[10px] font-bold">
                {bill.totalQuantity} {items[0]?.unit || 'PCS'}
              </td>
              <td className="border-y border-r border-black" /><td className="border-y border-r border-black" /><td className="border-y border-r border-black" />
              <td className="whitespace-nowrap border-y border-r border-black px-1 text-right text-[11px] font-bold">₹&nbsp;{money(t?.grandTotal)}</td>
            </tr>
          </tbody>
        </table>

        {/* ── amount in words ── */}
        <div className="border-b border-r border-black px-2 py-0.5">
          <p className="text-[8px]">Amount Chargeable (in words )</p>
          <div className="flex items-start justify-between gap-2">
            <p className="text-[10px] font-bold">{bill.amountInWords}</p>
            <span className="shrink-0 text-[8px] italic">E. &amp; O.E</span>
          </div>
        </div>

        {/* ── tax breakup ── */}
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th rowSpan={2} className="w-[40%] border-b border-r border-black px-1 text-center text-[9px] font-normal">Taxable<br />Value</th>
              {t?.interState ? (
                <th colSpan={2} className="border-b border-r border-black px-1 text-center text-[9px] font-normal">IGST</th>
              ) : (
                <>
                  <th colSpan={2} className="border-b border-r border-black px-1 text-center text-[9px] font-normal">CGST</th>
                  <th colSpan={2} className="border-b border-r border-black px-1 text-center text-[9px] font-normal">SGST/UTGST</th>
                </>
              )}
              <th rowSpan={2} className="border-b border-r border-black px-1 text-center text-[9px] font-normal">Total<br />Tax Amount</th>
            </tr>
            <tr>
              <th className="border-b border-r border-black px-1 text-center text-[9px] font-normal">Rate</th>
              <th className="border-b border-r border-black px-1 text-center text-[9px] font-normal">Amount</th>
              {!t?.interState && (
                <>
                  <th className="border-b border-r border-black px-1 text-center text-[9px] font-normal">Rate</th>
                  <th className="border-b border-r border-black px-1 text-center text-[9px] font-normal">Amount</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="whitespace-nowrap border-b border-r border-black px-1 text-right text-[10px]">{money(t?.taxableValue)}</td>
              {t?.interState ? (
                <>
                  <td className="border-b border-r border-black px-1 text-center text-[10px]">{t.igstRate}%</td>
                  <td className="whitespace-nowrap border-b border-r border-black px-1 text-right text-[10px]">{money(t.igstAmount)}</td>
                </>
              ) : (
                <>
                  <td className="border-b border-r border-black px-1 text-center text-[10px]">{t?.cgstRate}%</td>
                  <td className="whitespace-nowrap border-b border-r border-black px-1 text-right text-[10px]">{money(t?.cgstAmount)}</td>
                  <td className="border-b border-r border-black px-1 text-center text-[10px]">{t?.sgstRate}%</td>
                  <td className="whitespace-nowrap border-b border-r border-black px-1 text-right text-[10px]">{money(t?.sgstAmount)}</td>
                </>
              )}
              <td className="whitespace-nowrap border-b border-r border-black px-1 text-right text-[10px]">{money(t?.totalTax)}</td>
            </tr>
            <tr>
              <td className="whitespace-nowrap border-b border-r border-black px-1 text-right text-[10px] font-bold">
                <span className="float-left pl-1">Total:</span>{money(t?.taxableValue)}
              </td>
              {t?.interState ? (
                <>
                  <td className="border-b border-r border-black" />
                  <td className="whitespace-nowrap border-b border-r border-black px-1 text-right text-[10px] font-bold">{money(t.igstAmount)}</td>
                </>
              ) : (
                <>
                  <td className="border-b border-r border-black" />
                  <td className="whitespace-nowrap border-b border-r border-black px-1 text-right text-[10px] font-bold">{money(t?.cgstAmount)}</td>
                  <td className="border-b border-r border-black" />
                  <td className="whitespace-nowrap border-b border-r border-black px-1 text-right text-[10px] font-bold">{money(t?.sgstAmount)}</td>
                </>
              )}
              <td className="whitespace-nowrap border-b border-r border-black px-1 text-right text-[10px] font-bold">{money(t?.totalTax)}</td>
            </tr>
          </tbody>
        </table>

        {/* ── tax in words ── */}
        <div className="border-b border-r border-black px-2 py-0.5">
          <span className="text-[8px]">Tax Amount (in words) : </span>
          <span className="text-[10px] font-bold">{bill.taxAmountInWords}</span>
        </div>

        {/* ── declaration + bank ── */}
        <div className="grid grid-cols-2">
          <div className="border-b border-r border-black px-2 py-1">
            <p className="text-[8px] underline">Declaration</p>
            <ol className="text-[8px] leading-tight">
              {(c.declarations || []).map((d, i) => <li key={i}>{i + 1}. {d}</li>)}
            </ol>
          </div>
          <div className="border-b border-r border-black px-2 py-1">
            <p className="text-[8px]">Company's Bank Details</p>
            <table className="text-[9px] leading-tight">
              <tbody>
                {[
                  ["A/c Holder's Name", c.bankAccountName],
                  ['Bank Name', c.bankName],
                  ['A/c No.', c.accountNumber],
                  ['Branch & IFS Code', [c.branchName, c.ifscCode].filter(Boolean).join(' & ')],
                  ['SWIFT Code', c.swiftCode],
                ].map(([k, v]) => (
                  <tr key={k as string}>
                    <td className="pr-1 align-top">{k}</td>
                    <td className="pr-1 align-top">:</td>
                    <td className="font-bold">{v || ' '}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-3 text-right">
              <p className="text-[9px] font-bold">
                for {c.companyName}{c.financialYear ? `  ${c.financialYear}` : ''}
              </p>
              <p className="mt-5 text-[8px]">Authorised Signatory</p>
            </div>
          </div>
        </div>
      </div>

      <p className="mt-1 text-center text-[8px]">SUBJECT TO {c.jurisdiction} JURISDICTION</p>
      <p className="text-center text-[8px]">This is a Computer Generated Invoice</p>
    </div>
  );
};
