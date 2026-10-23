import React, { useEffect, useState } from 'react';
import {
  X,
  Phone,
  MessageSquare,
  ShieldCheck,
  CheckCircle2,
  Hand,
  Sparkles,
  Download,
  FileText,
  Building2,
  ArrowRight,
} from 'lucide-react';
import { Instrument, BUSINESS_INFO } from '../data/instrumentsData';
import { InstrumentArtwork } from './InstrumentArtwork';
import { playDoctorMonitorBeep, playSurgicalRatchetClick } from '../utils/surgicalAudio';
import { BrochureDownloadModal } from './BrochureDownloadModal';
import { downloadInstantBrochure } from '../utils/brochurePdfGenerator';
import { lockScroll } from '../utils/smoothScroll';


interface ProductDetailModalProps {
  product: Instrument | null;
  onClose: () => void;
  onEnquireNow?: (product: Instrument) => void;
  initialTab?: 'specs' | 'enquiry';
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
}) => {
  const [selectedFinish, setSelectedFinish] = useState<'satin' | 'mirror' | 'tc-gold' | 'ceramic'>('satin');
  const [isActuated, setIsActuated] = useState<boolean>(false);
  const [isBrochureModalOpen, setIsBrochureModalOpen] = useState<boolean>(false);
  const [activeVariant, setActiveVariant] = useState<number>(0);

  useEffect(() => {
    if (product) {
      const isTC =
        product.name.includes('(TC)') ||
        product.specifications.material.toLowerCase().includes('carbide');
      setSelectedFinish(isTC ? 'tc-gold' : 'satin');
      setActiveVariant(0);
    }
  }, [product]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (!product) return;
    const releaseScroll = lockScroll();
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      releaseScroll();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [product, onClose]);

  if (!product) return null;

  // Model-variant aware view: a selected variant overrides the parent product's
  // fields where present, otherwise the parent value is used.
  const variants = product.variants;
  const currentVariant = variants?.[activeVariant];
  const view = {
    name: currentVariant?.name ?? product.name,
    fullDescription: currentVariant?.fullDescription ?? product.fullDescription,
    features: currentVariant?.features ?? product.features,
    specifications: { ...product.specifications, ...(currentVariant?.specifications ?? {}) },
    imageUrl: currentVariant?.imageUrl ?? product.imageUrl,
    imageAlt: currentVariant?.imageAlt ?? product.imageAlt,
  };

  const quickWhatsappText = `Hello Criti Care, I am inquiring about "${view.name}" (${product.category}). Please share institutional pricing, brochure, and delivery details for Raipur/Chhattisgarh.`;
  const quickWhatsappUrl = `https://wa.me/91${BUSINESS_INFO.phone}?text=${encodeURIComponent(quickWhatsappText)}`;

  const handleTestActuation = () => {
    playSurgicalRatchetClick();
    setIsActuated(true);
    setTimeout(() => setIsActuated(false), 800);
  };

  const handleOpenBrochure = () => {
    playDoctorMonitorBeep();
    if (product) {
      downloadInstantBrochure(product);
    }
    setIsBrochureModalOpen(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      data-lenis-prevent
      className="fixed inset-0 z-[99999] flex items-center justify-center p-2 sm:p-4 md:p-6 bg-slate-950/85 backdrop-blur-md transition-opacity animate-in fade-in duration-200"
    >
      {/* Backdrop */}
      <div className="fixed inset-0" onClick={onClose} />

      {/* Modal Container */}
      <div
        data-lenis-prevent
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden z-10 flex flex-col h-[92vh] max-h-[840px]"
      >
        
        {/* ── MODAL TOP BAR ── */}
        <div className="shrink-0 flex items-center justify-between px-5 sm:px-7 py-3 sm:py-3.5 bg-gradient-to-r from-slate-950 via-[#0a1628] to-slate-950 text-white border-b border-slate-800/80 gap-3">
          
          {/* Left: Product Category & Active Indicator */}
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-[11px] sm:text-xs font-mono tracking-wider uppercase text-slate-300 font-semibold truncate max-w-[200px] sm:max-w-none">
              {product.category} · OEM SPECIFICATION
            </span>
          </div>

          {/* Right: Download PDF Brochure Button & Close Button */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleOpenBrochure}
              className="px-3 sm:px-4 py-1.5 rounded-xl font-bold text-xs bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer transition-all hover:scale-105 active:scale-95"
              title="Download Product PDF Brochure"
            >
              <FileText className="w-3.5 h-3.5 text-white" />
              <span className="hidden sm:inline">Download PDF Brochure</span>
              <span className="sm:inline font-mono text-[10px] bg-white/20 px-1 rounded">PDF</span>
              <Download className="w-3 h-3 text-white/90" />
            </button>

            {/* Close Button */}
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer ml-1"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

        </div>

        {/* ── MODAL BODY: SPLIT VIEW ── */}
        <div data-lenis-prevent className="flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-slate-200 flex-1 min-h-0 overflow-hidden">
          
          {/* Left Column: Artwork, Finish & Clinical Badges */}
          <div
            data-lenis-prevent
            onWheel={(e) => e.stopPropagation()}
            className="md:w-5/12 overflow-y-auto overscroll-contain p-5 sm:p-6 bg-slate-50 space-y-6 min-h-0 flex flex-col modal-smooth-scroll"
          >
            <div>
              {/* Studio Artwork Box */}
              <div className="relative rounded-2xl overflow-hidden border border-slate-200/90 shadow-sm bg-slate-900 group">
                <InstrumentArtwork
                  id={product.id}
                  category={product.category}
                  imageUrl={view.imageUrl}
                  finish={selectedFinish}
                  forceActuate={isActuated}
                  className="w-full h-56 sm:h-64 object-contain"
                  isDetailed={true}
                />
              </div>

              {/* Model Variant Gallery (e.g. Series 2100 / Series 4000) */}
              {variants && variants.length > 1 && (
                <div className="mt-3.5">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10.5px] font-mono uppercase text-slate-500 tracking-wider font-semibold">
                      Available Models
                    </span>
                    <span className="text-[10px] font-mono text-cyan-700 font-bold uppercase">
                      {currentVariant?.label}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {variants.map((v, i) => (
                      <button
                        key={v.label}
                        type="button"
                        onClick={() => {
                          playSurgicalRatchetClick();
                          setActiveVariant(i);
                        }}
                        className={`group relative rounded-xl border p-2 flex flex-col items-center gap-1.5 cursor-pointer transition-all ${
                          activeVariant === i
                            ? 'border-cyan-500 ring-2 ring-cyan-500/30 bg-white shadow-sm'
                            : 'border-slate-200 bg-white/70 hover:border-cyan-300 hover:bg-white'
                        }`}
                        title={v.name ?? v.label}
                      >
                        <span
                          className={`absolute top-1.5 left-1.5 z-10 w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center ${
                            activeVariant === i ? 'bg-cyan-600 text-white' : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {i + 1}
                        </span>
                        <div className="w-full h-16 rounded-lg overflow-hidden bg-slate-50 flex items-center justify-center">
                          <img
                            src={v.imageUrl ?? product.imageUrl}
                            alt={v.imageAlt ?? v.label}
                            loading="lazy"
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>
                        <span
                          className={`text-[10.5px] font-bold text-center leading-tight ${
                            activeVariant === i ? 'text-cyan-800' : 'text-slate-600'
                          }`}
                        >
                          {v.label}
                        </span>
                      </button>
                    ))}
                  </div>
                  <p className="mt-1.5 text-[10px] text-slate-400 leading-snug text-center">
                    Tap a model to view its image & specifications
                  </p>
                </div>
              )}

              {/* Surface Finish Selector */}
              <div className="mt-3.5">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10.5px] font-mono uppercase text-slate-500 tracking-wider font-semibold">
                    Alloy / Enclosure Finish
                  </span>
                  <span className="text-[10px] font-mono text-cyan-700 font-bold uppercase">
                    {selectedFinish}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1 p-1 bg-slate-200/70 rounded-xl">
                  {(
                    [
                      { id: 'satin', label: 'Satin' },
                      { id: 'mirror', label: 'Mirror' },
                      { id: 'tc-gold', label: 'Gold' },
                      { id: 'ceramic', label: 'Ceramic' },
                    ] as const
                  ).map((fin) => (
                    <button
                      key={fin.id}
                      type="button"
                      onClick={() => setSelectedFinish(fin.id)}
                      className={`py-1 text-[10.5px] font-semibold rounded-lg text-center cursor-pointer transition-all ${
                        selectedFinish === fin.id
                          ? 'bg-white text-slate-900 shadow-xs font-bold scale-[1.02]'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {fin.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tactile Mechanism / Screen Test Action */}
              <div className="mt-2.5">
                <button
                  type="button"
                  onClick={handleTestActuation}
                  className={`w-full py-2 px-3 text-xs font-bold rounded-xl border flex items-center justify-center gap-2 cursor-pointer shadow-2xs transition-all ${
                    isActuated
                      ? 'bg-cyan-500 text-slate-950 border-cyan-400 scale-[1.02]'
                      : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  <Hand className="w-3.5 h-3.5 text-cyan-600" />
                  <span>{isActuated ? 'Actuating Mechanism...' : 'Touch / Test Tactile Action'}</span>
                  <Sparkles className="w-3 h-3 text-amber-500" />
                </button>
              </div>

              {/* Direct PDF Brochure Download Action */}
              <div className="mt-2.5">
                <button
                  type="button"
                  onClick={handleOpenBrochure}
                  className="w-full py-2.5 px-3 text-xs font-bold rounded-xl bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  <FileText className="w-4 h-4 text-white" />
                  <span>Download Product PDF Brochure</span>
                  <Download className="w-3.5 h-3.5 text-white/90" />
                </button>
              </div>

              {/* Recommended Hospital Specialties */}
              <div className="mt-4">
                <span className="text-[10.5px] font-mono uppercase text-slate-400 tracking-wider block mb-1.5 font-semibold">
                  Clinical Departments & Wards
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {product.suitableFor.map((spec) => (
                    <span
                      key={spec}
                      className="text-[11px] px-2 py-0.5 bg-white text-slate-700 rounded-md border border-slate-200/90 font-medium"
                    >
                      {spec}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Quality & Authorized Guarantee Seal */}
            <div className="pt-3 border-t border-slate-200 text-xs text-slate-600 space-y-1.5 mt-auto">
              <div className="flex items-center gap-2 text-cyan-800 font-semibold text-[11px]">
                <ShieldCheck className="w-4 h-4 text-cyan-600 shrink-0" />
                <span>Authorized OEM Partner & Warranty Depot</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Inspected, passivated, and electrically safety-tested per IEC / ISO standards for hospital deployment in Chhattisgarh.
              </p>
            </div>
          </div>

          {/* Right Column: Direct Product Specifications & Features */}
          <div
            data-lenis-prevent
            onWheel={(e) => e.stopPropagation()}
            className="md:w-7/12 overflow-y-auto overscroll-contain p-5 sm:p-7 space-y-6 min-h-0 bg-white flex flex-col modal-smooth-scroll"
          >
            <div className="space-y-5 animate-fadeIn">
              
              {/* Title & SKU */}
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-cyan-700 uppercase tracking-wider font-bold">
                    {product.category}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleOpenBrochure}
                      className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-lg shadow-sm cursor-pointer transition-all hover:scale-105 active:scale-95"
                      title="Download Product PDF Brochure"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>PDF Brochure</span>
                      <Download className="w-3 h-3" />
                    </button>
                    <span className="text-[11px] font-mono text-slate-400 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                      SKU: CIR-{product.id.substring(0, 8).toUpperCase()}
                    </span>
                  </div>
                </div>

                <h2 id="product-modal-title" className="text-xl sm:text-2xl font-black text-slate-900 mt-2 leading-snug font-display">
                  {view.name}
                </h2>
              </div>

              {/* Quick Action Banner */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-cyan-50 via-blue-50 to-emerald-50 border border-cyan-200 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-cyan-700 text-white flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      Official Institutional Quotation & Technical Data
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Download full technical brochure PDF or contact Raipur sales desk directly.
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleOpenBrochure}
                  className="shrink-0 px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer hover:scale-105 active:scale-95"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Get PDF Brochure</span>
                  <Download className="w-3 h-3" />
                </button>
              </div>

              {/* Description */}
              <div>
                <h4 className="text-xs font-mono uppercase tracking-wider text-slate-900 font-bold mb-1.5">
                  Clinical Overview
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {view.fullDescription}
                </p>
              </div>

              {/* Key Features */}
              <div>
                <h4 className="text-xs font-mono uppercase tracking-wider text-slate-900 font-bold mb-2">
                  Key Clinical & Engineering Features
                </h4>
                <ul className="space-y-1.5">
                  {view.features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-700 leading-normal">
                      <CheckCircle2 className="w-3.5 h-3.5 text-cyan-600 shrink-0 mt-0.5" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Technical Specifications Table */}
              <div>
                <h4 className="text-xs font-mono uppercase tracking-wider text-slate-900 font-bold mb-2">
                  Technical Specifications
                </h4>
                <div className="rounded-xl border border-slate-200 overflow-hidden text-xs divide-y divide-slate-200 bg-white shadow-2xs">
                  <div className="grid grid-cols-3 bg-slate-50/80 p-2.5">
                    <span className="text-slate-500 font-medium">Material Alloy</span>
                    <span className="col-span-2 text-slate-900 font-mono font-medium">{product.specifications.material}</span>
                  </div>
                  <div className="grid grid-cols-3 p-2.5">
                    <span className="text-slate-500 font-medium">Finish & Polish</span>
                    <span className="col-span-2 text-slate-900 capitalize font-medium">{selectedFinish} Finish (Passivated)</span>
                  </div>
                  <div className="grid grid-cols-3 bg-slate-50/80 p-2.5">
                    <span className="text-slate-500 font-medium">Dimensions / Size</span>
                    <span className="col-span-2 text-slate-900 font-mono">{product.specifications.length}</span>
                  </div>
                  <div className="grid grid-cols-3 p-2.5">
                    <span className="text-slate-500 font-medium">Sterilization</span>
                    <span className="col-span-2 text-slate-900">{product.specifications.sterilization}</span>
                  </div>
                  <div className="grid grid-cols-3 bg-slate-50/80 p-2.5">
                    <span className="text-slate-500 font-medium">Clinical Grade</span>
                    <span className="col-span-2 text-slate-900 font-semibold">{product.specifications.grade}</span>
                  </div>
                </div>
              </div>

              {/* Bottom Actions */}
              <div className="pt-4 border-t border-slate-200 space-y-2.5">
                
                {/* Primary Button: Download Official PDF Brochure */}
                <button
                  type="button"
                  onClick={handleOpenBrochure}
                  className="w-full flex items-center justify-center gap-2 py-3.5 px-4 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 hover:from-red-500 hover:to-amber-500 rounded-xl shadow-md cursor-pointer transition-all hover:scale-[1.01] active:scale-[0.99]"
                >
                  <FileText className="w-4 h-4" />
                  <span>Download Official PDF Brochure (Verified Specs)</span>
                  <Download className="w-4 h-4" />
                </button>

                {/* Direct Contact Buttons */}
                <div className="grid grid-cols-2 gap-2.5">
                  <a
                    href={`tel:${BUSINESS_INFO.phone}`}
                    className="flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-cyan-700" />
                    <span>Call {BUSINESS_INFO.phone}</span>
                  </a>

                  <a
                    href={quickWhatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                    <span>WhatsApp Inquiry</span>
                  </a>
                </div>
              </div>

            </div>
          </div>

        </div>

      </div>

      {/* Brochure Lead Capture & Download PDF Modal */}
      <BrochureDownloadModal
        product={product}
        isOpen={isBrochureModalOpen}
        onClose={() => setIsBrochureModalOpen(false)}
      />
    </div>
  );
};
