import React, { useState } from 'react';
import { Bot, X, Sparkles, MessageSquare, ArrowRight, ShieldCheck, Check, Send, Phone } from 'lucide-react';
import { BUSINESS_INFO, SURGICAL_TRAY_PRESETS } from '../data/instrumentsData';

interface ProcurementAssistantWidgetProps {
  onOpenEnquiry: (productName?: string) => void;
  onOpenTrayBuilder?: () => void;
}

export const ProcurementAssistantWidget: React.FC<ProcurementAssistantWidgetProps> = ({
  onOpenEnquiry,
  onOpenTrayBuilder,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [activeRecommendation, setActiveRecommendation] = useState<string | null>(null);

  const quickActions = [
    {
      id: 'laparotomy',
      title: 'Major OT Laparotomy Set',
      subtitle: '28-piece visceral surgery configuration',
      badge: 'Most Popular',
      details: 'Metzenbaum TC, Mayo straight, DeBakey atraumatic, Kocher & Langenbeck pairs with DIN cassette.',
    },
    {
      id: 'plastic',
      title: 'Plastic & Micro-Suturing Kit',
      subtitle: 'Castroviejo TC & Iris supercut',
      badge: 'Day Care',
      details: 'Precision 0.4mm pitch Castroviejo TC needle holder, Adson 1x2 micro teeth, curved Iris scissors.',
    },
    {
      id: 'ortho',
      title: 'Orthopedic Bone Exposure Kit',
      subtitle: 'Weitlaner & Langenbeck heavy',
      badge: 'High-Tensile',
      details: 'Self-retaining 3x4 sharp retractor, Verbrugge bone clamps, periosteal elevators, heavy TC holders.',
    },
    {
      id: 'quote',
      title: 'Institutional Hospital RFQ',
      subtitle: 'Get written GST quote with bulk pricing',
      badge: 'Instant',
      details: 'Direct dispatch to our Raipur procurement desk with delivery turnaround guarantee within Chhattisgarh.',
    },
  ];

  const handleSelectRecommendation = (id: string) => {
    setActiveRecommendation(id);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    const query = message.trim();
    const whatsappUrl = `https://wa.me/91${BUSINESS_INFO.phone}?text=${encodeURIComponent(
      `Hello Ciriti Care Specialist,\n\nI have a requirement for:\n"${query}"\n\nPlease send availability, technical specs, and best hospital pricing.`
    )}`;
    window.open(whatsappUrl, '_blank');
    setMessage('');
  };

  return (
    <>
      {/* Floating Trigger Button (Bottom-Left, completely separated from WhatsApp CTA) */}
      <div className="fixed bottom-6 left-6 z-40 hidden sm:block">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="group relative flex items-center gap-2 pl-3 pr-4 py-2.5 bg-slate-900/95 hover:bg-slate-800 text-white rounded-full shadow-2xl border border-slate-700/80 transition-all hover:scale-105 active:scale-95 cursor-pointer ring-1 ring-cyan-500/30 backdrop-blur-md"
          aria-label="Open Ciriti Care OT Assistant"
        >
          <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white shrink-0 shadow-sm">
            <Bot className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold tracking-wide">OT Assistant</span>
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        </button>
      </div>

      {/* Floating Modal / Drawer */}
      {isOpen && (
        <div className="fixed bottom-20 left-6 z-50 w-[92vw] sm:w-[400px] max-h-[85vh] bg-slate-950 text-white border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col backdrop-blur-xl animate-in fade-in slide-in-from-bottom-5 duration-200">
          
          {/* Header */}
          <div className="p-4 border-b border-slate-800 bg-slate-900/90 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-cyan-950 border border-cyan-800 flex items-center justify-center text-cyan-400">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white leading-tight">Ciriti Care OT Matcher</h3>
                <p className="text-[11px] text-cyan-400 font-mono">Clinical Procurement Specialist</p>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Close Assistant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Assistant Body */}
          <div className="p-4 overflow-y-auto space-y-4 max-h-[460px] text-xs">
            {/* Welcome banner */}
            <div className="bg-slate-900/70 p-3.5 rounded-xl border border-slate-800">
              <p className="text-slate-200 font-medium leading-relaxed">
                What surgical department or instruments are you looking to equip? Select a quick profile or describe your requirement below.
              </p>
            </div>

            {/* Quick Action Selector Tiles */}
            <div className="space-y-2">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">
                Recommended Department Suites:
              </span>

              {quickActions.map((action) => (
                <div
                  key={action.id}
                  onClick={() => handleSelectRecommendation(action.id)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer ${
                    activeRecommendation === action.id
                      ? 'bg-slate-900 border-cyan-500 shadow-sm'
                      : 'bg-slate-900/40 border-slate-800 hover:border-slate-700 hover:bg-slate-900/80'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-white text-xs">{action.title}</span>
                    <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950 px-1.5 py-0.2 rounded border border-cyan-900">
                      {action.badge}
                    </span>
                  </div>
                  <p className="text-slate-400 text-[11px]">{action.subtitle}</p>

                  {activeRecommendation === action.id && (
                    <div className="mt-2.5 pt-2 border-t border-slate-800 space-y-2">
                      <p className="text-[11px] text-slate-300">{action.details}</p>
                      
                      <div className="flex items-center gap-2 pt-1">
                        <a
                          href={`https://wa.me/91${BUSINESS_INFO.phone}?text=${encodeURIComponent(
                            `Hello Ciriti Care Raipur,\n\nI need quotation for: ${action.title} (${action.subtitle}).\nPlease share price, inventory in Raipur, and delivery details.`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 py-1.5 px-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded text-center text-[11px] transition-colors"
                        >
                          Request on WhatsApp
                        </a>

                        {onOpenTrayBuilder && (
                          <button
                            onClick={() => {
                              onOpenTrayBuilder();
                              setIsOpen(false);
                            }}
                            className="py-1.5 px-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 font-semibold rounded text-[11px] border border-slate-700"
                          >
                            Open Tray
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Direct Phone Assistance */}
            <div className="bg-slate-900/50 p-3 rounded-xl border border-slate-800 flex items-center justify-between">
              <div>
                <p className="text-white font-semibold text-xs">Urgent OR Emergency Order?</p>
                <p className="text-slate-400 text-[10px]">Direct line to Sarona, Raipur hub</p>
              </div>
              <a
                href={`tel:${BUSINESS_INFO.phone}`}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded font-mono text-xs flex items-center gap-1 border border-slate-700"
              >
                <Phone className="w-3 h-3" />
                <span>Call {BUSINESS_INFO.phone}</span>
              </a>
            </div>

          </div>

          {/* Quick Message Input for custom tools */}
          <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-800 bg-slate-900/80 flex items-center gap-2">
            <input
              type="text"
              placeholder="E.g. Metzenbaum TC 18cm, 5 pcs quote..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              disabled={!message.trim()}
              className="p-2 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold rounded-lg transition-colors disabled:opacity-40 cursor-pointer"
              title="Send to Raipur Sales Specialist"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>

        </div>
      )}
    </>
  );
};
