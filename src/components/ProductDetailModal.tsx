import React, { useEffect, useState } from 'react';
import { X, Phone, MessageSquare, ShieldCheck, CheckCircle2, ArrowRight, Hand, Sparkles } from 'lucide-react';
import { Instrument, BUSINESS_INFO } from '../data/instrumentsData';
import { InstrumentArtwork } from './InstrumentArtwork';

interface ProductDetailModalProps {
  product: Instrument | null;
  onClose: () => void;
  onEnquireNow: (product: Instrument) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
  onEnquireNow,
}) => {
  const [selectedFinish, setSelectedFinish] = useState<'satin' | 'mirror' | 'tc-gold' | 'ceramic'>('satin');
  const [isActuated, setIsActuated] = useState<boolean>(false);

  useEffect(() => {
    if (product) {
      const isTC =
        product.name.includes('(TC)') ||
        product.specifications.material.toLowerCase().includes('carbide');
      setSelectedFinish(isTC ? 'tc-gold' : 'satin');
    }
  }, [product]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (product) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [product, onClose]);

  if (!product) return null;

  const whatsappText = `Hello Ciriti Care, I am inquiring about the "${product.name}" (${product.category}, ${selectedFinish.toUpperCase()} finish). Please share institutional pricing and delivery lead time to our hospital.`;
  const whatsappUrl = `https://wa.me/91${BUSINESS_INFO.phone}?text=${encodeURIComponent(whatsappText)}`;

  const handleTestActuation = () => {
    setIsActuated(true);
    setTimeout(() => setIsActuated(false), 800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-slate-950/75 backdrop-blur-md transition-opacity animate-in fade-in duration-200"
    >
      {/* Backdrop click */}
      <div className="fixed inset-0" onClick={onClose} />

      {/* Modal Container with Juicy Spring Shadow */}
      <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-10 my-8">
        
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-950 text-white border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-xs font-mono tracking-wider uppercase text-slate-300">
              {product.category} · CIRITI TACTILE SPEC SHEET
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body: Split view */}
        <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-slate-200 max-h-[80vh] overflow-y-auto">
          
          {/* Left Side: Artwork & Quick Specs */}
          <div className="md:col-span-6 p-6 sm:p-8 bg-slate-50 flex flex-col justify-between">
            <div>
              {/* Interactive Specimen Box */}
              <div className="relative rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-white group">
                <div className="juicy-glint" />
                <InstrumentArtwork
                  id={product.id}
                  category={product.category}
                  imageUrl={product.imageUrl}
                  finish={selectedFinish}
                  forceActuate={isActuated}
                  className="w-full h-64 sm:h-72 object-contain"
                  isDetailed={true}
                />
              </div>

              {/* Juicy Finish Selector */}
              <div className="mt-4">
                <span className="text-[11px] font-mono uppercase text-slate-500 tracking-wider block mb-1.5 font-semibold">
                  Select Alloy Surface Finish
                </span>
                <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-200/70 rounded-xl">
                  {(
                    [
                      { id: 'satin', label: 'Satin AISI 420' },
                      { id: 'mirror', label: 'Mirror Glaze' },
                      { id: 'tc-gold', label: 'TC 24K Gold' },
                      { id: 'ceramic', label: 'Black Ceramic' },
                    ] as const
                  ).map((fin) => (
                    <button
                      key={fin.id}
                      onClick={() => setSelectedFinish(fin.id)}
                      className={`juicy-btn py-1.5 text-[11px] font-semibold rounded-lg text-center cursor-pointer ${
                        selectedFinish === fin.id
                          ? 'bg-white text-slate-900 shadow-xs scale-102'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {fin.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Actuate Button */}
              <div className="mt-3">
                <button
                  onClick={handleTestActuation}
                  className={`juicy-btn w-full py-2 px-3 text-xs font-bold rounded-xl border flex items-center justify-center gap-2 cursor-pointer shadow-xs transition-all ${
                    isActuated
                      ? 'bg-cyan-500 text-slate-950 border-cyan-400 scale-102'
                      : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300'
                  }`}
                >
                  <Hand className="w-3.5 h-3.5 text-cyan-600" />
                  <span>{isActuated ? 'Actuating Mechanism...' : 'Touch / Test Tactile Grip Action'}</span>
                  <Sparkles className="w-3 h-3 text-amber-500" />
                </button>
              </div>

              {/* Suitable Specialties */}
              <div className="mt-5">
                <span className="text-xs font-mono uppercase text-slate-400 tracking-wider block mb-2">
                  Recommended Surgical Specialties
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {product.suitableFor.map((spec) => (
                    <span
                      key={spec}
                      className="text-xs px-2.5 py-1 bg-white text-slate-700 rounded border border-slate-200/90 font-medium"
                    >
                      {spec}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Quality Seal */}
            <div className="mt-6 pt-4 border-t border-slate-200 flex items-center gap-3 text-xs text-slate-500">
              <ShieldCheck className="w-5 h-5 text-cyan-600 shrink-0" />
              <span>Tested for autoclave thermal resistance up to 134°C & anti-corrosion passivation.</span>
            </div>
          </div>

          {/* Right Side: Content & Actions */}
          <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-5">
              
              {/* Product Title */}
              <div>
                <span className="text-xs font-mono text-cyan-700 uppercase tracking-wider font-semibold">
                  {product.category}
                </span>
                <h2 id="product-modal-title" className="text-2xl font-bold text-slate-900 mt-1 leading-tight font-display">
                  {product.name}
                </h2>
                <div className="text-xs font-mono text-slate-400 mt-1">
                  SKU Reference: <strong className="text-slate-600 uppercase">CIR-{product.id.substring(0, 8)}</strong>
                </div>
              </div>

              {/* Description */}
              <p className="text-sm text-slate-600 leading-relaxed">
                {product.fullDescription}
              </p>

              {/* Key Features */}
              <div>
                <h4 className="text-xs font-mono uppercase tracking-wider text-slate-900 font-semibold mb-2.5">
                  Key Features & Tactile Feedback
                </h4>
                <ul className="space-y-2">
                  {product.features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-700 leading-normal">
                      <CheckCircle2 className="w-4 h-4 text-cyan-600 shrink-0 mt-0.5" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Material & Specifications Table */}
              <div>
                <h4 className="text-xs font-mono uppercase tracking-wider text-slate-900 font-semibold mb-2.5">
                  Material & Technical Specifications
                </h4>
                <div className="rounded-lg border border-slate-200 overflow-hidden text-xs divide-y divide-slate-200">
                  <div className="grid grid-cols-3 bg-slate-50 p-2.5">
                    <span className="text-slate-500 font-medium">Material Alloy</span>
                    <span className="col-span-2 text-slate-900 font-mono font-medium">{product.specifications.material}</span>
                  </div>
                  <div className="grid grid-cols-3 p-2.5">
                    <span className="text-slate-500 font-medium">Finish & Polish</span>
                    <span className="col-span-2 text-slate-900 capitalize font-medium">{selectedFinish} Finish (DIN Passivated)</span>
                  </div>
                  <div className="grid grid-cols-3 bg-slate-50 p-2.5">
                    <span className="text-slate-500 font-medium">Dimensions</span>
                    <span className="col-span-2 text-slate-900 font-mono">{product.specifications.length}</span>
                  </div>
                  <div className="grid grid-cols-3 p-2.5">
                    <span className="text-slate-500 font-medium">Sterilization</span>
                    <span className="col-span-2 text-slate-900">{product.specifications.sterilization}</span>
                  </div>
                  <div className="grid grid-cols-3 bg-slate-50 p-2.5">
                    <span className="text-slate-500 font-medium">Standard Grade</span>
                    <span className="col-span-2 text-slate-900 font-semibold">{product.specifications.grade}</span>
                  </div>
                </div>
              </div>

            </div>

            {/* Actions: Request Quote, Call, WhatsApp */}
            <div className="pt-4 border-t border-slate-200 space-y-2.5">
              
              <button
                onClick={() => {
                  onClose();
                  onEnquireNow(product);
                }}
                className="juicy-btn w-full flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-cyan-700 rounded-xl shadow-md cursor-pointer"
              >
                <span>Enquire Now (Request Quote)</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={`tel:${BUSINESS_INFO.phone}`}
                  className="juicy-btn flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-cyan-700" />
                  <span>Call {BUSINESS_INFO.phone}</span>
                </a>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="juicy-btn flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                  <span>WhatsApp Quote</span>
                </a>
              </div>

            </div>

          </div>

        </div>

      </div>
    </div>
  );
};
