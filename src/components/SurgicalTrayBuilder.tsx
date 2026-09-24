import React, { useState } from 'react';
import { Layers, CheckCircle2, MessageSquare, ArrowRight, Plus, Minus, FileSpreadsheet, Sparkles, Scale, Shield } from 'lucide-react';
import { SURGICAL_TRAY_PRESETS, SurgicalTrayPreset, BUSINESS_INFO } from '../data/instrumentsData';

interface SurgicalTrayBuilderProps {
  onOpenEnquiry: (productName?: string) => void;
}

export const SurgicalTrayBuilder: React.FC<SurgicalTrayBuilderProps> = ({ onOpenEnquiry }) => {
  const [activePresetId, setActivePresetId] = useState<string>(SURGICAL_TRAY_PRESETS[0].id);
  const [trayItems, setTrayItems] = useState<{ [key: string]: number }>(() => {
    const initial: { [key: string]: number } = {};
    SURGICAL_TRAY_PRESETS[0].items.forEach((item, idx) => {
      initial[`${SURGICAL_TRAY_PRESETS[0].id}-${idx}`] = item.qty;
    });
    return initial;
  });

  const activePreset = SURGICAL_TRAY_PRESETS.find((p) => p.id === activePresetId) || SURGICAL_TRAY_PRESETS[0];

  const handleSelectPreset = (preset: SurgicalTrayPreset) => {
    setActivePresetId(preset.id);
    const updated: { [key: string]: number } = {};
    preset.items.forEach((item, idx) => {
      updated[`${preset.id}-${idx}`] = item.qty;
    });
    setTrayItems(updated);
  };

  const updateQuantity = (key: string, delta: number) => {
    setTrayItems((prev) => {
      const current = prev[key] || 0;
      const next = Math.max(0, current + delta);
      return { ...prev, [key]: next };
    });
  };

  // Calculate live stats
  const totalPieces = activePreset.items.reduce((acc, _, idx) => {
    const key = `${activePreset.id}-${idx}`;
    return acc + (trayItems[key] ?? 0);
  }, 0);

  const estimatedWeightGrams = Math.round(totalPieces * 85 + 650);

  const generateWhatsAppMessage = () => {
    const itemsSummary = activePreset.items
      .map((item, idx) => {
        const qty = trayItems[`${activePreset.id}-${idx}`] ?? 0;
        return qty > 0 ? `• ${item.name} (${item.spec}) - Qty: ${qty}` : null;
      })
      .filter(Boolean)
      .join('\n');

    const msg = `Hello Ciriti Care Raipur,\n\nI would like an institutional quote for:\nSet: ${activePreset.name} (${activePreset.department})\nTotal Instruments: ${totalPieces} pcs\n\nItemized Breakdown:\n${itemsSummary}\n\nPlease share price, availability, and delivery timeframe.`;
    return `https://wa.me/91${BUSINESS_INFO.phone}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <section id="tray-builder" className="py-20 bg-[#071326] text-white relative overflow-hidden border-y border-slate-800">
      {/* Background Precision Grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#33415515_1px,transparent_1px),linear-gradient(to_bottom,#33415515_1px,transparent_1px)] bg-[size:3rem_3rem] pointer-events-none" />
      <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -top-32 -right-32 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 border-b border-slate-800/80 pb-8">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono tracking-wider text-cyan-400 mb-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              <span>TACTILE PROCUREMENT</span>
              <span aria-hidden="true">·</span>
              <span>OR CASSETTE CONFIGURATOR</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white font-display">
              Surgical Tray & Set Configurator
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-300 max-w-2xl">
              Equip your hospital OT or specialized day-surgery center with pre-calibrated instrument sets or build a custom institutional procurement list with real-time feedback.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-cyan-300 bg-slate-800/80 px-3 py-1.5 rounded-full border border-cyan-500/30 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>DIN Standard Compatible</span>
            </span>
          </div>
        </div>

        {/* Preset Selector Tabs with Juicy Style */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-8">
          {SURGICAL_TRAY_PRESETS.map((preset) => {
            const isSelected = preset.id === activePresetId;
            return (
              <button
                key={preset.id}
                onClick={() => handleSelectPreset(preset)}
                className={`juicy-btn text-left p-4 rounded-2xl border transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? 'bg-slate-800/90 border-cyan-400 shadow-lg shadow-cyan-950/40 ring-1 ring-cyan-500/40'
                    : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-800/40 text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-mono text-cyan-400 font-semibold">{preset.department.split(',')[0]}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-950 border border-slate-800 text-slate-300 font-semibold">
                    {preset.pieces} pcs
                  </span>
                </div>
                <h4 className="text-sm font-semibold text-white leading-snug font-display">{preset.name}</h4>
                <p className="text-[11px] text-slate-400 line-clamp-2 mt-1.5">{preset.description}</p>
              </button>
            );
          })}
        </div>

        {/* Main Configurator Workbench */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left: Itemized Instrument List */}
          <div className="lg:col-span-8 bg-slate-950/85 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl backdrop-blur-sm">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-800">
              <div>
                <h3 className="text-base font-semibold text-white flex items-center gap-2 font-display">
                  <span>{activePreset.name}</span>
                </h3>
                <p className="text-xs text-slate-400 font-mono mt-0.5">
                  Sterilization Specification: 134°C Autoclave · AISI 420 & TC Alloy
                </p>
              </div>
              <div className="text-right">
                <span className="text-xs font-mono text-cyan-300 bg-cyan-950/60 px-2.5 py-1 rounded-full border border-cyan-500/30">
                  {totalPieces} Active Instruments
                </span>
              </div>
            </div>

            {/* List of items with juicy counters */}
            <div className="divide-y divide-slate-800/70 max-h-[460px] overflow-y-auto pr-1 scrollbar-thin">
              {activePreset.items.map((item, idx) => {
                const itemKey = `${activePreset.id}-${idx}`;
                const count = trayItems[itemKey] ?? 0;
                return (
                  <div key={itemKey} className="py-3 flex items-center justify-between gap-4 group hover:bg-slate-900/50 px-2 rounded-xl transition-colors">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-100 truncate group-hover:text-cyan-300 transition-colors">{item.name}</p>
                      <p className="text-xs font-mono text-slate-400 mt-0.5">{item.spec}</p>
                    </div>

                    {/* Quantity Stepper with Juicy Bounce */}
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => updateQuantity(itemKey, -1)}
                        className="juicy-btn w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition-colors cursor-pointer border border-slate-700 disabled:opacity-30 disabled:cursor-not-allowed"
                        disabled={count <= 0}
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center font-mono text-sm font-bold text-white transition-transform">
                        {count}
                      </span>
                      <button
                        onClick={() => updateQuantity(itemKey, 1)}
                        className="juicy-btn w-8 h-8 rounded-lg bg-slate-800 hover:bg-cyan-600 hover:text-white text-slate-300 flex items-center justify-center transition-colors cursor-pointer border border-slate-700"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Real-Time Tray Telemetry & RFQ Dispatch */}
          <div className="lg:col-span-4 space-y-5">
            
            {/* Tray Engineering Specs Card */}
            <div className="bg-slate-800/60 border border-slate-700/80 rounded-2xl p-5 sm:p-6 shadow-xl backdrop-blur-sm">
              <h4 className="text-xs font-mono tracking-wider uppercase text-cyan-400 mb-4 flex items-center gap-2">
                <Shield className="w-3.5 h-3.5" />
                <span>OR Specification Profile</span>
              </h4>

              <div className="space-y-3.5 text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-slate-700/60">
                  <span className="text-slate-400">Total Tool Count</span>
                  <span className="font-mono text-white font-bold text-sm">{totalPieces} units</span>
                </div>

                <div className="flex items-center justify-between pb-2 border-b border-slate-700/60">
                  <span className="text-slate-400">Gross Kit Weight</span>
                  <span className="font-mono text-cyan-300 font-semibold">
                    ~{(estimatedWeightGrams / 1000).toFixed(2)} kg
                  </span>
                </div>

                <div className="flex items-center justify-between pb-2 border-b border-slate-700/60">
                  <span className="text-slate-400">Sterilization Standard</span>
                  <span className="font-mono text-slate-200">ISO 13485 / EN 285</span>
                </div>

                <div className="flex items-center justify-between pb-2 border-b border-slate-700/60">
                  <span className="text-slate-400">Cassette Format</span>
                  <span className="font-mono text-slate-200">Perforated German Mesh</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Raipur Dispatch Status</span>
                  <span className="inline-flex items-center gap-1.5 text-emerald-400 font-mono font-medium">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>In Warehouse Stock</span>
                  </span>
                </div>
              </div>

              {/* Action Buttons with Juicy Spring */}
              <div className="mt-6 space-y-2.5 pt-4 border-t border-slate-700/60">
                <a
                  href={generateWhatsAppMessage()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="juicy-btn w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-md shadow-emerald-950/50 transition-all cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Send Tray List via WhatsApp</span>
                </a>

                <button
                  onClick={() => onOpenEnquiry(`${activePreset.name} (${totalPieces} pcs)`)}
                  className="juicy-btn w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-700/80 hover:bg-slate-700 text-slate-200 hover:text-white font-semibold text-xs border border-slate-600/80 transition-all cursor-pointer"
                >
                  <span>Request Official Hospital RFQ</span>
                  <ArrowRight className="w-3.5 h-3.5 text-cyan-400" />
                </button>
              </div>
            </div>

            {/* Quality Guarantee Callout */}
            <div className="p-4 rounded-2xl bg-cyan-950/30 border border-cyan-800/40 text-xs text-cyan-200 leading-relaxed flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <span>
                All instruments inside this surgical tray are laser-serialized with DIN batch code and covered by Ciriti Care’s 5-Year Raipur Autoclave Integrity Guarantee.
              </span>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
};
