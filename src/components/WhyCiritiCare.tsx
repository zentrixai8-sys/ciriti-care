import React from 'react';
import { ShieldCheck, Layers, Headphones, Truck, FileText, Activity, CheckCircle2 } from 'lucide-react';
import { WHY_CIRITI_CARE } from '../data/instrumentsData';

export const WhyCiritiCare: React.FC = () => {
  const iconMap: Record<string, React.ReactNode> = {
    ShieldCheck: <ShieldCheck className="w-6 h-6 text-cyan-700" />,
    Layers: <Layers className="w-6 h-6 text-cyan-700" />,
    Headphones: <Headphones className="w-6 h-6 text-cyan-700" />,
    Truck: <Truck className="w-6 h-6 text-cyan-700" />,
    FileText: <FileText className="w-6 h-6 text-cyan-700" />,
    Activity: <Activity className="w-6 h-6 text-cyan-700" />,
  };

  const qcSteps = [
    { num: '01', title: 'Martensitic Drop Forging', desc: 'AISI 420 & 316L billet hot-drop forged for uniform grain density.' },
    { num: '02', title: 'CNC Precision Milling', desc: 'Micro-serration tooth profiling and calibrated box-joint tolerances.' },
    { num: '03', title: 'Vacuum Heat Treatment', desc: 'Quenched to HRC 52-56 (Steel) and HRC 70 (Tungsten Carbide).' },
    { num: '04', title: 'Artisan Bench Alignment', desc: 'Individual hand-finishing for blade shear and ratchet tension feel.' },
    { num: '05', title: 'Nitric Passivation', desc: 'Chemical bath removes free iron molecules, preventing autoclave corrosion.' },
    { num: '06', title: 'Laser Etch & 100% Optical QC', desc: 'Lot traceability mark and stereo-microscopic edge inspection.' },
  ];

  return (
    <section id="why-us" className="py-20 bg-slate-50 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="text-xs font-mono tracking-wider uppercase text-cyan-700 font-semibold mb-2">
            ADVANTAGES & CAPABILITIES
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance font-display">
            Why Ciriti Care
          </h2>
          <p className="mt-4 text-base text-slate-600 leading-relaxed">
            Delivering surgical-grade dependability to healthcare professionals and surgical centers across Chhattisgarh.
          </p>
        </div>

        {/* 6 Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          {WHY_CIRITI_CARE.map((item, index) => (
            <div
              key={item.title}
              className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-lg bg-slate-100 flex items-center justify-center mb-4 border border-slate-200/80">
                  {iconMap[item.iconName]}
                </div>
                
                <div className="text-[11px] font-mono text-slate-400 mb-1">
                  Pillar 0{index + 1}
                </div>

                <h3 className="text-lg font-bold text-slate-900 leading-snug">
                  {item.title}
                </h3>

                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="mt-6 pt-3 border-t border-slate-100 flex items-center gap-2 text-xs font-medium text-cyan-700">
                <span>Verified Protocol</span>
                <span className="text-slate-300">·</span>
                <span className="font-mono text-slate-400">Clinical Focus</span>
              </div>
            </div>
          ))}
        </div>

        {/* Unique Quality Assurance Manufacturing Flow */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-slate-100 gap-3">
            <div>
              <span className="text-xs font-mono uppercase text-cyan-700 font-bold">Traceability & Calibration</span>
              <h3 className="text-xl font-bold text-slate-900 font-display">6-Stage Surgical Quality Verification</h3>
            </div>
            <span className="text-xs font-mono text-slate-500 bg-slate-50 px-3 py-1.5 rounded border border-slate-200 self-start md:self-auto">
              Zero Defect Standard
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-6">
            {qcSteps.map((step) => (
              <div key={step.num} className="flex items-start gap-3.5">
                <span className="font-mono text-sm font-bold text-cyan-700 bg-cyan-50 px-2 py-1 rounded border border-cyan-100">
                  {step.num}
                </span>
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">{step.title}</h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
};
