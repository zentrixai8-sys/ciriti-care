import React from 'react';
import { ShieldCheck, MapPin, Building2, Phone, MessageSquare, Award, CheckCircle2, Sparkles, Quote } from 'lucide-react';
import { BUSINESS_INFO } from '../data/instrumentsData';
import { Founder3DMagazine } from './Founder3DMagazine';

export const AboutSection: React.FC = () => {
  return (
    <section id="about" className="py-24 bg-gradient-to-b from-slate-950 via-[#071326] to-slate-950 text-white relative overflow-hidden border-t border-slate-800 scroll-mt-16">
      {/* Ambient Lighting Ribbons */}
      <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 left-10 w-[500px] h-[500px] bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:24px_24px] opacity-25 pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Heading Badge */}
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-400/30 text-amber-400 text-xs font-mono font-bold uppercase tracking-widest shadow-xs">
            <Award className="w-3.5 h-3.5" />
            <span>FOUNDER &amp; LEADERSHIP SPOTLIGHT</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white font-display">
            The Vision Behind <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300">{BUSINESS_INFO.shortName}</span>
          </h2>
          <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
            Delivering precision healthcare technology, authorised OEM partnerships, and compassionate biomedical engineering to hospitals across Chhattisgarh and Central India.
          </p>
        </div>

        {/* ── 3D MAGAZINE SHOWCASE STAGE (Framer 3D-Magazine Style) ── */}
        <div className="mb-14 relative bg-gradient-to-br from-slate-900/90 via-[#0c1f3d]/90 to-slate-950/95 rounded-3xl border-2 border-slate-700/80 hover:border-amber-400/60 shadow-[0_20px_60px_rgba(0,0,0,0.7)] backdrop-blur-xl overflow-hidden transition-all duration-500">
          
          {/* Top Ambient Ribbon */}
          <div className="h-1.5 w-full bg-gradient-to-r from-cyan-500 via-amber-400 to-cyan-500" />

          {/* Interactive 3D Magazine */}
          <div className="p-4 sm:p-6 lg:p-8">
            <Founder3DMagazine />
          </div>

          {/* Founder Executive Profile & Direct Connect Panel */}
          <div className="border-t border-slate-800/80 bg-slate-950/70 p-6 sm:p-8 lg:p-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
              
              <div className="lg:col-span-8 flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-6 text-left">
                {/* Founder Executive Portrait Badge */}
                <div className="relative shrink-0 group">
                  <div className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-amber-500 via-sky-400 to-amber-500 opacity-60 blur-sm group-hover:opacity-100 transition-opacity" />
                  <img loading="lazy" decoding="async"
                    src="/founder_executive.jpg"
                    alt={BUSINESS_INFO.executive}
                    className="relative w-20 h-24 sm:w-24 sm:h-28 rounded-2xl object-cover object-top border-2 border-amber-400/90 shadow-2xl"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/founder.png';
                    }}
                  />
                  <div className="absolute -bottom-2 -right-2 px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-mono text-[9px] font-black uppercase tracking-wider shadow-md flex items-center gap-1 border border-amber-300">
                    <Award className="w-2.5 h-2.5" />
                    <span>FOUNDER</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-mono text-cyan-300 font-bold">
                    <Sparkles className="w-4 h-4 text-cyan-400" />
                    <span>EXECUTIVE LEADERSHIP NOTE</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black text-white font-serif">
                    {BUSINESS_INFO.executive} &mdash; <span className="text-amber-400 font-sans text-lg font-bold">Founder &amp; Chief Executive</span>
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Established under the visionary leadership of <strong className="text-white">{BUSINESS_INFO.executive}</strong>, <strong className="text-amber-400">{BUSINESS_INFO.name}</strong> stands as Chhattisgarh's premier clinical partner. We provide hospitals across Raipur, Bilaspur, and Central India with certified medical imaging, ICU ventilation, and 24/7 technical engineering uptime.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3 justify-center">
                <a
                  href={`tel:${BUSINESS_INFO.phone}`}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs font-mono shadow-lg hover:shadow-[0_0_20px_rgba(245,158,11,0.4)] transition-all"
                >
                  <Phone className="w-4 h-4" />
                  <span>Call Founder: {BUSINESS_INFO.displayPhone}</span>
                </a>

                <a
                  href={BUSINESS_INFO.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-600/60 text-emerald-300 font-bold text-xs font-mono shadow-md transition-all"
                >
                  <MessageSquare className="w-4 h-4 text-emerald-400" />
                  <span>Direct WhatsApp Channel</span>
                </a>
              </div>

            </div>
          </div>

        </div>

        {/* ── REGIONAL INFRASTRUCTURE & HUBS GRID ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          
          {/* Raipur HQ Card */}
          <div className="p-6 rounded-2xl bg-slate-950/80 border border-slate-800/80 hover:border-cyan-500/50 shadow-xl transition-all space-y-3">
            <div className="flex items-center gap-2.5 text-cyan-400 text-xs font-mono font-bold uppercase tracking-wider">
              <MapPin className="w-4 h-4 shrink-0" />
              <span>Head Office &amp; Central Spares Hub</span>
            </div>
            <h4 className="text-lg font-bold text-white font-display">
              Raipur, Chhattisgarh
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              {BUSINESS_INFO.headOffice}
            </p>
            <div className="pt-2 border-t border-slate-800/60 flex items-center gap-2 text-[11px] text-cyan-300 font-mono">
              <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
              <span>Biomedical Calibration &amp; Central Depot</span>
            </div>
          </div>

          {/* Bilaspur Branch Card */}
          <div className="p-6 rounded-2xl bg-slate-950/80 border border-slate-800/80 hover:border-amber-500/50 shadow-xl transition-all space-y-3">
            <div className="flex items-center gap-2.5 text-amber-400 text-xs font-mono font-bold uppercase tracking-wider">
              <Building2 className="w-4 h-4 shrink-0" />
              <span>Branch Office &amp; Service Centre</span>
            </div>
            <h4 className="text-lg font-bold text-white font-display">
              Bilaspur, Chhattisgarh
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              {BUSINESS_INFO.branchOffice}
            </p>
            <div className="pt-2 border-t border-slate-800/60 flex items-center gap-2 text-[11px] text-amber-300 font-mono">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
              <span>Northern CG Technical Support Hub</span>
            </div>
          </div>

          {/* Service Commitment Card */}
          <div className="p-6 rounded-2xl bg-slate-950/80 border border-slate-800/80 hover:border-emerald-500/50 shadow-xl transition-all space-y-3">
            <div className="flex items-center gap-2.5 text-emerald-400 text-xs font-mono font-bold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Authorised OEM Standards</span>
            </div>
            <h4 className="text-lg font-bold text-white font-display">
              ISO 13485 Support Protocols
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              Direct factory-trained biomedical engineers offering comprehensive AMC, CMC, and uptime guarantees for critical care suites.
            </p>
            <div className="pt-2 border-t border-slate-800/60 flex items-center gap-2 text-[11px] text-emerald-300 font-mono">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>24/7 Clinical Emergency Helpline</span>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
