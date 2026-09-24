import React from 'react';
import { Phone, MapPin, Mail, ArrowUpRight, ShieldCheck } from 'lucide-react';
import { BUSINESS_INFO, CATEGORIES } from '../data/instrumentsData';

interface FooterProps {
  onOpenPrivacy: () => void;
  onOpenTerms: () => void;
  onSelectCategory: (catId: string) => void;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenPrivacy,
  onOpenTerms,
  onSelectCategory,
}) => {
  const currentYear = new Date().getFullYear();

  const seoKeywords = [
    'Surgical Instruments in Raipur',
    'Surgical Tools in Raipur',
    'Operation Instruments in Raipur',
    'Medical Instruments Supplier Raipur',
    'Surgical Equipment Raipur',
    'Surgical Tools Supplier Chhattisgarh',
    'Medical Instruments Chhattisgarh',
  ];

  return (
    <footer className="bg-slate-950 text-white border-t border-slate-800">
      
      {/* Main Footer Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          
          {/* Brand & Purpose (Cols 4) */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <div className="relative w-9 h-9 shrink-0">
                <svg viewBox="0 0 44 44" fill="none" className="w-full h-full drop-shadow-md">
                  <circle cx="22" cy="22" r="20" stroke="#0ea5e9" strokeWidth="1.8" opacity="0.9" />
                  <path d="M22 7 L26.5 17.5 L37 22 L26.5 26.5 L22 37 L17.5 26.5 L7 22 L17.5 17.5 Z" fill="#0284c7" />
                  <path d="M22 12 L24.8 19.2 L32 22 L24.8 24.8 L22 32 L19.2 24.8 L12 22 L19.2 19.2 Z" fill="#ffffff" opacity="0.9" />
                  <circle cx="22" cy="22" r="2.8" fill="#f59e0b" />
                </svg>
              </div>
              <div className="flex flex-col">
                <div className="flex items-baseline gap-1.5 leading-none">
                  <span className="font-['Outfit'] font-black text-xl tracking-wide text-white">
                    CIRITI
                  </span>
                  <span className="font-['Outfit'] font-bold text-xl tracking-wider text-cyan-400 flex items-center">
                    CARE
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-cyan-400 ml-1 shadow-[0_0_8px_#06b6d4]" />
                  </span>
                </div>
                <span className="font-mono text-[8.5px] tracking-[0.18em] text-slate-400 uppercase font-semibold mt-0.5">
                  SURGICAL INSTRUMENTS · RAIPUR
                </span>
              </div>
            </div>

            <p className="text-xs font-mono text-cyan-400">
              Professional Surgical & Medical Instruments
            </p>

            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              Supplying precision operating theater instruments, microsurgical forceps, needle holders, retractors, and complete surgical sets to hospitals, clinics, and surgeons across Raipur and Chhattisgarh.
            </p>

            <div className="pt-2 flex items-center gap-2 text-xs text-slate-400">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              <span>Certified Alloys · ASTM Passivation · 134°C Autoclavable</span>
            </div>
          </div>

          {/* Quick Links (Cols 2) */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-mono uppercase tracking-wider text-slate-300 font-semibold">
              Quick Links
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>
                <a href="#home" className="hover:text-cyan-400 transition-colors">Home</a>
              </li>
              <li>
                <a href="#products" className="hover:text-cyan-400 transition-colors">Products</a>
              </li>
              <li>
                <a href="#categories" className="hover:text-cyan-400 transition-colors">Categories</a>
              </li>
              <li>
                <a href="#about" className="hover:text-cyan-400 transition-colors">About Us</a>
              </li>
              <li>
                <a href="#why-us" className="hover:text-cyan-400 transition-colors">Why Ciriti Care</a>
              </li>
              <li>
                <a href="#contact" className="hover:text-cyan-400 transition-colors">Contact</a>
              </li>
            </ul>
          </div>

          {/* Product Categories (Cols 3) */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-mono uppercase tracking-wider text-slate-300 font-semibold">
              Instruments
            </h4>
            <div className="grid grid-cols-1 gap-1.5 text-xs text-slate-400">
              {CATEGORIES.slice(0, 7).map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => {
                    onSelectCategory(cat.id);
                    const el = document.getElementById('products');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="text-left hover:text-cyan-400 transition-colors truncate cursor-pointer"
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* Contact Details (Cols 3) */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-mono uppercase tracking-wider text-slate-300 font-semibold">
              Office & Contact
            </h4>
            
            <div className="space-y-3 text-xs text-slate-300">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <span className="leading-snug text-slate-400">
                  {BUSINESS_INFO.location}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-cyan-400 shrink-0" />
                <a
                  href={`tel:${BUSINESS_INFO.phone}`}
                  className="font-mono text-cyan-300 hover:text-white font-medium"
                >
                  {BUSINESS_INFO.displayPhone}
                </a>
              </div>

              <div className="pt-2">
                <a
                  href={BUSINESS_INFO.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-950/80 text-emerald-400 border border-emerald-800 rounded text-xs hover:bg-emerald-900 transition-colors"
                >
                  <span>Chat on WhatsApp</span>
                  <ArrowUpRight className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>

        </div>

        {/* Local SEO Keywords Strip */}
        <div className="mt-12 pt-8 border-t border-slate-900 text-slate-400">
          <div className="text-[11px] font-mono uppercase text-slate-400 tracking-wider mb-2">
            Local Surgical Healthcare Supply Network:
          </div>
          <div className="flex flex-wrap gap-2 text-xs text-slate-400">
            {seoKeywords.map((kw, i) => (
              <span key={kw} className="inline-flex items-center">
                <span>{kw}</span>
                {i < seoKeywords.length - 1 && (
                  <span className="text-slate-600 mx-2" aria-hidden="true">·</span>
                )}
              </span>
            ))}
          </div>
        </div>

        {/* Bottom Bar: Copyright & Legal */}
        <div className="mt-8 pt-6 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <div>
            © {currentYear} <strong>CIRITI CARE</strong>. All rights reserved. Sarona, Wallfort Salasar, Raipur.
          </div>

          <div className="flex items-center gap-6">
            <button
              onClick={onOpenPrivacy}
              className="hover:text-slate-300 transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              onClick={onOpenTerms}
              className="hover:text-slate-300 transition-colors cursor-pointer"
            >
              Terms & Conditions
            </button>
          </div>
        </div>

      </div>
    </footer>
  );
};
