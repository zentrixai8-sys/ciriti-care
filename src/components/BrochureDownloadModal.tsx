import { SearchableSelect } from './erp/CustomSelect';
import React, { useState, useEffect } from 'react';
import {
  X,
  FileText,
  Download,
  CheckCircle2,
  User,
  Phone,
  Building2,
  Mail,
  MapPin,
  Briefcase,
  ShieldCheck,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import { Instrument, BUSINESS_INFO } from '../data/instrumentsData';
import { generateProductBrochurePDF, LeadCustomerInfo } from '../utils/brochurePdfGenerator';
import { playDoctorMonitorBeep } from '../utils/surgicalAudio';
import { lockScroll } from '../utils/smoothScroll';

interface BrochureDownloadModalProps {
  product: Instrument | null;
  isOpen: boolean;
  onClose: () => void;
}

export const BrochureDownloadModal: React.FC<BrochureDownloadModalProps> = ({
  product,
  isOpen,
  onClose,
}) => {
  const [formData, setFormData] = useState<LeadCustomerInfo>(() => {
    try {
      const saved = localStorage.getItem('criti_care_customer_details');
      if (saved) {
        const p = JSON.parse(saved);
        return {
          fullName: p.fullName || '',
          phone: p.phone || '',
          hospitalName: p.hospitalName || '',
          email: p.email || '',
          city: p.city || 'Raipur',
          designation: 'Doctor / Surgeon',
        };
      }
    } catch {
      // fallback
    }
    return {
      fullName: '',
      phone: '',
      hospitalName: '',
      email: '',
      city: 'Raipur',
      designation: 'Doctor / Surgeon',
    };
  });

  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Reset state when opened with a new product
  useEffect(() => {
    if (!isOpen) return;
    setIsSuccess(false);
    setFormErrors({});
    return lockScroll();
  }, [isOpen, product]);

  if (!isOpen || !product) return null;

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const errors: { [key: string]: string } = {};
    if (!formData.fullName.trim()) {
      errors.fullName = 'Please enter your full name';
    }
    const cleanPhone = formData.phone.replace(/\D/g, '');
    if (!cleanPhone || cleanPhone.length < 10) {
      errors.phone = 'Please enter a valid 10-digit mobile number';
    }
    if (!formData.hospitalName.trim()) {
      errors.hospitalName = 'Please enter your hospital or medical institution';
    }
    if (!formData.city.trim()) {
      errors.city = 'Please enter your city/state';
    }
    if (formData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errors.email = 'Please enter a valid email address';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Deliver the brochure: use the product's static PDF when one is attached,
  // otherwise fall back to the dynamically generated brochure.
  const deliverBrochure = () => {
    if (product?.brochurePdf) {
      const link = document.createElement('a');
      link.href = product.brochurePdf;
      link.download = product.brochurePdf.split('/').pop() || `${product.id}-brochure.pdf`;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      link.remove();
      return;
    }
    generateProductBrochurePDF(product, formData);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    playDoctorMonitorBeep();

    try {
      // Save customer details in localStorage
      localStorage.setItem('criti_care_customer_details', JSON.stringify(formData));

      // Append to leads history log
      const existingLeads = JSON.parse(
        localStorage.getItem('criti_care_brochure_leads') || '[]'
      );
      existingLeads.unshift({
        id: `LEAD-${Date.now()}`,
        timestamp: new Date().toISOString(),
        customer: formData,
        product: {
          id: product.id,
          name: product.name,
          category: product.category,
        },
      });
      localStorage.setItem('criti_care_brochure_leads', JSON.stringify(existingLeads));

      // Deliver the brochure (static PDF if attached, else generated)
      deliverBrochure();

      setIsSubmitting(false);
      setIsSuccess(true);
    } catch (err) {
      console.error('PDF Generation Error:', err);
      setIsSubmitting(false);
      alert('Brochure generation encountered an issue. Please try again.');
    }
  };

  const handleInstantDownload = () => {
    playDoctorMonitorBeep();
    if (product) {
      deliverBrochure();
      setIsSuccess(true);
    }
  };

  const handleDownloadAgain = () => {
    deliverBrochure();
  };

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg bg-[#0b162c] text-white rounded-2xl border border-cyan-500/30 shadow-[0_20px_60px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col"
      >
        {/* Top Header Glow Bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-red-500 via-cyan-400 to-blue-600" />

        {/* Modal Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3.5 right-3.5 p-2 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer z-10"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {isSuccess ? (
          /* ── SUCCESS SCREEN AFTER DOWNLOAD ── */
          <div className="p-6 sm:p-8 text-center flex flex-col items-center">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-400/50 flex items-center justify-center mb-4 text-emerald-400 animate-bounce">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <span className="text-xs font-mono tracking-widest text-emerald-400 font-bold uppercase">
              DOWNLOAD INITIATED
            </span>
            <h3 className="text-xl sm:text-2xl font-bold font-['Outfit'] mt-1 text-white">
              Brochure Downloaded Successfully!
            </h3>

            <p className="text-xs sm:text-sm text-slate-300 mt-2 max-w-sm">
              The official clinical specification sheet for{' '}
              <span className="text-cyan-300 font-semibold">{product.name}</span> has been
              generated and saved to your device.
            </p>

            {/* Product Quick Recap Pill */}
            <div className="mt-4 p-3 rounded-xl bg-slate-900/90 border border-slate-700/80 w-full text-left flex items-center gap-3">
              <img loading="lazy" decoding="async"
                src={product.imageUrl}
                alt={product.name}
                className="w-12 h-12 object-cover rounded-lg border border-slate-700 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-white truncate">{product.name}</div>
                <div className="text-[11px] text-slate-400 truncate">{product.category}</div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 w-full mt-6">
              <button
                onClick={handleDownloadAgain}
                className="flex-1 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-medium text-xs sm:text-sm border border-slate-700 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4 text-cyan-400" />
                Download Again
              </button>
              <a
                href={`https://wa.me/91${BUSINESS_INFO.phone}?text=${encodeURIComponent(
                  `Hello Criti Care, I just downloaded the brochure for ${product.name}. Please share institutional pricing and delivery details for ${formData.hospitalName}, ${formData.city}.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs sm:text-sm transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-950/40"
              >
                <MessageSquare className="w-4 h-4" />
                WhatsApp Pricing
              </a>
            </div>

            <button
              onClick={onClose}
              className="mt-4 text-xs text-slate-400 hover:text-white underline cursor-pointer"
            >
              Done &amp; Close Window
            </button>
          </div>
        ) : (
          /* ── LEAD CAPTURE FORM SCREEN ── */
          <div className="p-5 sm:p-7">
            {/* Header / Product Badge */}
            <div className="flex items-start gap-3.5 pr-8">
              <div className="w-11 h-11 rounded-xl bg-red-600/20 border border-red-500/40 flex items-center justify-center text-red-400 shrink-0">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-mono tracking-wider uppercase text-cyan-400 font-bold">
                  Official PDF Brochure Download
                </span>
                <h3 className="text-base sm:text-lg font-bold text-white font-['Outfit'] leading-snug line-clamp-2">
                  {product.name}
                </h3>
              </div>
            </div>

            {/* Quick 1-Click Instant Download Banner */}
            <div className="mt-4 p-3 rounded-xl bg-gradient-to-r from-red-950/80 via-slate-900 to-slate-900 border border-red-500/40 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />
                <span className="text-xs text-slate-200">
                  Need it immediately? Skip form:
                </span>
              </div>
              <button
                type="button"
                onClick={handleInstantDownload}
                className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer transition-all hover:scale-105 active:scale-95 shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Instant Download</span>
              </button>
            </div>

            <p className="text-xs text-slate-400 mt-3">
              Or register your institutional details below for customized Chhattisgarh distributor pricing:
            </p>

            {/* Form */}
            <form onSubmit={handleSubmit} className="mt-3 space-y-3">
              {/* Full Name */}
              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">
                  Doctor / Full Name <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleInputChange}
                    placeholder="Dr. Rajesh Sharma"
                    className={`w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900/90 border text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-1 ${
                      formErrors.fullName
                        ? 'border-red-500 focus:ring-red-500'
                        : 'border-slate-700 focus:border-cyan-400 focus:ring-cyan-400'
                    }`}
                  />
                </div>
                {formErrors.fullName && (
                  <span className="text-[10.5px] text-red-400 mt-0.5 block">
                    {formErrors.fullName}
                  </span>
                )}
              </div>

              {/* Mobile Number & City Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Phone */}
                <div>
                  <label className="block text-[11px] font-medium text-slate-300 mb-1">
                    Mobile / WhatsApp <span className="text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      placeholder="9876543210"
                      maxLength={15}
                      className={`w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900/90 border text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-1 ${
                        formErrors.phone
                          ? 'border-red-500 focus:ring-red-500'
                          : 'border-slate-700 focus:border-cyan-400 focus:ring-cyan-400'
                      }`}
                    />
                  </div>
                  {formErrors.phone && (
                    <span className="text-[10.5px] text-red-400 mt-0.5 block">
                      {formErrors.phone}
                    </span>
                  )}
                </div>

                {/* City */}
                <div>
                  <label className="block text-[11px] font-medium text-slate-300 mb-1">
                    City / District <span className="text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      name="city"
                      value={formData.city}
                      onChange={handleInputChange}
                      placeholder="Raipur, Bilaspur, etc."
                      className={`w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900/90 border text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-1 ${
                        formErrors.city
                          ? 'border-red-500 focus:ring-red-500'
                          : 'border-slate-700 focus:border-cyan-400 focus:ring-cyan-400'
                      }`}
                    />
                  </div>
                  {formErrors.city && (
                    <span className="text-[10.5px] text-red-400 mt-0.5 block">
                      {formErrors.city}
                    </span>
                  )}
                </div>
              </div>

              {/* Hospital / Clinic Name */}
              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">
                  Hospital / Institution Name <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    name="hospitalName"
                    value={formData.hospitalName}
                    onChange={handleInputChange}
                    placeholder="AIIMS, Apollo, Sanjeevani Hospital..."
                    className={`w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900/90 border text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-1 ${
                      formErrors.hospitalName
                        ? 'border-red-500 focus:ring-red-500'
                        : 'border-slate-700 focus:border-cyan-400 focus:ring-cyan-400'
                    }`}
                  />
                </div>
                {formErrors.hospitalName && (
                  <span className="text-[10.5px] text-red-400 mt-0.5 block">
                    {formErrors.hospitalName}
                  </span>
                )}
              </div>

              {/* Email & Designation Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Email */}
                <div>
                  <label className="block text-[11px] font-medium text-slate-300 mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="doctor@hospital.com"
                      className={`w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900/90 border text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-1 ${
                        formErrors.email
                          ? 'border-red-500 focus:ring-red-500'
                          : 'border-slate-700 focus:border-cyan-400 focus:ring-cyan-400'
                      }`}
                    />
                  </div>
                  {formErrors.email && (
                    <span className="text-[10.5px] text-red-400 mt-0.5 block">
                      {formErrors.email}
                    </span>
                  )}
                </div>

                {/* Designation */}
                <div>
                  <label className="block text-[11px] font-medium text-slate-300 mb-1">
                    Department / Role
                  </label>
                  <div className="relative">
                    <Briefcase className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <SearchableSelect
                      aria-label="Department / Role"
                      value={formData.designation || 'Doctor / Surgeon'}
                      onChange={(designation) => setFormData((previous) => ({ ...previous, designation }))}
                      className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900/90 border border-slate-700 text-xs sm:text-sm text-white focus:outline-none focus:border-cyan-400 focus:ring-cyan-400"
                    >
                      <option value="Doctor / Surgeon">Doctor / Surgeon</option>
                      <option value="Biomedical Engineer">Biomedical Engineer</option>
                      <option value="Hospital Purchase / Admin">Hospital Purchase / Admin</option>
                      <option value="OT / ICU In-charge">OT / ICU In-charge</option>
                      <option value="Medical Director">Medical Director</option>
                      <option value="Other">Other Healthcare Role</option>
                    </SearchableSelect>
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-red-600 via-rose-600 to-red-500 hover:from-red-500 hover:to-rose-500 text-white font-bold text-sm tracking-wide transition-all shadow-lg shadow-red-950/50 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-4 h-4 animate-bounce" />
                  {isSubmitting ? 'Generating PDF Document...' : 'Submit & Download PDF Brochure'}
                </button>
              </div>

              {/* Privacy Notice */}
              <div className="flex items-center justify-center gap-1.5 text-[10.5px] text-slate-400 pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                <span>Your information is confidential and will only be used for product support.</span>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
