import React, { useState } from 'react';
import { Send, CheckCircle2, Phone, MessageSquare, Building2, User, Mail, Hash, FileQuestion } from 'lucide-react';
import { BUSINESS_INFO, PRODUCTS } from '../data/instrumentsData';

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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.phone) return;

    // Generate B2B reference
    const ref = `CC-RFQ-${Math.floor(100000 + Math.random() * 900000)}`;
    setQuoteReference(ref);
    setSubmitted(true);
  };

  const handleReset = () => {
    setSubmitted(false);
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
    const text = `Hello Ciriti Care,\n\nRFQ Reference: ${quoteReference}\nName: ${formData.name}\nOrganization: ${formData.organization || 'Individual'}\nPhone: ${formData.phone}\nEmail: ${formData.email || 'N/A'}\nProduct: ${formData.product || 'General Catalog Inquiry'}\nQuantity: ${formData.quantity}\nRequirements: ${formData.message || 'Please provide best institutional price and delivery timeline.'}`;
    const url = `https://wa.me/91${BUSINESS_INFO.phone}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  return (
    <section id="enquiry" className="py-20 bg-slate-900 text-white relative overflow-hidden">
      {/* Subtle Glows */}
      <div className="absolute top-1/2 left-0 w-96 h-96 bg-cyan-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          
          {/* Left Column: Context & Direct Contact Details */}
          <div className="lg:col-span-5 space-y-6">
            <div className="text-xs font-mono tracking-wider uppercase text-cyan-400 font-semibold">
              INSTITUTIONAL & CLINICAL ENQUIRIES
            </div>

            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
              Request a Formal Quotation
            </h2>

            <p className="text-sm text-slate-300 leading-relaxed">
              Whether you require individual replacement instruments, complete surgeon kits, or bulk operating theater sets for a hospital department, our team provides fast, itemized pricing.
            </p>

            {/* Quick Contact Box */}
            <div className="p-5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-4">
              <div className="text-xs font-mono text-slate-400 uppercase tracking-wider">
                Immediate Quotation Assistance
              </div>

              <div className="space-y-3">
                <a
                  href={`tel:${BUSINESS_INFO.phone}`}
                  className="flex items-center gap-3 text-sm text-slate-200 hover:text-white group"
                >
                  <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center text-cyan-400 border border-slate-800 group-hover:border-cyan-500/50">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-400">Direct Sales & Support</span>
                    <strong className="font-mono text-cyan-400">{BUSINESS_INFO.displayPhone}</strong>
                  </div>
                </a>

                <a
                  href={BUSINESS_INFO.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 text-sm text-slate-200 hover:text-white group"
                >
                  <div className="w-8 h-8 rounded-lg bg-emerald-950/60 flex items-center justify-center text-emerald-400 border border-emerald-900 group-hover:border-emerald-500/50">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-400">WhatsApp Enquiries</span>
                    <span className="text-emerald-400 font-medium">Quick Chat & PDF Catalogs</span>
                  </div>
                </a>
              </div>
            </div>

            <div className="text-xs text-slate-400 space-y-1">
              <p>✔ Tax invoices and formal institutional quotes provided.</p>
              <p>✔ Pan-Chhattisgarh and national delivery fulfillment.</p>
            </div>
          </div>

          {/* Right Column: Premium Form or Success State */}
          <div className="lg:col-span-7">
            <div className="bg-white text-slate-900 rounded-2xl p-6 sm:p-8 shadow-2xl border border-slate-200">
              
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
                <form onSubmit={handleSubmit} className="space-y-4">
                  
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
                      rows={3}
                      name="message"
                      value={formData.message}
                      onChange={handleChange}
                      placeholder="Mention instrument sizes, tungsten carbide options, hospital tender requirements, or custom tray configurations..."
                      className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-600"
                    />
                  </div>

                  {/* Submit Button */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full flex items-center justify-center gap-2 py-3 px-6 text-sm font-semibold text-white bg-slate-900 hover:bg-cyan-700 rounded-lg shadow-sm transition-all hover:shadow-md cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>Send Enquiry</span>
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
