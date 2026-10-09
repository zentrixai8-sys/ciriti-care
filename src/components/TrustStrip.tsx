import React from 'react';
import { Award, ShieldCheck, Layers, Headphones, Activity, Sparkles, CheckCircle2, ArrowRight } from 'lucide-react';
import { TRUST_PILLARS, PARTNER_BRANDS, BUSINESS_INFO } from '../data/instrumentsData';

export const TrustStrip: React.FC = () => {
  const icons = [Award, ShieldCheck, Layers, Headphones];

  return (
    <section className="relative border-y border-slate-200 bg-white shadow-xs">
      
      {/* ── AUTHORISED GLOBAL BRANDS PRESTIGE TICKER STRIP ── */}
      <div className="bg-gradient-to-r from-[#071326] via-[#0c1f3d] to-[#071326] text-white py-4 px-4 sm:px-6 lg:px-8 border-b-2 border-amber-400/40 shadow-lg relative overflow-hidden">
        {/* Subtle Ambient Light Ribbon */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-cyan-500/10 to-transparent pointer-events-none" />

        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center justify-between gap-4 relative z-10">
          
          <div className="flex items-center gap-2.5 text-amber-400 font-mono tracking-widest text-xs font-black shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />
            <span className="uppercase flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-400" />
              OFFICIAL AUTHORISED HEALTHCARE PARTNERS
            </span>
          </div>

          {/* Partner Brands Pills Strip */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5">
            {PARTNER_BRANDS.map((brand) => (
              <a
                key={brand.id}
                href="#clients-partners"
                className="group flex items-center gap-2 py-1.5 px-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 hover:border-amber-400 shadow-sm hover:shadow-[0_0_15px_rgba(245,158,11,0.25)] transition-all text-xs hover:scale-105"
              >
                {brand.logoUrl ? (
                  <div className="w-5 h-5 rounded bg-white p-0.5 flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
                    <img
                      src={brand.logoUrl}
                      alt={brand.name}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                ) : (
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: brand.accent }}
                  />
                )}
                <span className="font-extrabold text-white group-hover:text-amber-400 transition-colors font-display tracking-tight">
                  {brand.name}
                </span>
                <span className="text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded bg-white/10 text-cyan-300 border border-cyan-400/25">
                  {brand.isServicePartner ? 'Service Partner' : 'Authorised'}
                </span>
              </a>
            ))}
          </div>

          <a
            href="#clients-partners"
            className="hidden xl:inline-flex items-center gap-1.5 text-xs font-bold text-amber-400 hover:text-white transition-colors font-mono shrink-0 bg-amber-500/10 hover:bg-amber-500/20 px-3 py-1.5 rounded-lg border border-amber-400/30"
          >
            <span>View All Partners</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Trust Pillars */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 divide-y sm:divide-y-0 lg:divide-x divide-slate-100">
          {TRUST_PILLARS.map((pillar, idx) => {
            const Icon = icons[idx % icons.length];
            return (
              <div
                key={pillar.id}
                className={`pt-6 sm:pt-0 ${idx > 0 ? 'lg:pl-8' : ''} flex flex-col justify-between`}
              >
                <div>
                  <div className="flex items-center gap-3 mb-2.5">
                    <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center text-cyan-700 shrink-0 border border-slate-200/80">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[11px] font-mono tracking-wider uppercase text-slate-500 block">
                        {pillar.label}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 leading-tight">
                        {pillar.title}
                      </h3>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed font-normal">
                    {pillar.description}
                  </p>
                </div>

                <div className="mt-4 pt-2 flex items-center gap-2 text-xs font-mono text-cyan-800">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-cyan-600"></span>
                  <span className="font-semibold">{pillar.metric}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
