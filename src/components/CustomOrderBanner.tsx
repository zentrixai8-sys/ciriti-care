import React from 'react';
import { ArrowUpRight, ArrowRight, Wrench, ShieldCheck, Sparkles } from 'lucide-react';
import { BUSINESS_INFO } from '../data/instrumentsData';

interface CustomOrderBannerProps {
  onOpenEnquiry: (topic?: string) => void;
  onOpenTrayBuilder?: () => void;
}

export const CustomOrderBanner: React.FC<CustomOrderBannerProps> = ({
  onOpenEnquiry,
  onOpenTrayBuilder,
}) => {
  return (
    <section className="py-16 bg-slate-100 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        {/* Top Split Section: "Can't find the exact surgical tool?" */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1: Custom Tool Forging & Modifications */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-cyan-50 border border-cyan-100 flex items-center justify-center text-cyan-700">
                  <Wrench className="w-5 h-5" />
                </div>
                <span className="text-xs font-mono text-cyan-700 font-semibold bg-cyan-50 px-2.5 py-1 rounded border border-cyan-100">
                  BESPOKE FABRICATION
                </span>
              </div>

              <h3 className="text-xl font-bold text-slate-900 font-display">
                Can’t find the exact instrument or pattern?
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                We manufacture bespoke surgical instruments, custom blade curves, non-standard lengths, and specialized orthopedic osteotomes calibrated to your head surgeon’s preferences.
              </p>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500 font-mono">Laser Marking & DIN Compliance</span>
              <button
                onClick={() => onOpenEnquiry('Custom Instrument Fabrication / Special Pattern Request')}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-700 hover:text-cyan-900 transition-colors cursor-pointer"
              >
                <span>Request Custom Tool</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Card 2: Complete Hospital OT Cassettes & Tray Configurator */}
          <div className="bg-slate-950 text-white rounded-2xl border border-slate-800 p-6 sm:p-8 flex flex-col justify-between shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
            
            <div className="relative">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center text-cyan-400">
                  <Sparkles className="w-5 h-5" />
                </div>
                <span className="text-xs font-mono text-cyan-400 font-semibold bg-slate-900 px-2.5 py-1 rounded border border-slate-800">
                  OR SUITE READY
                </span>
              </div>

              <h3 className="text-xl font-bold text-white font-display">
                Building a complete department tray?
              </h3>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                Use our interactive surgical tray configurator to assemble standard 14 to 28-piece hospital sets with silicone mats and DIN sterilization cassettes.
              </p>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-800 flex items-center justify-between relative">
              <span className="text-xs text-slate-400 font-mono">Instant Weight & RFQ Calculation</span>
              {onOpenTrayBuilder ? (
                <button
                  onClick={onOpenTrayBuilder}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-cyan-400 hover:bg-cyan-300 text-slate-950 rounded-lg text-xs font-bold transition-all cursor-pointer"
                >
                  <span>Launch Configurator</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  onClick={() => onOpenEnquiry('Complete OT Tray Procurement')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  <span>Inquire Tray</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Banner with Background & Direct Call Dispatch */}
        <div className="rounded-2xl bg-gradient-to-r from-cyan-900 via-slate-900 to-slate-950 p-8 sm:p-10 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl border border-cyan-800/40">
          <div className="max-w-2xl text-center md:text-left">
            <div className="inline-flex items-center gap-2 text-xs font-mono tracking-wider text-cyan-300 mb-2">
              <ShieldCheck className="w-4 h-4" />
              <span>DIRECT HEALTHCARE LOGISTICS · RAIPUR HUB</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-bold text-white font-display">
              Ready to upgrade your hospital surgical suite?
            </h3>
            <p className="mt-2 text-sm text-slate-300">
              Get an itemized institutional price list with bulk surgical tier discounts and sample delivery within 24 hours.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
            <a
              href={`https://wa.me/91${BUSINESS_INFO.phone}?text=${encodeURIComponent('Hello Ciriti Care Raipur, I would like to request an institutional catalog and pricing quotation.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-3 text-xs font-bold text-slate-950 bg-cyan-300 hover:bg-cyan-200 rounded-xl transition-all shadow-md cursor-pointer whitespace-nowrap"
            >
              Get Instant WhatsApp Quote
            </a>
            <button
              onClick={() => onOpenEnquiry()}
              className="px-5 py-3 text-xs font-medium text-white bg-slate-800/80 hover:bg-slate-800 border border-slate-700 rounded-xl transition-all cursor-pointer whitespace-nowrap"
            >
              Contact Sales Desk
            </button>
          </div>
        </div>

      </div>
    </section>
  );
};
