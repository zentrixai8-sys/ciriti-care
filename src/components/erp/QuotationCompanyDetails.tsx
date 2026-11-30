import { Mail, Phone } from 'lucide-react';
import { quotationCompany } from '../../utils/quotationCompany';

export function QuotationCompanyDetails() {
  const { name, address, phones, email, gstin } = quotationCompany;
  return (
    <section aria-label="Issuing company" className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5">
      <h4 className="text-sm font-bold text-slate-900 sm:text-base">{name}</h4>
      <address className="mt-1 text-xs leading-5 not-italic text-slate-700">{address.join(', ')}</address>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-700">
        <div className="flex flex-wrap items-center gap-x-2">
          <Phone aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          {phones.map(phone => (
            <a key={phone} href={'tel:+91' + phone} className="whitespace-nowrap hover:underline">+91 {phone}</a>
          ))}
        </div>
        <a href={'mailto:' + email} className="inline-flex min-w-0 items-center gap-1.5 hover:underline">
          <Mail aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          <span className="break-all">{email}</span>
        </a>
      </div>
      <p className="mt-2 text-xs text-slate-800"><strong>GSTIN:</strong> <span className="font-mono">{gstin}</span></p>
    </section>
  );
}
