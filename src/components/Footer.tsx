import React from 'react';
import { Phone, MapPin, Mail, ArrowUpRight, ShieldCheck, Award, Building2, ChevronRight, Wrench, CheckCircle2 } from 'lucide-react';
import { BUSINESS_INFO, CATEGORIES } from '../data/instrumentsData';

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

  const authorizedNetwork = [
    { name: 'FUJIFILM', role: 'Authorised Service Partner' },
    { name: 'Fisher & Paykel Healthcare', role: 'Respiratory & ICU' },
    { name: 'Cardiolabs', role: 'Critical Care Ventilators' },
    { name: 'Zeal Medical', role: 'Neonatal & NICU' },
    { name: 'Plenumtek', role: 'Biomedical Systems' },
    { name: 'BISTOS', role: 'Fetal & Maternal Monitoring' },
  ];

  const serviceOfferings = [
    {
      title: 'Biomedical Calibration & QA',
      action: () => {
        const el = document.getElementById('enquiry');
        el?.scrollIntoView({ behavior: 'smooth' });
      },
    },
    {
      title: 'Annual Maintenance (AMC / CMC)',
      action: () => {
        const el = document.getElementById('enquiry');
        el?.scrollIntoView({ behavior: 'smooth' });
      },
    },
    {
      title: 'OT & ICU Turnkey Setup',
      action: () => {
        const el = document.getElementById('enquiry');
        el?.scrollIntoView({ behavior: 'smooth' });
      },
    },
    {
      title: 'Hospital Tray Builder',
      action: () => {
        const el = document.getElementById('tray-builder');
        el?.scrollIntoView({ behavior: 'smooth' });
      },
    },
    {
      title: 'Institutional Quotation',
      action: () => {
        const el = document.getElementById('enquiry');
        el?.scrollIntoView({ behavior: 'smooth' });
      },
    },
    {
      title: '24/7 Clinical Emergency Support',
      action: () => {
        window.open(`tel:${BUSINESS_INFO.phone}`, '_self');
      },
    },
  ];

  const regionalCoverage = [
    'Raipur',
    'Bilaspur',
    'Durg-Bhilai',
    'Korba',
    'Rajnandgaon',
    'Raigarh',
    'Jagdalpur',
    'Ambikapur',
    'Mahasamund',
    'Dhamtari',
  ];

  return (
    <footer className="bg-slate-950 text-white border-t border-slate-800/80 font-sans">
      
      {/* Main Footer Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          
          {/* ── COL 1: Company Profile & Credentials (Cols 4) ── */}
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

            <p className="text-xs text-slate-300 leading-relaxed">
              Leading healthcare technology partner and authorized distributor for advanced medical imaging, intensive care mechanical ventilators, neonatal life support, and surgical equipment across Central India.
            </p>

            <div className="pt-2 space-y-2 border-t border-slate-900">
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  Authorised Service Partner: <strong className="text-white">FUJIFILM</strong>
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <Award className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  Leadership: <strong className="text-white">{BUSINESS_INFO.executive}</strong> ({BUSINESS_INFO.designation})
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>ISO 13485 &amp; Biomedical Engineering Standard Support</span>
              </div>
            </div>
          </div>

          {/* ── COL 2: Clinical Solutions / Portfolios (Cols 3) ── */}
          <div className="lg:col-span-3 space-y-3.5">
            <h4 className="text-xs font-mono uppercase tracking-wider text-amber-400 font-bold flex items-center gap-1.5">
              <span>Clinical Solutions</span>
            </h4>
            <div className="flex flex-col space-y-2 text-xs text-slate-300">
              {CATEGORIES.slice(0, 6).map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => {
                    onSelectCategory(cat.id);
                    const el = document.getElementById('products');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="group flex items-center justify-between text-left text-slate-300 hover:text-cyan-400 transition-colors py-1 border-b border-slate-900/80 cursor-pointer"
                >
                  <span className="truncate group-hover:translate-x-1 transition-transform">
                    {cat.name}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-cyan-400 transition-colors shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {/* ── COL 3: Hospital Services & Support (Cols 2) ── */}
          <div className="lg:col-span-2 space-y-3.5">
            <h4 className="text-xs font-mono uppercase tracking-wider text-slate-200 font-bold flex items-center gap-1.5">
              <span>Hospital Services</span>
            </h4>
            <div className="flex flex-col space-y-2 text-xs text-slate-300">
              {serviceOfferings.map((service, index) => (
                <button
                  key={index}
                  onClick={service.action}
                  className="group flex items-center justify-between text-left text-slate-400 hover:text-white transition-colors py-1 border-b border-slate-900/80 cursor-pointer"
                >
                  <span className="truncate group-hover:translate-x-1 transition-transform">
                    {service.title}
                  </span>
                  <ArrowUpRight className="w-3 h-3 text-slate-600 group-hover:text-amber-400 transition-colors shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {/* ── COL 4: Offices & Contact Channels (Cols 3) ── */}
          <div className="lg:col-span-3 space-y-3.5">
            <h4 className="text-xs font-mono uppercase tracking-wider text-slate-200 font-bold">
              Offices &amp; Contact
            </h4>
            
            <div className="space-y-3 text-xs text-slate-300">
              {/* Head Office Raipur */}
              <div className="flex items-start gap-2.5 p-2 rounded-lg bg-slate-900/50 border border-slate-800/80">
                <MapPin className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <div className="leading-snug">
                  <span className="text-white font-semibold block text-[11px]">Head Office (Raipur):</span>
                  <span className="text-slate-400 text-[11px]">{BUSINESS_INFO.headOffice}</span>
                </div>
              </div>

              {/* Branch Office Bilaspur */}
              <div className="flex items-start gap-2.5 p-2 rounded-lg bg-slate-900/50 border border-slate-800/80">
                <Building2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="leading-snug">
                  <span className="text-white font-semibold block text-[11px]">Branch Office (Bilaspur):</span>
                  <span className="text-slate-400 text-[11px]">{BUSINESS_INFO.branchOffice}</span>
                </div>
              </div>

              {/* Direct Call & Email */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <a
                    href={`tel:${BUSINESS_INFO.phone}`}
                    className="font-mono text-cyan-300 hover:text-white font-medium"
                  >
                    {BUSINESS_INFO.displayPhone}
                  </a>
                </div>

                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <a
                    href={`mailto:${BUSINESS_INFO.email}`}
                    className="font-mono text-slate-400 hover:text-white"
                  >
                    {BUSINESS_INFO.email}
                  </a>
                </div>
              </div>

              {/* Direct WhatsApp CTA Button */}
              <div className="pt-1">
                <a
                  href={BUSINESS_INFO.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 bg-emerald-950/70 text-emerald-300 border border-emerald-700/80 hover:bg-emerald-900/80 rounded-lg text-xs font-semibold shadow-xs transition-colors"
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_6px_#34d399]" />
                  <span>Chat with Executive (WhatsApp)</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>

        </div>

        {/* ── SLEEK AUTHORISED NETWORK STRIP (Replaces clunky vertical list) ── */}
        <div className="mt-12 pt-6 border-t border-slate-900 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Award className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="font-semibold text-slate-300 uppercase tracking-wider text-[11px] font-mono">
              Authorized Service &amp; Distribution Network:
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
            {authorizedNetwork.map((brand) => (
              <span
                key={brand.name}
                className="px-2.5 py-1 rounded-md bg-slate-900/90 border border-slate-800 text-slate-300 text-[11px] font-medium flex items-center gap-1.5"
              >
                <span className="text-white font-semibold">{brand.name}</span>
                <span className="text-[9px] font-mono text-cyan-400 bg-cyan-950/60 px-1 py-0.2 rounded border border-cyan-800/40">
                  {brand.role}
                </span>
              </span>
            ))}
          </div>
        </div>

        {/* ── REGIONAL HEALTHCARE SUPPLY STRIP ── */}
        <div className="mt-6 pt-6 border-t border-slate-900/60 text-slate-400 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono uppercase text-slate-400 tracking-wider">
              Serving Healthcare Facilities Across:
            </span>
            {regionalCoverage.map((city, i) => (
              <span key={city} className="inline-flex items-center text-slate-400">
                <span>{city}</span>
                {i < regionalCoverage.length - 1 && (
                  <span className="text-slate-700 mx-2" aria-hidden="true">·</span>
                )}
              </span>
            ))}
          </div>
        </div>

        {/* ── BOTTOM LEGAL & ATTRIBUTION BAR ── */}
        <div className="mt-8 pt-6 border-t border-slate-900/60 flex flex-col md:flex-row items-center justify-between gap-4 text-slate-400 text-xs">
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 text-center sm:text-left">
            <p>
              © {currentYear} {BUSINESS_INFO.name}. All rights reserved. Raipur &amp; Bilaspur, Chhattisgarh.
            </p>
            <span className="hidden sm:inline text-slate-700">|</span>
            {/* Designed By zentrixs.in */}
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-400 bg-slate-900/90 px-2.5 py-1 rounded-full border border-slate-800">
              <span className="text-slate-400">Designed By</span>
              <a
                href="https://zentrixs.in"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-indigo-400 hover:from-cyan-300 hover:to-indigo-300 tracking-wider transition-all"
              >
                zentrixs.in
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
              <span>Cookies &amp; Security</span>
            </button>
          </div>
        </div>

      </div>
    </footer>
  );
};
