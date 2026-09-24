import React from 'react';
import { ShieldCheck, MapPin, Building2, Microchip, Layers, CheckCircle } from 'lucide-react';
import { BUSINESS_INFO } from '../data/instrumentsData';

export const AboutSection: React.FC = () => {
  return (
    <section id="about" className="py-20 bg-slate-900 text-white relative overflow-hidden">
      {/* Subtle Glows */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-cyan-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-10 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          {/* Left Column: Narrative */}
          <div className="lg:col-span-7 space-y-6">
            
            <div className="text-xs font-mono tracking-wider uppercase text-cyan-400 font-semibold">
              DISCIPLINE & METALLURGY
            </div>

            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
              About Ciriti Care
            </h2>

            <div className="space-y-4 text-slate-300 text-sm sm:text-base leading-relaxed">
              <p>
                Ciriti Care is a dedicated surgical and medical instruments supplier based in Raipur, Chhattisgarh. We supply hospitals, nursing homes, specialized surgical clinics, independent practitioners, and clinical laboratories with high-grade operating instruments designed for safety, balance, and procedural efficiency.
              </p>
              <p>
                Surgical outcomes depend on the tactile responsiveness, edge retention, and structural integrity of operating tools. For this reason, our catalog emphasizes medical alloys—including martensitic and austenitic stainless steels as well as tungsten carbide inserts—that reliably sustain repeated autoclave sterilization cycles and rigorous daily surgical protocols.
              </p>
              <p>
                From foundational instruments such as Metzenbaum dissecting scissors and Mayo-Hegar needle holders to specialized vascular clamps and customized major surgery trays, we provide consistent supply, transparent specifications, and dedicated client service directly from our Raipur operations.
              </p>
            </div>

            {/* Core Values / Operational Standards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-800 text-xs">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-white">Quality Inspection</h4>
                  <p className="text-slate-400 mt-0.5">Every instrument batch is verified for dimension accuracy, alignment, and passivated finish.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Building2 className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-white">Institutional Support</h4>
                  <p className="text-slate-400 mt-0.5">Assistance with hospital procurement, tender documentation, and customized department sets.</p>
                </div>
              </div>
            </div>

            {/* Address callout */}
            <div className="pt-2 flex items-center gap-2 text-xs text-slate-400 font-mono">
              <MapPin className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>{BUSINESS_INFO.location}</span>
            </div>

          </div>

          {/* Right Column: Architectural B2B Spec Showcase */}
          <div className="lg:col-span-5">
            <div className="bg-slate-950/80 rounded-2xl border border-slate-800 p-6 shadow-2xl backdrop-blur-md space-y-6">
              
              <div className="border-b border-slate-800 pb-4">
                <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider block">Operational Profile</span>
                <h3 className="text-lg font-bold text-white mt-1">Surgical Quality Standards</h3>
              </div>

              {/* Verified Specification Pillars */}
              <div className="space-y-4">
                <div className="p-3.5 rounded-lg bg-slate-900 border border-slate-800/80">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-white">Alloy Verification</span>
                    <span className="font-mono text-cyan-400 text-[11px]">AISI 410 / 420 / 316L</span>
                  </div>
                  <p className="text-[11px] text-slate-400">High-tensile carbon-balanced stainless steels offering resistance to pitting and pitting corrosion.</p>
                </div>

                <div className="p-3.5 rounded-lg bg-slate-900 border border-slate-800/80">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-white">Surface Passivation</span>
                    <span className="font-mono text-cyan-400 text-[11px]">ASTM A967 Standard</span>
                  </div>
                  <p className="text-[11px] text-slate-400">Chemical passivation creates an oxide barrier preventing rust during repeated high-pressure steam autoclaves.</p>
                </div>

                <div className="p-3.5 rounded-lg bg-slate-900 border border-slate-800/80">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-white">Ergonomic Balance</span>
                    <span className="font-mono text-cyan-400 text-[11px]">Tactile Calibration</span>
                  </div>
                  <p className="text-[11px] text-slate-400">Finger ring diameters and fulcrum points balanced to reduce surgeon hand fatigue during prolonged procedures.</p>
                </div>
              </div>

              {/* Direct Contact Bar */}
              <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-400">Have specific requirements?</span>
                <a
                  href={`tel:${BUSINESS_INFO.phone}`}
                  className="font-mono text-cyan-400 hover:text-cyan-300 font-semibold underline"
                >
                  Call {BUSINESS_INFO.phone}
                </a>
              </div>

            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
