import React from 'react';
import { Phone, MapPin, Mail, ArrowUpRight, ShieldCheck, Award, Building2, ChevronRight, Wrench, CheckCircle2 } from 'lucide-react';
import { BUSINESS_INFO, CATEGORIES } from '../data/instrumentsData';

interface FooterProps {
  onOpenPrivacy: () => void;
  onOpenTerms: () => void;
  onSelectCategory: (catId: string) => void;
  onNavigate: (page: 'home' | 'products' | 'media-blog' | 'career', section?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenPrivacy,
  onOpenTerms,
  onSelectCategory,
  onNavigate,
}) => {
  const currentYear = new Date().getFullYear();


  const serviceOfferings = [
    {
      title: 'Biomedical Calibration & QA',
      action: () => onNavigate('home', 'enquiry'),
    },
    {
      title: 'Annual Maintenance (AMC / CMC)',
      action: () => onNavigate('home', 'enquiry'),
    },
    {
      title: 'OT & ICU Turnkey Setup',
      action: () => onNavigate('home', 'enquiry'),
    },
    {
      title: 'Our Clients & Reviews',
      action: () => onNavigate('home', 'clients-feedback'),
    },
    {
      title: 'Media, Expos & Clinical Blog',
      action: () => onNavigate('media-blog'),
    },
    {
      title: 'Careers & Life at Criti Care',
      action: () => onNavigate('career'),
    },
    {
      title: 'Institutional Quotation',
      action: () => onNavigate('home', 'enquiry'),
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-24 sm:pb-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">

          {/* ── COL 1: Company Profile & Credentials (Cols 4) ── */}
          <div className="lg:col-span-4 space-y-4">
            {/* Brand Logo & Official Emblem with ECG Pulse */}
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                if (onNavigate) onNavigate('home');
              }}
              className="flex items-center gap-3 group cursor-pointer inline-flex"
            >
              {/* Official Visiting Card "Cc" Red Emblem with ECG Pulse */}
              <div className="relative flex items-center shrink-0">
                <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-white shadow-[0_0_20px_rgba(239,68,68,0.65)] ring-2 ring-red-500/50 group-hover:scale-105 group-hover:shadow-[0_0_30px_rgba(239,68,68,0.85)] transition-all bg-white flex items-center justify-center p-0.5">
                  <img
                    src="/images/criti_care_emblem.jpg"
                    alt="Criti Care Medical Equipments Official Logo"
                    className="w-full h-full object-cover scale-105"
                  />
                </div>
                {/* Connected ECG pulse line (exact match to official logo) */}
                <svg
                  className="w-9 h-7 text-red-500 -ml-1 stroke-current fill-none stroke-[2.6] drop-shadow-[0_0_10px_rgba(239,68,68,0.8)] animate-pulse"
                  viewBox="0 0 32 16"
                >
                  <path d="M0 8h6l3-7 4 15 4-11 3 5 3-2h9" />
                </svg>
              </div>

              <div className="flex flex-col justify-center">
                <div className="flex items-baseline gap-1.5 leading-none">
                  <span className="font-['Outfit'] font-black text-2xl tracking-wide text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
                    CRITI
                  </span>
                  <span className="font-['Outfit'] font-black text-2xl tracking-wider text-red-500 drop-shadow-[0_0_25px_rgba(239,68,68,0.85)] flex items-center">
                    CARE
                    <span className="inline-block w-2 h-2 rounded-full bg-red-500 ml-1.5 shadow-[0_0_10px_#ef4444] animate-pulse" />
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-1">
                  <span className="font-mono text-[9px] tracking-[0.2em] text-red-400 uppercase font-black drop-shadow-xs">
                    MEDICAL EQUIPMENTS
                  </span>
                  <span className="text-slate-500">·</span>
                  <span className="text-[10px] text-sky-400 font-semibold italic tracking-wide drop-shadow-xs">
                    A Complete Healthcare Solutions
                  </span>
                </div>
              </div>
            </a>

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
              <div className="flex items-center gap-2.5 text-xs text-slate-300">
                <img loading="lazy" decoding="async"
                  src="/founder.png"
                  alt={BUSINESS_INFO.executive}
                  className="w-7 h-7 rounded-full object-cover border border-amber-400/80 shadow-xs shrink-0"
                />
                <span>
                  Founder &amp; Chief Executive: <strong className="text-white">{BUSINESS_INFO.executive}</strong>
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
                  onClick={() => onSelectCategory(cat.id)}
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
        <div className="mt-10 pt-6 border-t border-slate-900/80 flex flex-col lg:flex-row items-center justify-between gap-4 text-slate-400 text-xs">
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 text-center sm:text-left">
            <p className="text-slate-400">
              © {currentYear} <span className="text-slate-300 font-medium">{BUSINESS_INFO.name}</span>. All rights reserved.
            </p>
            <span className="hidden sm:inline text-slate-700">·</span>
            <span className="text-slate-400 text-[11px]">Raipur &amp; Bilaspur, Chhattisgarh</span>
            <span className="hidden sm:inline text-slate-700">·</span>
            {/* Professional Designed By Badge */}
            <a
              href="https://zentrixs.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/90 hover:bg-slate-850 text-slate-400 hover:text-white border border-slate-800/90 hover:border-slate-700 text-[11px] font-medium transition-all group shadow-xs"
            >
              <span className="text-slate-400">Designed by</span>
              <span className="font-semibold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-indigo-300 group-hover:from-cyan-300 group-hover:to-white transition-all">
                zentrixs.in
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400/80 group-hover:bg-cyan-300 shadow-[0_0_6px_#38bdf8] transition-all" />
            </a>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-xs">
            <button
              onClick={onOpenPrivacy}
              className="text-slate-400 hover:text-cyan-400 transition-colors cursor-pointer font-medium"
            >
              Privacy Policy
            </button>
            <span className="text-slate-700">·</span>
            <button
              onClick={onOpenTerms}
              className="text-slate-400 hover:text-cyan-400 transition-colors cursor-pointer font-medium"
            >
              Terms of Supply
            </button>
            <span className="text-slate-700">·</span>
            <button
              onClick={() => {
                localStorage.removeItem('criti_cookie_consent');
                window.dispatchEvent(new Event('open-cookie-banner'));
              }}
              className="text-slate-400 hover:text-cyan-400 transition-colors cursor-pointer inline-flex items-center gap-1.5 font-medium"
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
