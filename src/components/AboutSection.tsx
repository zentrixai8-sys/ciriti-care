import React from 'react';
import { ShieldCheck, MapPin, Building2, Microchip, Layers, CheckCircle, Award, Phone, Mail } from 'lucide-react';
import { BUSINESS_INFO, PARTNER_BRANDS } from '../data/instrumentsData';

export const AboutSection: React.FC = () => {
  return (
    <section id="about" className="py-20 bg-slate-900 text-white relative overflow-hidden">
      {/* Subtle Glows */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-cyan-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-10 w-80 h-80 bg-amber-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          {/* Left Column: Narrative */}
          <div className="lg:col-span-7 space-y-6">
            
            <div className="text-xs font-mono tracking-wider uppercase text-amber-400 font-bold">
              {BUSINESS_INFO.tagline}
            </div>

            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-white leading-tight font-display">
              About {BUSINESS_INFO.name}<span className="text-amber-400">.</span>
            </h2>

            <div className="space-y-4 text-slate-300 text-sm sm:text-base leading-relaxed">
              <p>
                <strong className="text-white font-bold">{BUSINESS_INFO.name}</strong>, headquartered in Raipur with an active branch in Bilaspur, is an authorized healthcare solutions partner providing advanced medical equipment, surgical instrumentation, and certified technical service across Chhattisgarh and Central India.
              </p>
              <p>
                Under the leadership of <strong className="text-amber-400">{BUSINESS_INFO.executive}</strong> ({BUSINESS_INFO.designation}), Criti Care is proud to be the <strong className="text-white">Authorised Service Partner for FUJIFILM</strong>, alongside authorised partnerships with globally recognized medical technology leaders including <strong className="text-cyan-300">Fisher & Paykel Healthcare</strong>, <strong className="text-emerald-300">Cardiolabs</strong>, <strong className="text-amber-300">Zeal Medical</strong>, and <strong className="text-green-300">Plenumtek</strong>.
              </p>
              <p>
                We supply and maintain world-class diagnostic imaging systems, ultrasound scanners, respiratory and high-flow humidification devices, cardiac ECG diagnostics, neonatal NICU radiant warmers, and high-precision German-standard surgical instruments for government institutions, multi-specialty hospitals, and private healthcare suites.
              </p>
            </div>

            {/* Core Values / Operational Standards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-800 text-xs">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-white">Authorised OEM Service</h4>
                  <p className="text-slate-400 mt-0.5">Authorised service partner for FUJIFILM medical imaging & factory-trained engineers on call.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Building2 className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-white">Dual Hub Network</h4>
                  <p className="text-slate-400 mt-0.5">Head office in Sarona, Raipur and full branch office in Dayalband Chowk, Bilaspur.</p>
                </div>
              </div>
            </div>

            {/* Address callout */}
            <div className="pt-2 flex flex-col sm:flex-row gap-4 text-xs text-slate-300 font-mono">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Raipur HQ: {BUSINESS_INFO.headOffice}</span>
              </div>
            </div>

          </div>

          {/* Right Column: Architectural B2B Spec Showcase */}
          <div className="lg:col-span-5">
            <div className="bg-slate-950/90 rounded-2xl border border-slate-800 p-6 shadow-2xl backdrop-blur-md space-y-6">
              
              <div className="border-b border-slate-800 pb-4">
                <span className="text-xs font-mono text-amber-400 uppercase tracking-wider block font-bold">
                  Authorised Technology Portfolio
                </span>
                <h3 className="text-lg font-bold text-white mt-1">
                  Global Partner Brands Represented
                </h3>
              </div>

              {/* Verified Partner Brands */}
              <div className="space-y-3">
                {PARTNER_BRANDS.map((brand) => (
                  <div key={brand.id} className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-400/50 transition-colors">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-white text-sm">{brand.name}</span>
                      <span className="font-mono text-cyan-300 text-[10px] bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
                        {brand.badge}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 font-medium">"{brand.tagline}"</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{brand.category}</p>
                  </div>
                ))}
              </div>

              {/* Executive Contact Box */}
              <div className="pt-4 border-t border-slate-800">
                <div className="flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-400 text-[10px] block font-mono">DIRECT INQUIRIES:</span>
                    <strong className="text-white font-bold">{BUSINESS_INFO.executive}</strong> ({BUSINESS_INFO.designation})
                  </div>
                  <a
                    href={`tel:${BUSINESS_INFO.phone}`}
                    className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold font-mono transition-all"
                  >
                    Call {BUSINESS_INFO.phone}
                  </a>
                </div>
              </div>

            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
