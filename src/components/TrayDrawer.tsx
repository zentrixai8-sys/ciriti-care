import React from 'react';
import { X, Trash2, Plus, Minus, MessageSquare, ArrowRight, ShieldCheck, ShoppingBag } from 'lucide-react';
import { Instrument, BUSINESS_INFO } from '../data/instrumentsData';

export interface TrayItem {
  instrument: Instrument;
  quantity: number;
}

interface TrayDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: TrayItem[];
  onUpdateQuantity: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearTray: () => void;
  onOpenEnquiry: (traySummary: string) => void;
}

export const TrayDrawer: React.FC<TrayDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClearTray,
  onOpenEnquiry,
}) => {
  if (!isOpen) return null;

  const totalItemsCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const generateWhatsAppMessage = () => {
    const list = items
      .map(
        (i, idx) =>
          `${idx + 1}. ${i.instrument.name} (${i.instrument.specifications.material.split('+')[0].trim()}) - Qty: ${i.quantity}`
      )
      .join('\n');

    const text = `Hello Ciriti Care Raipur,\n\nI would like an institutional quote for the following surgical instruments from my tray:\n\n${list}\n\nTotal Instruments: ${totalItemsCount} pcs\nPlease provide availability, pricing, and delivery schedule.`;
    return `https://wa.me/91${BUSINESS_INFO.phone}?text=${encodeURIComponent(text)}`;
  };

  const handleEnquiryTransfer = () => {
    const summary = items
      .map((i) => `${i.instrument.name} (Qty: ${i.quantity})`)
      .join(', ');
    onOpenEnquiry(`Institutional Quote Tray: ${summary}`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs transition-opacity"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white border-l border-slate-200 shadow-2xl flex flex-col justify-between">
          
          {/* Header */}
          <div className="p-5 border-b border-slate-200 bg-slate-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-cyan-950 border border-cyan-700/60 flex items-center justify-center text-cyan-400">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold leading-tight">Quote Request Tray</h3>
                <p className="text-xs text-slate-300 font-mono">
                  {totalItemsCount} {totalItemsCount === 1 ? 'Instrument' : 'Instruments'} Selected
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              aria-label="Close Tray"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body: Items List */}
          <div className="flex-1 overflow-y-auto p-5 divide-y divide-slate-100">
            {items.length === 0 ? (
              <div className="text-center py-16 px-4">
                <div className="w-14 h-14 mx-auto rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
                  <ShoppingBag className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-semibold text-slate-800">Your Quote Tray is Empty</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                  Click "Add to Tray" on any surgical instrument to compile your hospital quotation list.
                </p>
              </div>
            ) : (
              items.map(({ instrument, quantity }) => (
                <div key={instrument.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-mono text-cyan-700 uppercase">{instrument.category}</p>
                    <h5 className="text-sm font-semibold text-slate-900 truncate">{instrument.name}</h5>
                    <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                      {instrument.specifications.material.split('+')[0].trim()} · {instrument.specifications.length.split('/')[0].trim()}
                    </p>
                  </div>

                  {/* Quantity Stepper */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => onUpdateQuantity(instrument.id, -1)}
                      className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center text-xs font-mono font-bold text-slate-900">
                      {quantity}
                    </span>
                    <button
                      onClick={() => onUpdateQuantity(instrument.id, 1)}
                      className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => onRemoveItem(instrument.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 transition-colors ml-1 cursor-pointer"
                      title="Remove item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer Actions */}
          {items.length > 0 && (
            <div className="p-5 border-t border-slate-200 bg-slate-50 space-y-3">
              <div className="flex items-center justify-between text-xs font-medium text-slate-600">
                <span>Selected Items: {items.length} types</span>
                <button
                  onClick={onClearTray}
                  className="text-xs text-red-600 hover:text-red-700 underline cursor-pointer"
                >
                  Clear All
                </button>
              </div>

              {/* Instant WhatsApp Action */}
              <a
                href={generateWhatsAppMessage()}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-xl shadow-md transition-all cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Send Quote via WhatsApp (9425504049)</span>
              </a>

              {/* Written Formal RFQ */}
              <button
                onClick={handleEnquiryTransfer}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-slate-900 hover:bg-cyan-700 text-white font-semibold text-xs rounded-xl transition-all shadow-xs cursor-pointer"
              >
                <span>Submit Institutional RFQ Form</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-600" />
                <span>Direct Hospital Supply from Sarona, Raipur</span>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
