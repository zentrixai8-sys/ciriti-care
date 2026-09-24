import React from 'react';
import { Award, ShieldCheck, Layers, Headphones, Activity, Sparkles, CheckCircle2 } from 'lucide-react';
import { TRUST_PILLARS } from '../data/instrumentsData';

export const TrustStrip: React.FC = () => {
  const icons = [Award, ShieldCheck, Layers, Headphones];

  const surgicalDisciplines = [
    { name: 'General & Laparoscopic OT', count: '42+ Instruments', icon: '🩺' },
    { name: 'Cardiovascular & Vascular', count: '38+ Instruments', icon: '🫀' },
    { name: 'Neurosurgery & Spine', count: '29+ Instruments', icon: '🧠' },
    { name: 'Orthopedic & Trauma', count: '35+ Instruments', icon: '🦴' },
    { name: 'Ophthalmic & Micro-Vascular', count: '24+ Instruments', icon: '👁️' },
  ];

  return (
    <section className="relative border-y border-slate-200 bg-white shadow-xs">
      {/* Surgical Operative Specialty Quick Ribbon */}
      <div className="border-b border-slate-100 bg-gradient-to-r from-slate-900 via-[#071326] to-slate-900 text-white py-3.5 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-cyan-400 font-mono tracking-wider text-[11px] font-semibold uppercase">
            <Activity className="w-3.5 h-3.5 animate-pulse text-cyan-400" />
            <span>Operative Field Specialities · Ready For Immediate OT Dispatch</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4">
            {surgicalDisciplines.map((d) => (
              <a
                key={d.name}
                href="#products"
                className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-md bg-white/5 hover:bg-white/15 border border-white/10 text-[11px] text-slate-200 transition-colors"
              >
                <span>{d.icon}</span>
                <span className="font-medium text-slate-100">{d.name}</span>
                <span className="text-[9px] font-mono text-cyan-400 opacity-80">({d.count.split(' ')[0]})</span>
              </a>
            ))}
          </div>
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
