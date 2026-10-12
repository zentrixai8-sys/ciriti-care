import React from 'react';
import { ArrowRight } from 'lucide-react';
import { HOW_IT_WORKS_STEPS } from '../data/instrumentsData';

interface HowItWorksProps {
  onStartEnquiry: () => void;
}

export const HowItWorks: React.FC<HowItWorksProps> = ({ onStartEnquiry }) => {
  return (
    <section className="py-20 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="text-xs font-mono tracking-wider uppercase text-cyan-700 font-semibold mb-2">
            STREAMLINED PROCUREMENT
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
            How It Works
          </h2>
          <p className="mt-4 text-base text-slate-600 leading-relaxed">
            Our B2B ordering and procurement process is straightforward, swift, and transparent.
          </p>
        </div>

        {/* 4 Steps Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 relative">
          {HOW_IT_WORKS_STEPS.map((item, idx) => (
            <div
              key={item.step}
              className="relative bg-slate-50 rounded-xl p-6 border border-slate-200 flex flex-col justify-between"
            >
              <div>
                {/* Step Number Badge */}
                <div className="flex items-center justify-between mb-4">
                  <span className="font-mono text-3xl font-extrabold text-cyan-700">
                    {item.step}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400 bg-white px-2 py-0.5 rounded border border-slate-200">
                    STAGE {item.step}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-slate-900 leading-snug">
                  {item.title}
                </h3>

                <p className="mt-2.5 text-xs text-slate-600 leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="mt-6 pt-3 border-t border-slate-200 text-[11px] font-mono text-slate-500">
                Ciriti Care Raipur
              </div>
            </div>
          ))}
        </div>

        {/* Action Prompt */}
        <div className="mt-12 text-center">
          <button
            onClick={onStartEnquiry}
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-slate-900 hover:bg-cyan-700 rounded-lg shadow-sm transition-all cursor-pointer"
          >
            <span>Start Your Order Enquiry</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </section>
  );
};
