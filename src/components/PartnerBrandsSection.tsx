import React, { useState } from 'react';
import {
  Award,
  ShieldCheck,
  ArrowRight,
  ExternalLink,
  Activity,
  HeartPulse,
  Stethoscope,
  Baby,
  Cpu,
  Sparkles,
  CheckCircle2,
  Wrench,
  Building2,
  PhoneCall,
  Clock,
  BadgeCheck,
  FileCheck2,
} from 'lucide-react';
import { PARTNER_BRANDS, BUSINESS_INFO, PartnerBrand } from '../data/instrumentsData';

interface PartnerBrandsSectionProps {
  onOpenEnquiry: (productName?: string) => void;
}

export const PartnerBrandsSection: React.FC<PartnerBrandsSectionProps> = ({ onOpenEnquiry }) => {
  const [activeCategory, setActiveCategory] = useState<string>('all');

  const filteredBrands = PARTNER_BRANDS.filter(
    (b) => activeCategory === 'all' || b.categoryTag === activeCategory
  );

  // Custom Logo Renderers matching official corporate identities on visiting card
  const renderBrandLogo = (brand: PartnerBrand) => {
    switch (brand.id) {
      case 'fujifilm':
        return (
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="text-2xl sm:text-3xl font-black tracking-tighter text-white font-sans">
                FUJIFILM
              </span>
              <span className="w-2.5 h-2.5 rounded-full bg-red-600 shadow-[0_0_12px_#dc2626] animate-pulse" />
            </div>
            <div className="inline-flex items-center gap-1 mt-0.5">
              <span className="text-[10px] font-mono font-bold tracking-widest text-red-400 uppercase bg-red-950/80 px-2 py-0.5 rounded border border-red-500/40">
                ★ Authorised Service Partner
              </span>
            </div>
          </div>
        );

      case 'fisher-paykel':
        return (
          <div className="flex flex-col">
            <div className="flex items-baseline gap-1">
              <span className="text-xl sm:text-2xl font-bold tracking-tight text-white font-display">
                Fisher &amp; Paykel
              </span>
            </div>
            <span className="text-xs font-mono font-black tracking-[0.25em] text-cyan-400 uppercase mt-0.5">
              HEALTHCARE
            </span>
          </div>
        );

      case 'cardiolabs':
        return (
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white font-display">
                Cardiolabs
              </span>
              <svg className="w-6 h-4 text-emerald-400 stroke-current fill-none stroke-2" viewBox="0 0 24 16">
                <path d="M0 8h4l2.5-6 3.5 13 3-9 2 4 2-2H24" />
              </svg>
            </div>
            <span className="text-[11px] font-serif italic text-emerald-300 tracking-wide mt-0.5">
              technology matters...
            </span>
          </div>
        );

      case 'zeal-medical':
        return (
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-400 font-bold text-sm">
                Zm
              </div>
              <div>
                <span className="text-xl sm:text-2xl font-black tracking-tight text-white font-display">
                  Zeal
                </span>
                <span className="text-xs font-mono font-bold text-amber-400 ml-1 tracking-widest uppercase">
                  MEDICAL
                </span>
              </div>
            </div>
            <span className="text-[10px] font-mono text-amber-300/90 tracking-wider mt-0.5">
              Cradling Life, Enabling Growth.
            </span>
          </div>
        );

      case 'plenumtek':
        return (
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-green-500/20 border border-green-500/50 flex items-center justify-center text-green-400">
                <Cpu className="w-4 h-4" />
              </div>
              <span className="text-xl sm:text-2xl font-black tracking-tight text-white font-display">
                Plenumtek
              </span>
            </div>
            <span className="text-[10.5px] font-mono text-green-400 tracking-wider uppercase mt-0.5">
              Precision Biomedical Systems
            </span>
          </div>
        );

      default:
        return (
          <h3 className="text-2xl font-black text-white font-display">
            {brand.name}
          </h3>
        );
    }
  };

  const getBrandIcon = (id: string) => {
    switch (id) {
      case 'fujifilm':
        return <Activity className="w-5 h-5 text-rose-400" />;
      case 'fisher-paykel':
        return <HeartPulse className="w-5 h-5 text-cyan-400" />;
      case 'cardiolabs':
        return <Stethoscope className="w-5 h-5 text-emerald-400" />;
      case 'zeal-medical':
        return <Baby className="w-5 h-5 text-amber-400" />;
      case 'plenumtek':
        return <Cpu className="w-5 h-5 text-green-400" />;
      default:
        return <Award className="w-5 h-5 text-amber-400" />;
    }
  };

  return (
    <section
      id="partner-brands"
      className="py-24 sm:py-32 bg-[#050D1A] text-white relative overflow-hidden border-t border-slate-800"
    >
      {/* ── HIGH-END MEDICAL AMBIENT LIGHTING & TECH GRID ── */}
      <div
        className="absolute inset-0 opacity-[0.035] pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, #38bdf8 1px, transparent 0)',
          backgroundSize: '36px 36px',
        }}
      />
      <div className="absolute top-0 left-1/3 w-[650px] h-[650px] bg-cyan-600/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] bg-amber-500/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-1/2 left-10 w-72 h-72 bg-rose-600/10 rounded-full blur-[100px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* ── PRESTIGE SECTION HEADER (GOLDEN EMBLEM & CERTIFICATION) ── */}
        <div className="text-center max-w-4xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2.5 text-xs font-mono tracking-widest uppercase text-amber-400 bg-gradient-to-r from-amber-500/15 via-amber-400/20 to-amber-500/15 border border-amber-400/50 px-4 py-2 rounded-full font-bold mb-5 shadow-[0_0_24px_rgba(245,158,11,0.25)]">
            <Award className="w-4 h-4 text-amber-400 animate-spin-slow" />
            <span>★ OFFICIAL AUTHORISED SERVICE &amp; SALES PARTNERSHIP ★</span>
          </div>

          <h2 className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tight text-white uppercase font-display leading-[1.08]">
            WORLD-CLASS HEALTHCARE BRANDS &amp; OEM SYSTEMS<span className="text-amber-400">.</span>
          </h2>

          <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-3xl mx-auto">
            <span className="font-bold text-white">{BUSINESS_INFO.name}</span> is Chhattisgarh&apos;s authorized clinical partner and certified service provider for global medical engineering pioneers. Every unit is backed by OEM factory warranty, authorized calibrations, and certified biomedical service teams.
          </p>

          {/* 3 Key Trust Pillars Chips */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-xs font-mono text-slate-300">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/90 border border-slate-700/80 shadow-xs">
              <BadgeCheck className="w-4 h-4 text-emerald-400" />
              <span>100% Genuine OEM Certified</span>
            </div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/90 border border-slate-700/80 shadow-xs">
              <Wrench className="w-4 h-4 text-amber-400" />
              <span>Factory-Trained Bio-Medical Engineers</span>
            </div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/90 border border-slate-700/80 shadow-xs">
              <Clock className="w-4 h-4 text-cyan-400" />
              <span>24/7 Central India Critical Care Support</span>
            </div>
          </div>
        </div>

        {/* ── INTERACTIVE CATEGORY FILTER TABS ── */}
        <div className="flex items-center justify-center flex-wrap gap-2 mb-12">
          {[
            { id: 'all', label: 'All 5 Authorised Brands' },
            { id: 'radiology', label: 'Radiology & Endoscopy' },
            { id: 'icu', label: 'ICU & Respiratory' },
            { id: 'cardiac', label: 'Cardiology Diagnostics' },
            { id: 'neonatal', label: 'Neonatal & NICU' },
            { id: 'biomedical', label: 'Biomedical & OT' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveCategory(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer font-mono ${
                activeCategory === tab.id
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/25 scale-105'
                  : 'bg-slate-900/80 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── 5 PREMIUM AUTHORISED PARTNER CARDS GRID ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 mb-16">
          {filteredBrands.map((brand) => (
            <div
              key={brand.id}
              className={`group relative flex flex-col justify-between rounded-3xl bg-gradient-to-b from-slate-900/95 via-[#09152b]/90 to-slate-950/95 border transition-all duration-300 hover:-translate-y-2 p-7 sm:p-8 backdrop-blur-xl shadow-2xl overflow-hidden ${
                brand.isServicePartner
                  ? 'border-red-500/50 hover:border-red-400 shadow-[0_0_30px_rgba(225,29,72,0.15)] hover:shadow-[0_0_40px_rgba(225,29,72,0.25)]'
                  : 'border-slate-800 hover:border-amber-400/60 hover:shadow-[0_0_35px_rgba(245,158,11,0.18)]'
              }`}
            >
              {/* Top Accent Rim Light */}
              <div
                className="absolute top-0 left-0 right-0 h-1 transition-opacity duration-300"
                style={{
                  background: `linear-gradient(90deg, transparent, ${brand.accent}, transparent)`,
                }}
              />

              {/* Ambient Glow Orbs inside card */}
              <div
                className="absolute -top-20 -right-20 w-48 h-48 rounded-full blur-3xl opacity-20 pointer-events-none group-hover:opacity-40 transition-opacity"
                style={{ background: brand.accent }}
              />

              <div>
                {/* Brand Header & Authorised Stamp */}
                <div className="flex items-start justify-between gap-4 pb-6 mb-6 border-b border-slate-800/80">
                  <div className="flex-1">
                    {renderBrandLogo(brand)}
                  </div>

                  <div className="w-10 h-10 rounded-xl bg-slate-800/80 border border-slate-700/80 flex items-center justify-center shrink-0 shadow-inner group-hover:scale-110 transition-transform">
                    {getBrandIcon(brand.id)}
                  </div>
                </div>

                {/* Domain & Authorised Scope Badge */}
                <div className="mb-4">
                  <span className="text-[11px] font-mono font-bold tracking-wider uppercase text-cyan-400 block mb-1">
                    {brand.category}
                  </span>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-white/5 border border-white/10 text-[10px] font-mono text-slate-300 font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                    <span>{brand.role}</span>
                  </div>
                </div>

                {/* Description */}
                <p className="text-xs text-slate-300 leading-relaxed mb-6">
                  {brand.description}
                </p>

                {/* Flagship Systems / Clinical Equipment Chips */}
                <div className="space-y-2 mb-6">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
                    Key Systems &amp; Equipment Lines:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {brand.flagshipProducts.map((prod, pIdx) => (
                      <button
                        key={pIdx}
                        type="button"
                        onClick={() => onOpenEnquiry(`${brand.name} - ${prod}`)}
                        className="text-[10.5px] font-mono px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-amber-500/20 text-slate-300 hover:text-amber-300 border border-slate-700/60 hover:border-amber-400/50 transition-all text-left cursor-pointer flex items-center gap-1"
                        title={`Click to enquire about ${prod}`}
                      >
                        <CheckCircle2 className="w-2.5 h-2.5 text-cyan-400 shrink-0" />
                        <span>{prod}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Highlight Feature Box */}
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 text-[11px] text-slate-300 flex items-start gap-2 mb-6">
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span className="leading-snug">{brand.highlightFeature}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-800/80 space-y-2">
                <button
                  type="button"
                  onClick={() => onOpenEnquiry(`${brand.name} (${brand.category})`)}
                  className={`w-full py-3 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md ${
                    brand.isServicePartner
                      ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/20'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20'
                  }`}
                >
                  <span>Request Quotation &amp; Technical Specs</span>
                  <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
                </button>

                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 px-1 pt-1">
                  <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                    <FileCheck2 className="w-3 h-3" />
                    <span>OEM Certified Warranty</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenEnquiry(`${brand.name} Service & AMC Contract`)}
                    className="hover:text-amber-400 underline decoration-slate-600 hover:decoration-amber-400 cursor-pointer"
                  >
                    AMC &amp; Service Inquiry →
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ── EXECUTIVE AUTHORISATION BANNER & REGIONAL HUBS ── */}
        <div className="rounded-3xl bg-gradient-to-r from-[#0d1e38] via-slate-900 to-[#071326] border-2 border-amber-400/40 p-8 sm:p-10 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-amber-400 font-bold mb-3">
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                <span>OFFICIAL CHHATTISGARH HEALTHCARE PROCUREMENT DESK</span>
              </div>
              
              <h3 className="text-2xl sm:text-3xl font-black text-white font-display tracking-tight uppercase">
                Institutional Tenders, Hospital Setup &amp; Direct OEM AMC
              </h3>

              <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                Connect directly with <span className="text-white font-bold">{BUSINESS_INFO.executive}</span> ({BUSINESS_INFO.designation}) for turnkey hospital instrumentation, comprehensive biomedical maintenance, and authorized institutional procurement across Raipur, Bilaspur, and Central India.
              </p>

              {/* Office Badges */}
              <div className="mt-6 flex flex-wrap gap-4 text-xs font-mono">
                <div className="flex items-start gap-2 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                  <Building2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-white block">Head Office (Raipur):</span>
                    <span className="text-[11px] text-slate-400">{BUSINESS_INFO.headOffice}</span>
                  </div>
                </div>

                <div className="flex items-start gap-2 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                  <Building2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-white block">Branch Office (Bilaspur):</span>
                    <span className="text-[11px] text-slate-400">{BUSINESS_INFO.branchOffice}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Direct Connect Action Box */}
            <div className="flex flex-col sm:flex-row lg:flex-col gap-3 w-full lg:w-auto shrink-0">
              <a
                href={`tel:${BUSINESS_INFO.phone}`}
                className="py-3 px-6 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all hover:scale-105"
              >
                <PhoneCall className="w-4 h-4 stroke-[2.5]" />
                <span>Call Executive: {BUSINESS_INFO.displayPhone}</span>
              </a>

              <a
                href={BUSINESS_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="py-3 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition-all hover:scale-105"
              >
                <ExternalLink className="w-4 h-4" />
                <span>WhatsApp Official RFQ</span>
              </a>

              <span className="text-[10px] font-mono text-center text-slate-400">
                Email: {BUSINESS_INFO.email}
              </span>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
};
