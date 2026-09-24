import React, { useState } from 'react';
import { Plus, Minus, HelpCircle, Phone, MessageSquare } from 'lucide-react';
import { SURGICAL_FAQS, BUSINESS_INFO } from '../data/instrumentsData';

export const FAQSection: React.FC = () => {
  const [openIds, setOpenIds] = useState<string[]>([SURGICAL_FAQS[0].id]);

  const toggleFAQ = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <section id="faqs" className="py-20 bg-white border-b border-slate-200">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center mb-14">
          <div className="inline-flex items-center gap-2 text-xs font-mono tracking-wider uppercase text-cyan-700 font-semibold mb-2">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>CLINICAL PROCUREMENT FAQs</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 font-display">
            Surgical Instruments FAQs
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600 max-w-xl mx-auto">
            Everything you need to know about material metallurgy, sterilization compliance, custom laser-etching, and institutional delivery in Raipur.
          </p>
        </div>

        {/* Accordion List */}
        <div className="divide-y divide-slate-200 border-y border-slate-200">
          {SURGICAL_FAQS.map((faq) => {
            const isOpen = openIds.includes(faq.id);
            return (
              <div key={faq.id} className="py-5 transition-colors">
                <button
                  onClick={() => toggleFAQ(faq.id)}
                  className="w-full flex items-center justify-between text-left gap-4 cursor-pointer group focus-visible:outline-2 focus-visible:outline-cyan-600 focus-visible:outline-offset-2 rounded"
                  aria-expanded={isOpen}
                >
                  <div className="flex-1 pr-2">
                    <span className="text-[11px] font-mono text-cyan-700 block mb-1">
                      {faq.category}
                    </span>
                    <h3 className="text-base sm:text-lg font-semibold text-slate-900 group-hover:text-cyan-800 transition-colors">
                      {faq.question}
                    </h3>
                  </div>

                  <div className="w-8 h-8 rounded-lg bg-slate-100 group-hover:bg-slate-200 flex items-center justify-center text-slate-700 shrink-0 transition-colors border border-slate-200">
                    {isOpen ? (
                      <Minus className="w-4 h-4 text-cyan-700" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="mt-3.5 pr-10 text-sm text-slate-600 leading-relaxed animate-in fade-in duration-200">
                    <p>{faq.answer}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Quick Contact Footer Bar */}
        <div className="mt-12 p-6 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h4 className="text-sm font-bold text-slate-900">Have a specific technical question?</h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Talk directly with our surgical instrument specialists in Sarona, Raipur.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <a
              href={`tel:${BUSINESS_INFO.phone}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <Phone className="w-3.5 h-3.5 text-cyan-700" />
              <span>Call Now</span>
            </a>
            <a
              href={`https://wa.me/91${BUSINESS_INFO.phone}?text=${encodeURIComponent('Hello Ciriti Care, I have a technical query regarding surgical instruments.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>

      </div>
    </section>
  );
};
