import React, { useState } from 'react';
import { METALLURGY_BENCHMARKS, MetallurgyBenchmark } from '../data/instrumentsData';
import { Activity, ShieldCheck, Flame, Layers, Sparkles, Check, Info } from 'lucide-react';

export const MetallurgyLab: React.FC = () => {
  const [selectedAlloyId, setSelectedAlloyId] = useState<string>(METALLURGY_BENCHMARKS[0].id);
  const [autoclaveSlider, setAutoclaveSlider] = useState<number>(2500);

  const selectedAlloy = METALLURGY_BENCHMARKS.find((b) => b.id === selectedAlloyId) || METALLURGY_BENCHMARKS[0];

  return (
    <section id="metallurgy-lab" className="py-20 bg-slate-950 text-white relative overflow-hidden">
      {/* Background Precision Blueprint lines */}
      <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:24px_24px] opacity-40 pointer-events-none" />
      
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl mb-12">
          <div className="inline-flex items-center gap-2 text-xs font-mono tracking-wider text-cyan-400 mb-2">
            <Activity className="w-3.5 h-3.5" />
            <span>CLINICAL METALLURGY & MATERIAL SCIENCE</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white text-balance">
            Engineered For The Demands of Modern Surgery
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
            Surgical cutting edges must endure thousands of autoclave cycles without micro-pitting or blunting. Compare our medical alloys and high-hardness tungsten carbide specifications.
          </p>
        </div>

        {/* Alloy Selector Tabs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
          {METALLURGY_BENCHMARKS.map((alloy) => {
            const isSelected = alloy.id === selectedAlloyId;
            return (
              <button
                key={alloy.id}
                onClick={() => setSelectedAlloyId(alloy.id)}
                className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-slate-900 border-cyan-500 shadow-md ring-1 ring-cyan-500/30'
                    : 'bg-slate-900/40 border-slate-800 hover:border-slate-700 text-slate-400'
                }`}
              >
                <div className="text-[10px] font-mono text-cyan-400 tracking-wider uppercase mb-1">
                  {alloy.gradeCode.split('/')[0]}
                </div>
                <div className="text-sm font-semibold text-white leading-tight">
                  {alloy.name}
                </div>
                <div className="text-xs font-mono text-slate-400 mt-2">
                  {alloy.rockwellHardness}
                </div>
              </button>
            );
          })}
        </div>

        {/* Interactive Benchmark Matrix */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          
          {/* Detailed Alloy Profile */}
          <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-2xl backdrop-blur-md">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-800">
                <div>
                  <h3 className="text-xl font-bold text-white">{selectedAlloy.name}</h3>
                  <span className="text-xs font-mono text-cyan-400">{selectedAlloy.gradeCode}</span>
                </div>
                <span className="text-xs font-mono bg-cyan-950/80 text-cyan-300 border border-cyan-800/80 px-3 py-1 rounded-full">
                  Hardness: {selectedAlloy.rockwellHardness}
                </span>
              </div>

              {/* Chemical Formulation & Spec */}
              <div className="mt-5 space-y-4 text-xs">
                <div>
                  <span className="text-slate-400 block font-mono uppercase text-[11px] mb-1">
                    Composition & Metallurgy
                  </span>
                  <p className="text-slate-200 bg-slate-950/80 p-3 rounded-lg border border-slate-800/80 font-mono leading-relaxed">
                    {selectedAlloy.composition}
                  </p>
                </div>

                <div>
                  <span className="text-slate-400 block font-mono uppercase text-[11px] mb-1">
                    Primary Surgical Applications
                  </span>
                  <p className="text-slate-200 leading-relaxed font-normal">
                    {selectedAlloy.keyUse}
                  </p>
                </div>
              </div>

              {/* Hardness & Tensile Benchmark Comparison Meter */}
              <div className="mt-6 pt-5 border-t border-slate-800 space-y-3 text-xs">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-400">Rockwell Hardness (HRC)</span>
                    <span className="font-mono text-cyan-300">{selectedAlloy.rockwellHardness}</span>
                  </div>
                  <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-blue-500 to-cyan-400 h-full rounded-full transition-all duration-500"
                      style={{
                        width: selectedAlloy.id === 'tc-inlay' ? '92%' : selectedAlloy.id === 'black-ceramic' ? '98%' : selectedAlloy.id === 'aisi-420' ? '70%' : '45%'
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-400">Tensile Yield Strength</span>
                    <span className="font-mono text-cyan-300">{selectedAlloy.tensileStrength}</span>
                  </div>
                  <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-teal-500 to-emerald-400 h-full rounded-full transition-all duration-500"
                      style={{
                        width: selectedAlloy.id === 'black-ceramic' ? '95%' : selectedAlloy.id === 'tc-inlay' ? '85%' : selectedAlloy.id === 'aisi-420' ? '65%' : '40%'
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-400" />
                ASTM F899 Medical Alloy Certified
              </span>
              <span className="font-mono text-slate-400">ISO 7153-1 Passivated</span>
            </div>
          </div>

          {/* Autoclave 134°C Stress Simulator */}
          <div className="lg:col-span-5 bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-2xl">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Flame className="w-4 h-4 text-amber-400" />
                <h4 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
                  Autoclave Thermal Endurance
                </h4>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed mb-6">
                Ciriti Care instruments undergo multi-stage ultrasonic nitric passivation to ensure corrosion resistance across repeated steam sterilizations.
              </p>

              {/* Interactive Cycle Simulator Slider */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Autoclave Cycles Simulated:</span>
                  <span className="font-mono font-bold text-cyan-400 text-sm">{autoclaveSlider} Cycles</span>
                </div>

                <input
                  type="range"
                  min="100"
                  max="5000"
                  step="100"
                  value={autoclaveSlider}
                  onChange={(e) => setAutoclaveSlider(Number(e.target.value))}
                  className="w-full accent-cyan-400 bg-slate-800 h-1.5 rounded-lg cursor-pointer"
                />

                <div className="flex justify-between text-[10px] font-mono text-slate-500">
                  <span>100 Cycles</span>
                  <span>2,500 Cycles</span>
                  <span>5,000+ Cycles</span>
                </div>

                {/* Live Diagnostic Output */}
                <div className="p-3 bg-slate-900/90 rounded-lg border border-slate-800 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Surface Oxidation:</span>
                    <span className="text-emerald-400 font-semibold font-mono">0.00% (Passivated)</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Edge Sharpness Retention:</span>
                    <span className="text-cyan-300 font-mono">
                      {selectedAlloy.id === 'tc-inlay' ? '98.5% (Tungsten Carbide)' : '92.0% (Resharpenable)'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Steam Temp Compliance:</span>
                    <span className="text-slate-200 font-mono">134°C Pre-Vacuum Vacuum</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Certification Badge */}
            <div className="mt-6 pt-4 border-t border-slate-800 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-cyan-950 border border-cyan-800/60 flex items-center justify-center text-cyan-400 shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-white">Full Sterility Guarantee</p>
                <p className="text-[11px] text-slate-400">Tested in high-pressure hospital autoclaves in Raipur</p>
              </div>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
};
