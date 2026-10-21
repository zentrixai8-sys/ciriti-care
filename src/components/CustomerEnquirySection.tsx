import React, { useState } from 'react';
import { Send, CheckCircle2, Phone, MessageSquare, Building2, User, Mail, Hash, FileQuestion, MapPin, Navigation } from 'lucide-react';
import { BUSINESS_INFO, PRODUCTS } from '../data/instrumentsData';

// Backend base URL — set VITE_API_URL in .env. Empty value falls back to same-origin "/api".
const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

interface CustomerEnquirySectionProps {
  initialProductName?: string;
}

export const CustomerEnquirySection: React.FC<CustomerEnquirySectionProps> = ({
  initialProductName = '',
}) => {
  const [formData, setFormData] = useState({
    name: '',
    organization: '',
    phone: '',
    email: '',
    product: initialProductName || '',
    quantity: '1',
    message: '',
  });

  const [submitted, setSubmitted] = useState(false);
  const [quoteReference, setQuoteReference] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.phone) return;

    setSubmitError('');
    setSubmitting(true);

    // Generate B2B reference
    const ref = `CC-RFQ-${Math.floor(100000 + Math.random() * 900000)}`;

    try {
      const res = await fetch(`${API_URL}/api/enquiry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, reference: ref }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        setSubmitError(data?.error || 'Could not submit your enquiry. Please try again or reach us on WhatsApp.');
        return;
      }
      setQuoteReference(ref);
      setSubmitted(true);
    } catch {
      setSubmitError('Could not reach the server. Please try again or reach us on WhatsApp.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmitted(false);
    setSubmitError('');
    setFormData({
      name: '',
      organization: '',
      phone: '',
      email: '',
      product: '',
      quantity: '1',
      message: '',
    });
  };

  const handleWhatsAppForward = () => {
    const text = `Hello Criti Care,\n\nRFQ Reference: ${quoteReference}\nName: ${formData.name}\nOrganization: ${formData.organization || 'Individual'}\nPhone: ${formData.phone}\nEmail: ${formData.email || 'N/A'}\nProduct: ${formData.product || 'General Catalog Inquiry'}\nQuantity: ${formData.quantity}\nRequirements: ${formData.message || 'Please provide best institutional price and delivery timeline.'}`;
    const url = `https://wa.me/91${BUSINESS_INFO.phone}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  return (
    <section id="contact" className="py-14 sm:py-16 bg-gradient-to-br from-[#06142b] via-[#081a36] to-[#050d1f] text-white relative overflow-hidden scroll-mt-16">
      <div aria-hidden="true" className="absolute -top-24 left-0 w-[460px] h-[460px] bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div aria-hidden="true" className="absolute -bottom-24 right-0 w-[420px] h-[420px] bg-amber-500/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">

          {/* ── Left: heading + compact contact details ── */}
          <div className="lg:col-span-5">
            <div className="text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-cyan-300">Contact &amp; Quotation</div>
            <h2 className="mt-2 text-2xl sm:text-[34px] font-black tracking-tight leading-[1.12] font-display">
              Let&rsquo;s talk about your requirements<span className="text-amber-400">.</span>
            </h2>
            <p className="mt-3 text-sm text-slate-400 leading-relaxed max-w-md">
              Request a formal quotation or reach our team directly for demonstrations, catalogues and institutional supply.
            </p>

            {/* Contact list */}
            <ul className="mt-6 divide-y divide-white/10 border-y border-white/10">
              <li className="flex items-start gap-3 py-3">
                <MapPin className="w-4 h-4 text-cyan-300 mt-0.5 shrink-0" />
                <span className="text-[13px] leading-snug">
                  <span className="text-slate-300 font-semibold">Raipur HQ</span>
                  <span className="block text-slate-400 text-xs mt-0.5">{BUSINESS_INFO.headOffice}</span>
                </span>
              </li>
              <li className="flex items-start gap-3 py-3">
                <Building2 className="w-4 h-4 text-amber-300 mt-0.5 shrink-0" />
                <span className="text-[13px] leading-snug">
                  <span className="text-slate-300 font-semibold">Bilaspur Branch</span>
                  <span className="block text-slate-400 text-xs mt-0.5">{BUSINESS_INFO.branchOffice}</span>
                </span>
              </li>
              <li className="grid grid-cols-2 gap-3 py-3">
                <a href={`tel:${BUSINESS_INFO.phone}`} className="group flex items-start gap-3">
                  <Phone className="w-4 h-4 text-cyan-300 mt-0.5 shrink-0" />
                  <span className="leading-snug">
                    <span className="block text-[10px] font-mono uppercase tracking-wider text-slate-500">Sales &amp; Support</span>
                    <span className="block font-mono text-[13px] font-bold text-white group-hover:text-cyan-300 transition-colors">{BUSINESS_INFO.displayPhone}</span>
                  </span>
                </a>
                <a href={`tel:+91${BUSINESS_INFO.officialPhone}`} className="group flex items-start gap-3">
                  <Phone className="w-4 h-4 text-amber-300 mt-0.5 shrink-0" />
                  <span className="leading-snug">
                    <span className="block text-[10px] font-mono uppercase tracking-wider text-slate-500">Official Communication</span>
                    <span className="block font-mono text-[13px] font-bold text-white group-hover:text-amber-300 transition-colors">{BUSINESS_INFO.officialDisplayPhone}</span>
                  </span>
                </a>
              </li>
              <li className="py-3">
                <a href={`mailto:${BUSINESS_INFO.email}`} className="group flex items-center gap-3">
                  <Mail className="w-4 h-4 text-cyan-300 shrink-0" />
                  <span className="font-mono text-[13px] text-slate-200 group-hover:text-white transition-colors">{BUSINESS_INFO.email}</span>
                </a>
              </li>
            </ul>

            {/* Actions */}
            <div className="mt-5 flex flex-wrap gap-2.5">
              <a href={BUSINESS_INFO.whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-bold transition-colors">
                <MessageSquare className="w-4 h-4" /> WhatsApp
              </a>
              <a href={`tel:${BUSINESS_INFO.phone}`} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white hover:bg-cyan-50 text-slate-900 text-xs font-bold transition-colors">
                <Phone className="w-4 h-4 text-cyan-700" /> Call Now
              </a>
              <a href={BUSINESS_INFO.mapUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/20 hover:bg-white/10 text-white text-xs font-bold transition-colors">
                <Navigation className="w-4 h-4 text-amber-300" /> Get Directions
              </a>
            </div>
          </div>

          {/* Right Column: Premium Form or Success State */}
          <div id="enquiry" className="lg:col-span-7 scroll-mt-24">
            <div className="relative bg-white text-slate-900 rounded-2xl p-5 sm:p-6 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.85)] ring-1 ring-white/20 overflow-hidden"><div aria-hidden="true" className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-cyan-500 via-sky-400 to-amber-400" />

              {submitted ? (
                /* Success Screen */
                <div className="text-center py-6 space-y-5 animate-in fade-in duration-300">
                  <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto shadow-xs">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>

                  <div>
                    <span className="text-xs font-mono font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200">
                      ENQUIRY RECEIVED
                    </span>
                    <h3 className="text-2xl font-bold text-slate-900 mt-2">
                      Thank You, {formData.name}
                    </h3>
                    <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto">
                      Your enquiry for surgical instruments has been registered under reference:
                    </p>
                    <div className="mt-2 font-mono text-base font-bold text-slate-900 bg-slate-100 py-1.5 px-4 rounded-lg inline-block border border-slate-200">
                      {quoteReference}
                    </div>
                  </div>

                  <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-left text-xs text-slate-700 space-y-1.5 max-w-md mx-auto">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Organization:</span>
                      <span className="font-semibold">{formData.organization || 'General Practice'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Phone:</span>
                      <span className="font-mono">{formData.phone}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Instrument Requested:</span>
                      <span className="font-medium text-cyan-800">{formData.product || 'Full Catalog Scope'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Quantity:</span>
                      <span className="font-mono">{formData.quantity} Units/Sets</span>
                    </div>
                  </div>

                  {/* Actions after submission */}
                  <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                    <button
                      onClick={handleWhatsAppForward}
                      className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition-colors cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>Send to WhatsApp (9425504049)</span>
                    </button>

                    <button
                      onClick={handleReset}
                      className="w-full sm:w-auto px-5 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                    >
                      Submit Another Enquiry
                    </button>
                  </div>
                </div>
              ) : (
                /* Enquiry Form */
                <form onSubmit={handleSubmit} className="space-y-3">

                  <div className="border-b border-slate-100 pb-3">
                    <h3 className="text-lg font-bold text-slate-900">
                      Instrument Enquiry & Quote Request
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Fill in your surgical instrument details below for a prompt quote.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Name */}
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Full Name <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          name="name"
                          value={formData.name}
                          onChange={handleChange}
                          placeholder="Dr. Rajesh Sharma"
                          className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-600"
                        />
                      </div>
                    </div>

                    {/* Organization / Hospital */}
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Hospital / Clinic / Organization
                      </label>
                      <div className="relative">
                        <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          name="organization"
                          value={formData.organization}
                          onChange={handleChange}
                          placeholder="Apex Surgical Hospital, Raipur"
                          className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-600"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Phone */}
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Phone Number <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="tel"
                          required
                          name="phone"
                          value={formData.phone}
                          onChange={handleChange}
                          placeholder="e.g. 9425504049"
                          className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-600 font-mono"
                        />
                      </div>
                    </div>

                    {/* Email */}
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Email Address
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="email"
                          name="email"
                          value={formData.email}
                          onChange={handleChange}
                          placeholder="procurement@hospital.com"
                          className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-600"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* Product Selection */}
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Product / Instrument Interested In
                      </label>
                      <input
                        type="text"
                        name="product"
                        value={formData.product}
                        onChange={handleChange}
                        placeholder="e.g. Metzenbaum Scissors TC or Major General Set"
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-600"
                      />
                    </div>

                    {/* Quantity */}
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Est. Quantity
                      </label>
                      <div className="relative">
                        <Hash className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="number"
                          min="1"
                          name="quantity"
                          value={formData.quantity}
                          onChange={handleChange}
                          className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-600 font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Message */}
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Specific Requirements / Delivery Schedule
                    </label>
                    <textarea
                      rows={2}
                      name="message"
                      value={formData.message}
                      onChange={handleChange}
                      placeholder="Mention instrument sizes, tungsten carbide options, hospital tender requirements, or custom tray configurations..."
                      className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-600"
                    />
                  </div>

                  {/* Submit Button */}
                  <div className="pt-2">
                    {submitError && (
                      <p role="alert" className="mb-2 text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                        {submitError}
                      </p>
                    )}
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full flex items-center justify-center gap-2 py-3 px-6 text-sm font-semibold text-white bg-slate-900 hover:bg-cyan-700 rounded-lg shadow-sm transition-all hover:shadow-md cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      <Send className="w-4 h-4" />
                      <span>{submitting ? 'Sending…' : 'Send Enquiry'}</span>
                    </button>
                  </div>

                </form>
              )}

            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
