import React from 'react';
import { ShieldCheck, MapPin, Building2, Phone, MessageSquare, Award, CheckCircle2, Sparkles, Quote } from 'lucide-react';
import { BUSINESS_INFO } from '../data/instrumentsData';
import { FounderSpotlight } from './FounderSpotlight';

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

        {/* ── FOUNDER SPOTLIGHT ── */}
        <div className="mb-20">
          <FounderSpotlight />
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
