import React, { useEffect, useState } from 'react';
import {
  X,
  Phone,
  MessageSquare,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Hand,
  Sparkles,
  User,
  Building2,
  MapPin,
  Mail,
  Send,
  RotateCcw,
  Edit3,
  Clock,
  Lock,
} from 'lucide-react';
import { Instrument, BUSINESS_INFO } from '../data/instrumentsData';
import { InstrumentArtwork } from './InstrumentArtwork';
import { playDoctorMonitorBeep, playSurgicalRatchetClick } from '../utils/surgicalAudio';

interface ProductDetailModalProps {
  product: Instrument | null;
  onClose: () => void;
  onEnquireNow?: (product: Instrument) => void;
  initialTab?: 'specs' | 'enquiry';
}

interface CustomerFormData {
  fullName: string;
  hospitalName: string;
  phone: string;
  city: string;
  email: string;
  quantity: string;
  message: string;
}

const POPULAR_CITIES = ['Raipur', 'Bilaspur', 'Durg-Bhilai', 'Korba', 'Rajnandgaon', 'Jagdalpur'];

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
  initialTab = 'enquiry',
}) => {
  const [activeTab, setActiveTab] = useState<'specs' | 'enquiry'>('enquiry');
  const [selectedFinish, setSelectedFinish] = useState<'satin' | 'mirror' | 'tc-gold' | 'ceramic'>('satin');
  const [isActuated, setIsActuated] = useState<boolean>(false);
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [quoteReference, setQuoteReference] = useState<string>('');
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});

  const [formData, setFormData] = useState<CustomerFormData>(() => {
    // Attempt to load previously saved customer details from localStorage
    try {
      const saved = localStorage.getItem('criti_care_customer_details');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          fullName: parsed.fullName || '',
          hospitalName: parsed.hospitalName || '',
          phone: parsed.phone || '',
          city: parsed.city || 'Raipur',
          email: parsed.email || '',
          quantity: '1 Unit (Evaluation & Demo)',
          message: '',
        };
      }
    } catch {
      // fallback
    }
    return {
      fullName: '',
      hospitalName: '',
      phone: '',
      city: 'Raipur',
      email: '',
      quantity: '1 Unit (Evaluation & Demo)',
      message: '',
    };
  });

  // Sync tab with initialTab prop whenever product changes
  useEffect(() => {
    if (product) {
      setActiveTab(initialTab);
      setSubmitted(false);
      setFormErrors({});

      const isTC =
        product.name.includes('(TC)') ||
        product.specifications.material.toLowerCase().includes('carbide');
      setSelectedFinish(isTC ? 'tc-gold' : 'satin');
    }
  }, [product, initialTab]);

  // Handle escape key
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

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const errors: { [key: string]: string } = {};
    if (!formData.fullName.trim()) {
      errors.fullName = 'Please enter your name or doctor name';
    }
    if (!formData.hospitalName.trim()) {
      errors.hospitalName = 'Please enter your hospital, clinic or center name';
    }
    const cleanPhone = formData.phone.replace(/\D/g, '');
    if (!cleanPhone || cleanPhone.length < 10) {
      errors.phone = 'Please enter a valid 10-digit mobile number';
    }
    if (!formData.city.trim()) {
      errors.city = 'Please specify your city or location';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveToStorage = () => {
    try {
      localStorage.setItem(
        'criti_care_customer_details',
        JSON.stringify({
          fullName: formData.fullName,
          hospitalName: formData.hospitalName,
          phone: formData.phone,
          city: formData.city,
          email: formData.email,
        })
      );
    } catch {
      // storage unavailable
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    playDoctorMonitorBeep();
    handleSaveToStorage();

    const ref = `CC-RFQ-${Math.floor(100000 + Math.random() * 900000)}`;
    setQuoteReference(ref);
    setSubmitted(true);
    setActiveTab('specs');
  };

  // Direct WhatsApp dispatch with structured message
  const handleWhatsAppSubmit = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    if (!validateForm()) return;

    playDoctorMonitorBeep();
    handleSaveToStorage();

    const ref = quoteReference || `CC-RFQ-${Math.floor(100000 + Math.random() * 900000)}`;
    setQuoteReference(ref);

    const text = `*NEW MEDICAL EQUIPMENT ENQUIRY - CRITI CARE*
━━━━━━━━━━━━━━━━━━━━
📄 *Product:* ${product.name}
🏷️ *Category:* ${product.category}
⚙️ *SKU Ref:* CIR-${product.id.substring(0, 8).toUpperCase()}
📦 *Quantity / Requirement:* ${formData.quantity}
━━━━━━━━━━━━━━━━━━━━
👤 *Customer Name:* ${formData.fullName}
🏥 *Hospital / Clinic:* ${formData.hospitalName}
📱 *Phone / WhatsApp:* ${formData.phone}
📍 *City / District:* ${formData.city}
✉️ *Email:* ${formData.email || 'Not Provided'}
📝 *Requirement Note:* ${formData.message || 'Please provide best institutional price, warranty details and delivery timeline to our hospital.'}
━━━━━━━━━━━━━━━━━━━━
*Reference:* ${ref}
_Sent via Criti Care Product Portal_`;

    const url = `https://wa.me/91${BUSINESS_INFO.phone}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
    setSubmitted(true);
    setActiveTab('specs');
  };

  // Quick default WhatsApp link without filling the full form
  const quickWhatsappText = `Hello Criti Care, I am inquiring about "${product.name}" (${product.category}). Please share institutional pricing and delivery lead time to Raipur/Chhattisgarh.`;
  const quickWhatsappUrl = `https://wa.me/91${BUSINESS_INFO.phone}?text=${encodeURIComponent(quickWhatsappText)}`;

  const handleTestActuation = () => {
    playSurgicalRatchetClick();
    setIsActuated(true);
    setTimeout(() => setIsActuated(false), 800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      data-lenis-prevent
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-slate-950/80 backdrop-blur-md transition-opacity animate-in fade-in duration-200"
    >
      {/* Backdrop */}
      <div className="fixed inset-0" onClick={onClose} />

      {/* Modal Container */}
      <div
        data-lenis-prevent
        className="relative w-full max-w-4xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden z-10 flex flex-col h-[92vh] max-h-[840px]"
      >
        
        {/* ── MODAL TOP BAR WITH DUAL TABS ── */}
        <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between px-5 sm:px-7 py-3 sm:py-3.5 bg-gradient-to-r from-slate-950 via-[#0a1628] to-slate-950 text-white border-b border-slate-800/80 gap-3">
          
          {/* Left: Product Category & Active Indicator */}
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-[11px] sm:text-xs font-mono tracking-wider uppercase text-slate-300 font-semibold truncate max-w-[240px] sm:max-w-none">
              {product.category} · OEM SPECIFICATION
            </span>
          </div>

          {/* Right: Tab Switcher & Close Button */}
          <div className="flex items-center gap-2 self-end sm:self-auto">
            {/* View Mode Tabs */}
            <div className="flex items-center bg-slate-900/90 p-1 rounded-xl border border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => {
                  playSurgicalRatchetClick();
                  setActiveTab('enquiry');
                }}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1.5 relative ${
                  activeTab === 'enquiry'
                    ? 'bg-amber-400 text-slate-950 shadow-xs font-bold'
                    : 'text-amber-400 hover:text-amber-300 font-medium'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>1. Fill Customer Details</span>
                {submitted ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 ml-0.5" />
                ) : (
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping absolute -top-1 -right-1" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  playSurgicalRatchetClick();
                  setActiveTab('specs');
                }}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'specs'
                    ? 'bg-cyan-500 text-slate-950 shadow-xs font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>2. Product Details & Specs</span>
              </button>
            </div>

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

        {/* ── MODAL BODY: SPLIT VIEW WITH INDEPENDENT SMOOTH SCROLLS ── */}
        <div data-lenis-prevent className="flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-slate-200 flex-1 min-h-0 overflow-hidden">
          
          {/* Left Column: Artwork, Finish & Clinical Badges (Cols 5) */}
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
                  imageUrl={product.imageUrl}
                  finish={selectedFinish}
                  forceActuate={isActuated}
                  className="w-full h-56 sm:h-64 object-contain"
                  isDetailed={true}
                />
              </div>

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

              {/* Tactile Grip / Screen Test Action */}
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
            <div className="pt-3 border-t border-slate-200 text-xs text-slate-600 space-y-1.5">
              <div className="flex items-center gap-2 text-cyan-800 font-semibold text-[11px]">
                <ShieldCheck className="w-4 h-4 text-cyan-600 shrink-0" />
                <span>Authorized OEM Partner & Warranty Depot</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Inspected, passivated, and electrically safety-tested per IEC / ISO standards for hospital deployment in Chhattisgarh.
              </p>
            </div>
          </div>

          {/* Right Column: Tabbed Content (Specs vs Customer Details Form) (Cols 7) */}
          <div
            data-lenis-prevent
            onWheel={(e) => e.stopPropagation()}
            className="md:w-7/12 overflow-y-auto overscroll-contain p-5 sm:p-7 space-y-6 min-h-0 bg-white flex flex-col modal-smooth-scroll"
          >
            
            {/* ═══════════════════════════════════════════════════════════════
                TAB 1: PRODUCT SPECIFICATIONS & FEATURES VIEW
                ═══════════════════════════════════════════════════════════════ */}
            {activeTab === 'specs' ? (
              <div className="space-y-5 animate-fadeIn">
                
                {/* Title & SKU */}
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-cyan-700 uppercase tracking-wider font-bold">
                      {product.category}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                      SKU: CIR-{product.id.substring(0, 8).toUpperCase()}
                    </span>
                  </div>

                  <h2 id="product-modal-title" className="text-xl sm:text-2xl font-black text-slate-900 mt-1 leading-snug font-display">
                    {product.name}
                  </h2>
                </div>

                {/* VERIFIED CUSTOMER BADGE OR INVITATION */}
                {submitted || (formData.fullName && formData.phone) ? (
                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-500/15 via-teal-500/10 to-emerald-500/15 border border-emerald-400 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 animate-fadeIn">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-emerald-950 font-display">
                            Full Specifications Unlocked for {formData.fullName || 'Doctor / Hospital'}
                          </span>
                          {quoteReference && (
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-200/90 text-emerald-900 font-bold border border-emerald-300">
                              REF: {quoteReference}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-emerald-800 mt-0.5">
                          {formData.hospitalName ? `${formData.hospitalName} (${formData.city})` : 'Customer record verified.'} · Official quotation & brochure request logged with Criti Care Raipur.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('enquiry')}
                      className="shrink-0 px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 text-emerald-900 border border-emerald-300 text-xs font-semibold cursor-pointer transition-all shadow-xs"
                    >
                      Update Details
                    </button>
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500/10 via-cyan-500/10 to-emerald-500/10 border border-amber-400/50 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-800">
                        <Sparkles className="w-4 h-4 text-amber-600 animate-spin" />
                        <span>Require Hospital Pricing & GST Quotation?</span>
                      </div>
                      <p className="text-[11.5px] text-slate-600 mt-0.5 leading-normal">
                        Fill your customer & hospital details now to receive a customized rate proposal and product brochure.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        playSurgicalRatchetClick();
                        setActiveTab('enquiry');
                      }}
                      className="shrink-0 px-4 py-2 rounded-xl bg-slate-900 hover:bg-cyan-700 text-white text-xs font-bold shadow-md transition-all flex items-center gap-1.5 cursor-pointer hover:scale-105 active:scale-95"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                      <span>Fill Customer Details</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Description */}
                <div>
                  <h4 className="text-xs font-mono uppercase tracking-wider text-slate-900 font-bold mb-1.5">
                    Clinical Overview
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {product.fullDescription}
                  </p>
                </div>

                {/* Key Features */}
                <div>
                  <h4 className="text-xs font-mono uppercase tracking-wider text-slate-900 font-bold mb-2">
                    Key Clinical & Engineering Features
                  </h4>
                  <ul className="space-y-1.5">
                    {product.features.map((feature, i) => (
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
                  <div className="rounded-xl border border-slate-200 overflow-hidden text-xs divide-y divide-slate-200 bg-white">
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

                {/* Bottom Actions for Specs View */}
                <div className="pt-4 border-t border-slate-200 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      playSurgicalRatchetClick();
                      setActiveTab('enquiry');
                    }}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 text-xs sm:text-sm font-bold text-white bg-slate-900 hover:bg-cyan-700 rounded-xl shadow-md cursor-pointer transition-all active:scale-[0.99]"
                  >
                    <Edit3 className="w-4 h-4 text-amber-400" />
                    <span>Fill Customer Details for Official Quotation & GST Bill</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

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
            ) : (
              /* ═══════════════════════════════════════════════════════════════
                 TAB 1: FILL CUSTOMER DETAILS VIEW (OPENS FIRST ON TOUCH)
                 ═══════════════════════════════════════════════════════════════ */
              <div className="space-y-4 animate-fadeIn">
                
                {/* Form Header */}
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-50 border border-cyan-300 text-cyan-900 text-[10.5px] font-mono uppercase font-bold mb-1.5">
                    <Lock className="w-3.5 h-3.5 text-cyan-600" />
                    <span>STEP 1: FILL CUSTOMER DETAILS TO UNLOCK PRODUCT SPECIFICATIONS</span>
                  </div>

                  <h3 className="text-xl sm:text-2xl font-black text-slate-900 font-display">
                    Fill Customer Details
                  </h3>

                  <p className="text-xs text-slate-600 mt-1">
                    Inquiring about: <strong className="text-cyan-800">{product.name}</strong> ({product.category})
                  </p>
                </div>

                {/* Previously Saved or Submitted Quick Alert */}
                {(submitted || (formData.fullName && formData.phone)) && (
                  <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-300 flex items-center justify-between text-xs text-emerald-950">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Details saved for <strong>{formData.fullName}</strong> ({formData.hospitalName || formData.city}).</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        playDoctorMonitorBeep();
                        setActiveTab('specs');
                      }}
                      className="px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer transition-all shadow-xs shrink-0 ml-2"
                    >
                      View Specs Directly →
                    </button>
                  </div>
                )}

                {/* The Interactive Form */}
                <form onSubmit={handleFormSubmit} className="space-y-3.5">
                  
                  {/* Row 1: Customer Name & Hospital Name */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    
                    {/* Full Name */}
                    <div>
                      <label className="block text-[11px] font-mono uppercase font-bold text-slate-700 mb-1">
                        Full Name / Doctor Name <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          name="fullName"
                          value={formData.fullName}
                          onChange={handleInputChange}
                          placeholder="e.g. Dr. Rajesh Sharma"
                          className={`w-full pl-9 pr-3 py-2 text-xs rounded-xl border bg-white text-slate-900 placeholder-slate-400 focus:outline-hidden focus:ring-2 ${
                            formErrors.fullName
                              ? 'border-rose-400 ring-rose-200'
                              : 'border-slate-300 focus:border-cyan-600 focus:ring-cyan-500/20'
                          }`}
                        />
                      </div>
                      {formErrors.fullName && (
                        <p className="text-[10px] text-rose-500 mt-1">{formErrors.fullName}</p>
                      )}
                    </div>

                    {/* Hospital / Clinic */}
                    <div>
                      <label className="block text-[11px] font-mono uppercase font-bold text-slate-700 mb-1">
                        Hospital / Clinic Name <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          name="hospitalName"
                          value={formData.hospitalName}
                          onChange={handleInputChange}
                          placeholder="e.g. City Hospital / Nursing Home"
                          className={`w-full pl-9 pr-3 py-2 text-xs rounded-xl border bg-white text-slate-900 placeholder-slate-400 focus:outline-hidden focus:ring-2 ${
                            formErrors.hospitalName
                              ? 'border-rose-400 ring-rose-200'
                              : 'border-slate-300 focus:border-cyan-600 focus:ring-cyan-500/20'
                          }`}
                        />
                      </div>
                      {formErrors.hospitalName && (
                        <p className="text-[10px] text-rose-500 mt-1">{formErrors.hospitalName}</p>
                      )}
                    </div>

                  </div>

                  {/* Row 2: Phone & City */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    
                    {/* Mobile / WhatsApp */}
                    <div>
                      <label className="block text-[11px] font-mono uppercase font-bold text-slate-700 mb-1">
                        Mobile / WhatsApp Number <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative flex">
                        <span className="inline-flex items-center px-2.5 rounded-l-xl border border-r-0 border-slate-300 bg-slate-100 text-slate-600 text-xs font-mono font-semibold">
                          +91
                        </span>
                        <input
                          type="tel"
                          name="phone"
                          value={formData.phone}
                          onChange={handleInputChange}
                          placeholder="94255 04049"
                          maxLength={12}
                          className={`w-full px-3 py-2 text-xs rounded-r-xl border bg-white text-slate-900 placeholder-slate-400 focus:outline-hidden focus:ring-2 ${
                            formErrors.phone
                              ? 'border-rose-400 ring-rose-200'
                              : 'border-slate-300 focus:border-cyan-600 focus:ring-cyan-500/20'
                          }`}
                        />
                      </div>
                      {formErrors.phone && (
                        <p className="text-[10px] text-rose-500 mt-1">{formErrors.phone}</p>
                      )}
                    </div>

                    {/* City / District */}
                    <div>
                      <label className="block text-[11px] font-mono uppercase font-bold text-slate-700 mb-1">
                        City / Location <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          name="city"
                          value={formData.city}
                          onChange={handleInputChange}
                          placeholder="e.g. Raipur, Bilaspur, Durg"
                          className={`w-full pl-9 pr-3 py-2 text-xs rounded-xl border bg-white text-slate-900 placeholder-slate-400 focus:outline-hidden focus:ring-2 ${
                            formErrors.city
                              ? 'border-rose-400 ring-rose-200'
                              : 'border-slate-300 focus:border-cyan-600 focus:ring-cyan-500/20'
                          }`}
                        />
                      </div>
                      {/* Quick City Chips */}
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {POPULAR_CITIES.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setFormData((prev) => ({ ...prev, city: c }))}
                            className={`text-[9.5px] px-1.5 py-0.5 rounded cursor-pointer border transition-colors ${
                              formData.city.toLowerCase() === c.toLowerCase()
                                ? 'bg-cyan-900 text-cyan-200 border-cyan-700 font-bold'
                                : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                            }`}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    </div>

                  </div>

                  {/* Row 3: Email (Optional) & Quantity / Scope */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    
                    {/* Email */}
                    <div>
                      <label className="block text-[11px] font-mono uppercase font-bold text-slate-700 mb-1">
                        Email Address <span className="text-slate-400 font-normal">(Optional for PDF Bill)</span>
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="email"
                          name="email"
                          value={formData.email}
                          onChange={handleInputChange}
                          placeholder="doctor@hospital.com"
                          className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 placeholder-slate-400 focus:outline-hidden focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20"
                        />
                      </div>
                    </div>

                    {/* Quantity Required */}
                    <div>
                      <label className="block text-[11px] font-mono uppercase font-bold text-slate-700 mb-1">
                        Estimated Requirement
                      </label>
                      <select
                        name="quantity"
                        value={formData.quantity}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-hidden focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20"
                      >
                        <option value="1 Unit (Evaluation & Demo)">1 Unit (Evaluation & Demo)</option>
                        <option value="2 to 5 Units (Ward Setup)">2 to 5 Units (Ward Setup)</option>
                        <option value="5+ Units (Hospital Expansion)">5+ Units (Hospital Expansion)</option>
                        <option value="Turnkey OT / ICU Setup Package">Turnkey OT / ICU Setup Package</option>
                        <option value="Annual Rate Contract (Govt / Trust)">Annual Rate Contract (Govt / Trust)</option>
                      </select>
                    </div>

                  </div>

                  {/* Row 4: Notes / Specific Requirements */}
                  <div>
                    <label className="block text-[11px] font-mono uppercase font-bold text-slate-700 mb-1">
                      Notes or Specific Requirements <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <textarea
                      name="message"
                      rows={2}
                      value={formData.message}
                      onChange={handleInputChange}
                      placeholder="e.g. Please share best hospital discount, delivery timeline to Bilaspur, and AMC terms."
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 placeholder-slate-400 focus:outline-hidden focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/20 resize-none"
                    />
                  </div>

                  {/* Form Submission Actions */}
                  <div className="pt-2 space-y-2">
                    
                    {/* Primary Button: Submit Form & View Product Specifications */}
                    <button
                      type="submit"
                      className="w-full py-3.5 px-4 bg-slate-900 hover:bg-cyan-700 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all cursor-pointer hover:scale-[1.01] active:scale-[0.99]"
                    >
                      <Sparkles className="w-4 h-4 text-amber-400" />
                      <span>Submit Details & View Full Product Specifications</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    {/* Secondary Button: WhatsApp Direct Dispatch & View Specs */}
                    <button
                      type="button"
                      onClick={handleWhatsAppSubmit}
                      className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer hover:bg-emerald-650"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>Send Details via WhatsApp & View Specifications</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    {/* Quick Skip to Specs if already verified / filled */}
                    {(submitted || (formData.fullName && formData.phone)) && (
                      <button
                        type="button"
                        onClick={() => {
                          playDoctorMonitorBeep();
                          setActiveTab('specs');
                        }}
                        className="w-full py-2.5 px-3 text-center text-xs text-cyan-800 hover:text-cyan-950 font-bold bg-cyan-50/80 rounded-xl border border-cyan-200 cursor-pointer transition-colors"
                      >
                        Already Filled · Continue to Product Specifications →
                      </button>
                    )}

                  </div>

                  {/* Privacy note */}
                  <div className="flex items-center justify-center gap-1.5 text-[10.5px] text-slate-400 pt-1">
                    <Lock className="w-3 h-3 text-slate-400" />
                    <span>Your details are confidential & directly forwarded to Criti Care Raipur sales desk.</span>
                  </div>

                </form>

              </div>
            )}

          </div>

        </div>

      </div>
    </div>
  );
};
