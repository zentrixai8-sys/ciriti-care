import React from 'react';
import {
  Phone, MapPin, Mail, ArrowUpRight, ShieldCheck, Award, Building2, ChevronRight, Wrench, CheckCircle2,
  Stethoscope, Activity, Wind, Waves, Baby, MonitorSmartphone, HeartPulse, Lightbulb,
  Gauge, Users, Newspaper, Briefcase, FileText, Siren,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

// Icon for each equipment department shown in the footer
const CATEGORY_ICONS: Record<string, LucideIcon> = {
  'icu-ventilators': Wind,
  'respiratory-hfnc': Waves,
  'neonatal-nicu': Baby,
  'patient-monitoring': MonitorSmartphone,
  'cardiac-ecg': HeartPulse,
  'ot-surgical-systems': Lightbulb,
};
import { BUSINESS_INFO, CATEGORIES } from '../data/instrumentsData';
import { BrandLogo } from './BrandLogo';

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


  const serviceOfferings: { title: string; icon: LucideIcon; emergency?: boolean; action: () => void }[] = [
    {
      title: 'Biomedical Calibration & QA',
      icon: Gauge,
      action: () => onNavigate('home', 'enquiry'),
    },
    {
      title: 'Annual Maintenance (AMC / CMC)',
      icon: Wrench,
      action: () => onNavigate('home', 'enquiry'),
    },
    {
      title: 'OT & ICU Turnkey Setup',
      icon: Building2,
      action: () => onNavigate('home', 'enquiry'),
    },
    {
      title: 'Our Clients & Reviews',
      icon: Users,
      action: () => onNavigate('home', 'clients-feedback'),
    },
    {
      title: 'Media, Expos & Clinical Blog',
      icon: Newspaper,
      action: () => onNavigate('media-blog'),
    },
    {
      title: 'Careers & Life at Criti Care',
      icon: Briefcase,
      action: () => onNavigate('career'),
    },
    {
      title: 'Institutional Quotation',
      icon: FileText,
      action: () => onNavigate('home', 'enquiry'),
    },
    {
      title: '24/7 Clinical Emergency Support',
      icon: Siren,
      emergency: true,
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-6">

          {/* ── COL 1: Company Profile & Credentials (Cols 4) ── */}
          <div className="lg:col-span-3 space-y-4">
            {/* Brand Logo & Official Emblem with ECG Pulse */}
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                if (onNavigate) onNavigate('home');
              }}
              className="flex items-center gap-3 group cursor-pointer inline-flex"
            >
              {/* Official logo lockup */}
              <BrandLogo
                variant="dark"
                className="h-14 sm:h-16 w-auto transition-transform duration-300 group-hover:scale-[1.03]"
              />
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
          <div className="lg:col-span-3">
            <div className="footer-panel group/panel relative h-full rounded-2xl p-[1px] bg-gradient-to-b from-amber-400/50 via-slate-800/60 to-slate-900/30">
              <div className="relative h-full rounded-[15px] bg-gradient-to-b from-[#0d1a33] to-[#070f20] p-4 sm:p-5 overflow-hidden">
                <div aria-hidden="true" className="pointer-events-none absolute -top-16 -right-16 w-40 h-40 rounded-full bg-amber-400/10 blur-3xl" />
                <div className="relative flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-[0_6px_18px_-4px_rgba(245,158,11,0.6)]">
                    <Stethoscope className="w-4.5 h-4.5 text-slate-950" />
                  </div>
                  <div>
                    <h4 className="text-[13px] font-mono uppercase tracking-[0.16em] text-amber-300 font-bold leading-none">
                      Clinical Solutions
                    </h4>
                    <p className="mt-1 text-[10.5px] text-slate-500">Browse equipment by department</p>
                  </div>
                </div>

                <div className="relative flex flex-col gap-1">
                  {CATEGORIES.slice(0, 6).map((cat, i) => {
                    const Icon = CATEGORY_ICONS[cat.id] ?? Activity;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => onSelectCategory(cat.id)}
                        className="footer-link group relative flex items-center gap-3 rounded-xl px-2.5 py-2 text-left cursor-pointer overflow-hidden"
                      >
                        <span className="footer-link-bg absolute inset-0 rounded-xl bg-gradient-to-r from-amber-400/15 via-amber-400/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 h-0 w-[3px] rounded-full bg-amber-400 group-hover:h-6 transition-all duration-300" />
                        <span className="relative w-7 h-7 rounded-lg bg-slate-800/80 border border-slate-700/70 flex items-center justify-center shrink-0 text-slate-400 group-hover:text-amber-300 group-hover:border-amber-400/50 group-hover:bg-amber-400/10 transition-colors">
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <span className="relative flex-1 text-[13px] leading-snug text-slate-300 group-hover:text-white transition-colors">
                          {cat.name}
                        </span>
                        <span className="relative text-[10px] font-mono text-slate-600 group-hover:hidden">
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <ChevronRight className="relative w-4 h-4 text-amber-400 hidden group-hover:block shrink-0 transition-transform group-hover:translate-x-0.5" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* ── COL 3: Hospital Services & Support (Cols 2) ── */}
          <div className="lg:col-span-3">
            <div className="relative h-full rounded-2xl p-[1px] bg-gradient-to-b from-cyan-400/50 via-slate-800/60 to-slate-900/30">
              <div className="relative h-full rounded-[15px] bg-gradient-to-b from-[#0b1a30] to-[#070f20] p-4 overflow-hidden">
                <div aria-hidden="true" className="pointer-events-none absolute -top-16 -left-16 w-40 h-40 rounded-full bg-cyan-400/10 blur-3xl" />
                <div className="relative flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-sky-600 flex items-center justify-center shadow-[0_6px_18px_-4px_rgba(34,211,238,0.55)]">
                    <Wrench className="w-4.5 h-4.5 text-slate-950" />
                  </div>
                  <div>
                    <h4 className="text-[13px] font-mono uppercase tracking-[0.16em] text-cyan-300 font-bold leading-none">
                      Hospital Services
                    </h4>
                    <p className="mt-1 text-[10.5px] text-slate-500">Support, service &amp; more</p>
                  </div>
                </div>

                <div className="relative flex flex-col gap-1">
                  {serviceOfferings.map((service) => {
                    const Icon = service.icon;
                    if (service.emergency) {
                      return (
                        <button
                          key={service.title}
                          onClick={service.action}
                          className="group relative mt-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-left cursor-pointer bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 shadow-[0_10px_24px_-10px_rgba(225,29,72,0.8)] transition-all"
                        >
                          <span className="relative flex w-7 h-7 items-center justify-center rounded-lg bg-white/15 shrink-0">
                            <span className="absolute inset-0 rounded-lg bg-white/30 animate-ping" />
                            <Icon className="relative w-3.5 h-3.5 text-white" />
                          </span>
                          <span className="flex-1 text-[13px] font-bold leading-snug text-white">{service.title}</span>
                          <Phone className="w-3.5 h-3.5 text-white/90 shrink-0" />
                        </button>
                      );
                    }
                    return (
                      <button
                        key={service.title}
                        onClick={service.action}
                        className="group relative flex items-center gap-3 rounded-xl px-2.5 py-2 text-left cursor-pointer overflow-hidden"
                      >
                        <span className="absolute inset-0 rounded-xl bg-gradient-to-r from-cyan-400/15 via-cyan-400/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 h-0 w-[3px] rounded-full bg-cyan-400 group-hover:h-6 transition-all duration-300" />
                        <span className="relative w-7 h-7 rounded-lg bg-slate-800/80 border border-slate-700/70 flex items-center justify-center shrink-0 text-slate-400 group-hover:text-cyan-300 group-hover:border-cyan-400/50 group-hover:bg-cyan-400/10 transition-colors">
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <span className="relative flex-1 text-[13px] leading-snug text-slate-300 group-hover:text-white transition-colors">
                          {service.title}
                        </span>
                        <ArrowUpRight className="relative w-3.5 h-3.5 text-slate-600 group-hover:text-cyan-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>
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
                  <Phone className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="text-slate-400">Official Communication:</span>
                  <a
                    href={`tel:+91${BUSINESS_INFO.officialPhone}`}
                    className="font-mono text-amber-300 hover:text-white font-medium"
                  >
                    {BUSINESS_INFO.officialDisplayPhone}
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
