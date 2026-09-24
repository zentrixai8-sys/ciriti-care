import React from 'react';
import { X, Shield, FileText } from 'lucide-react';
import { BUSINESS_INFO } from '../data/instrumentsData';

interface LegalModalProps {
  type: 'privacy' | 'terms' | null;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ type, onClose }) => {
  if (!type) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="fixed inset-0" onClick={onClose} />
      
      <div className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden z-10">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-950 text-white border-b border-slate-800">
          <div className="flex items-center gap-2">
            {type === 'privacy' ? (
              <Shield className="w-4 h-4 text-cyan-400" />
            ) : (
              <FileText className="w-4 h-4 text-cyan-400" />
            )}
            <span className="text-sm font-semibold tracking-wide font-display">
              {type === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'} · CIRITI CARE
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white rounded-md hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 max-h-[70vh] overflow-y-auto text-xs text-slate-700 space-y-4 leading-relaxed">
          {type === 'privacy' ? (
            <>
              <p>
                <strong>Ciriti Care</strong> is dedicated to protecting the privacy of healthcare professionals, hospitals, surgical centers, and clients who interact with our product catalog and request quotations.
              </p>
              <h4 className="font-bold text-slate-900 text-sm">1. Information Collection</h4>
              <p>
                We only gather contact details (such as doctor/hospital name, phone number, email address, and surgical instrument requirements) submitted intentionally through our enquiry form or via direct WhatsApp/phone communication.
              </p>
              <h4 className="font-bold text-slate-900 text-sm">2. Purpose of Use</h4>
              <p>
                All collected information is utilized solely to prepare quotations, confirm instrument specifications, arrange delivery logistics in Raipur and Chhattisgarh, and maintain post-purchase communication. We do not sell or trade institutional data to third parties.
              </p>
              <h4 className="font-bold text-slate-900 text-sm">3. Contact</h4>
              <p>
                If you have questions regarding data privacy, please contact Ciriti Care at Sarona, Wallfort Salasar, Raipur, Chhattisgarh, India, or call {BUSINESS_INFO.displayPhone}.
              </p>
            </>
          ) : (
            <>
              <p>
                Welcome to <strong>Ciriti Care</strong>. By reviewing our surgical instruments catalog or submitting quotation requests, you agree to the standard commercial terms detailed below.
              </p>
              <h4 className="font-bold text-slate-900 text-sm">1. Product Descriptions & Quotations</h4>
              <p>
                Instrument descriptions, alloy grades (such as AISI 410, 420, 316L, Tungsten Carbide), and dimensions are provided to assist clinical evaluation. Official institutional prices are provided on request via formal written quotation or tax invoice.
              </p>
              <h4 className="font-bold text-slate-900 text-sm">2. Sterilization & Clinical Usage</h4>
              <p>
                All reusable surgical instruments must undergo standard hospital cleaning, ultrasonic decontamination, and autoclave sterilization according to healthcare facility protocols prior to clinical use in surgical theaters.
              </p>
              <h4 className="font-bold text-slate-900 text-sm">3. Jurisdiction</h4>
              <p>
                Any supply agreements, purchases, or inquiries are governed by the commercial laws applicable in Raipur, Chhattisgarh, India.
              </p>
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
