import React from 'react';
import { Phone, MapPin, Mail, ArrowUpRight, ShieldCheck, Award, Building, Globe } from 'lucide-react';
import { BUSINESS_INFO, CATEGORIES, PARTNER_BRANDS } from '../data/instrumentsData';

interface FooterProps {
  onOpenPrivacy: () => void;
  onOpenTerms: () => void;
  onSelectCategory: (catId: string) => void;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenPrivacy,
  onOpenTerms,
  onSelectCategory,
}) => {
  const currentYear = new Date().getFullYear();

  const seoKeywords = [
    'Authorised FUJIFILM Partner Raipur',
    'Fisher & Paykel Healthcare Chhattisgarh',
    'Cardiolabs ECG Machines Bilaspur',
    'Zeal Medical Infant Radiant Warmers',
    'Plenumtek Medical Devices Raipur',
    'Criti Care Medical Equipments Raipur',
    'Criti Care Bilaspur Branch',
    'Surgical Equipment Supplier Chhattisgarh',
  ];

  return (
    <footer className="bg-slate-950 text-white border-t border-slate-800 font-sans">
      
      {/* Main Footer Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          
          {/* Brand & Purpose (Cols 4) */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <div className="relative w-10 h-10 shrink-0 rounded-full bg-red-600 flex items-center justify-center text-white font-black text-base shadow-md font-['Outfit'] border-2 border-white/20">
                <span>Cc</span>
              </div>
              <div className="flex flex-col">
                <div className="flex items-baseline gap-1.5 leading-none">
                  <span className="font-['Outfit'] font-black text-xl tracking-wide text-white">
                    CRITI
                  </span>
                  <span className="font-['Outfit'] font-extrabold text-xl tracking-wider text-red-500 flex items-center">
                    CARE
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500 ml-1 shadow-[0_0_8px_#ef4444]" />
                  </span>
                </div>
                <span className="font-mono text-[8px] tracking-[0.16em] text-slate-300 uppercase font-semibold mt-0.5">
                  MEDICAL EQUIPMENTS · HEALTHCARE SOLUTIONS
                </span>
              </div>
            </div>

            <p className="text-xs font-mono text-amber-400 font-semibold">
              Leadership: {BUSINESS_INFO.executive} ({BUSINESS_INFO.designation})
            </p>

            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              Authorised medical equipment distributor and healthcare solutions partner representing global leaders in medical imaging, respiratory care, cardiac diagnostics, neonatal equipment, and surgical instruments.
            </p>

            <div className="pt-2 flex flex-col gap-1.5 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Authorised Service Partner: FUJIFILM</span>
              </div>
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Fisher & Paykel, Cardiolabs, Zeal Medical, Plenumtek</span>
              </div>
            </div>
          </div>

          {/* Authorised Partner Brands (Cols 3) */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-mono uppercase tracking-wider text-amber-400 font-bold">
              Authorised Brands
            </h4>
            <div className="space-y-2 text-xs text-slate-300">
              {PARTNER_BRANDS.map((brand) => (
                <div key={brand.id} className="pb-1.5 border-b border-slate-900 last:border-0">
                  <div className="font-bold text-white flex items-center gap-1.5">
                    <span>{brand.name}</span>
                    <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-white/10 text-cyan-300">
                      {brand.badge.split(' ')[0]}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400">{brand.category}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Categories Links (Cols 2) */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-mono uppercase tracking-wider text-slate-300 font-semibold">
              Instruments
            </h4>
            <div className="flex flex-col space-y-1.5 text-xs text-slate-400">
              {CATEGORIES.slice(0, 6).map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => {
                    onSelectCategory(cat.id);
                    const el = document.getElementById('products');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="text-left hover:text-cyan-400 transition-colors truncate cursor-pointer"
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* Contact Details (Cols 3) */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-mono uppercase tracking-wider text-slate-300 font-semibold">
              Head & Branch Offices
            </h4>
            
            <div className="space-y-3 text-xs text-slate-300">
              {/* Head Office */}
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <div className="leading-snug text-slate-400">
                  <strong className="text-slate-200 block text-[11px]">Head Office (Raipur):</strong>
                  {BUSINESS_INFO.headOffice}
                </div>
              </div>

              {/* Branch Office */}
              <div className="flex items-start gap-2.5">
                <Building className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="leading-snug text-slate-400">
                  <strong className="text-slate-200 block text-[11px]">Branch Office (Bilaspur):</strong>
                  {BUSINESS_INFO.branchOffice}
                </div>
              </div>

              {/* Phone & Email */}
              <div className="flex items-center gap-2.5 pt-1">
                <Phone className="w-4 h-4 text-cyan-400 shrink-0" />
                <a
                  href={`tel:${BUSINESS_INFO.phone}`}
                  className="font-mono text-cyan-300 hover:text-white font-medium"
                >
                  {BUSINESS_INFO.displayPhone}
                </a>
              </div>

              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-cyan-400 shrink-0" />
                <a
                  href={`mailto:${BUSINESS_INFO.email}`}
                  className="font-mono text-slate-300 hover:text-white"
                >
                  {BUSINESS_INFO.email}
                </a>
              </div>

              <div className="pt-2">
                <a
                  href={BUSINESS_INFO.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-950/80 text-emerald-400 border border-emerald-800 rounded text-xs hover:bg-emerald-900 transition-colors"
                >
                  <span>Chat with Executive</span>
                  <ArrowUpRight className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>

        </div>

        {/* Local SEO Keywords Strip */}
        <div className="mt-12 pt-8 border-t border-slate-900 text-slate-400">
          <div className="text-[11px] font-mono uppercase text-slate-400 tracking-wider mb-2">
            Healthcare Supply & Service Network:
          </div>
          <div className="flex flex-wrap gap-2 text-xs text-slate-400">
            {seoKeywords.map((kw, i) => (
              <span key={kw} className="inline-flex items-center">
                <span>{kw}</span>
                {i < seoKeywords.length - 1 && (
                  <span className="text-slate-600 mx-2" aria-hidden="true">·</span>
                )}
              </span>
            ))}
          </div>
        </div>

        {/* Bottom Legal Copyright Bar */}
        <div className="mt-8 pt-6 border-t border-slate-900/60 flex flex-col md:flex-row items-center justify-between gap-4 text-slate-400 text-xs">
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 text-center sm:text-left">
            <p>
              © {currentYear} {BUSINESS_INFO.name}. All rights reserved. Raipur & Bilaspur, Chhattisgarh.
            </p>
            <span className="hidden sm:inline text-slate-700">|</span>
            {/* Powered By Zentrixs */}
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-400 bg-slate-900/90 px-2.5 py-1 rounded-full border border-slate-800">
              <span className="text-slate-400">Powered By</span>
              <a
                href="https://github.com/zentrixai8-sys"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-indigo-400 hover:from-cyan-300 hover:to-indigo-300 tracking-wider transition-all"
              >
                Zentrixs
              </a>
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_6px_#38bdf8]" />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs">
            <button
              onClick={onOpenPrivacy}
              className="hover:text-cyan-400 transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <span className="text-slate-700">·</span>
            <button
              onClick={onOpenTerms}
              className="hover:text-cyan-400 transition-colors cursor-pointer"
            >
              Terms of Supply
            </button>
            <span className="text-slate-700">·</span>
            <button
              onClick={() => {
                localStorage.removeItem('criti_cookie_consent');
                window.dispatchEvent(new Event('open-cookie-banner'));
              }}
              className="hover:text-cyan-400 transition-colors cursor-pointer inline-flex items-center gap-1 text-slate-400"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
              <span>Cookies & Security</span>
            </button>
          </div>
        </div>

      </div>
    </footer>
  );
};
