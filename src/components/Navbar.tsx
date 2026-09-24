import React, { useState, useEffect } from 'react';
import { Phone, Menu, X, ArrowRight, ShoppingBag, ShieldCheck, Clock, MapPin, Sparkles } from 'lucide-react';
import { BUSINESS_INFO } from '../data/instrumentsData';

interface NavbarProps {
  onOpenEnquiry: (productName?: string) => void;
  onOpenTrayDrawer?: () => void;
  trayItemsCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenEnquiry,
  onOpenTrayDrawer,
  trayItemsCount = 0,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 30);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { label: 'Home', href: '#home' },
    { label: 'Instruments', href: '#products' },
    { label: 'OR Tray Builder', href: '#tray-builder' },
    { label: 'Metallurgy Lab', href: '#metallurgy-lab' },
    { label: 'Why Ciriti Care', href: '#why-us' },
    { label: 'FAQs', href: '#faqs' },
    { label: 'Contact', href: '#contact' },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 transition-all duration-300">
      {/* Top Clinical Assurance Strip (Visible at top, subtle transition on scroll) */}
      <div 
        className={`bg-[#050d1a] border-b border-cyan-900/40 text-slate-400 text-[11px] font-mono transition-all duration-300 overflow-hidden ${
          isScrolled ? 'max-h-0 opacity-0 py-0' : 'max-h-12 opacity-100 py-1.5'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="flex items-center gap-1.5 text-cyan-400">
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
              <span className="font-semibold">DIN EN ISO 13485:2016</span>
              <span className="hidden sm:inline text-slate-500">|</span>
              <span className="hidden sm:inline text-slate-400">German Forged Steel Standards</span>
            </div>
            <div className="hidden md:flex items-center gap-1.5 text-slate-400">
              <MapPin className="w-3 h-3 text-cyan-400" />
              <span>Raipur Hub · Direct Hospital Dispatch Across India</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <a
              href={`tel:${BUSINESS_INFO.phone}`}
              className="flex items-center gap-1 text-slate-300 hover:text-cyan-300 transition-colors"
            >
              <Phone className="w-3 h-3 text-cyan-400" />
              <span>Surgeon Support: {BUSINESS_INFO.phone}</span>
            </a>
            <span className="hidden sm:inline text-slate-600">•</span>
            <span className="hidden sm:inline-flex items-center gap-1 text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>24/7 OT Urgent RFQ</span>
            </span>
          </div>
        </div>
      </div>

      {/* Main Luxury Navigation Bar */}
      <div 
        className={`transition-all duration-300 ${
          isScrolled
            ? 'bg-[#071326]/95 backdrop-blur-xl border-b border-cyan-500/20 shadow-2xl py-2.5'
            : 'bg-[#071326]/85 backdrop-blur-md border-b border-slate-800/80 py-3.5'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            
            {/* Brand Title Wordmark with Glowing Surgical Insignia */}
            <a
              href="#home"
              className="group flex items-center gap-3 text-white focus-visible:outline-2 focus-visible:outline-cyan-400 rounded-xl p-1 transition-all"
              aria-label="Ciriti Care Home"
            >
              <div className="relative w-10 h-10 shrink-0 group-hover:scale-105 transition-transform duration-300">
                <svg viewBox="0 0 44 44" fill="none" className="w-full h-full drop-shadow-[0_0_12px_rgba(6,182,212,0.4)]">
                  <defs>
                    <linearGradient id="navRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#0ea5e9" />
                      <stop offset="100%" stopColor="#06b6d4" />
                    </linearGradient>
                    <linearGradient id="navStarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#38bdf8" />
                      <stop offset="100%" stopColor="#0284c7" />
                    </linearGradient>
                  </defs>
                  <circle cx="22" cy="22" r="20" stroke="url(#navRingGrad)" strokeWidth="1.8" opacity="0.9" />
                  <circle cx="22" cy="22" r="16.5" stroke="#06b6d4" strokeWidth="0.6" strokeDasharray="2 2" opacity="0.6" />
                  <path d="M22 7 L26.5 17.5 L37 22 L26.5 26.5 L22 37 L17.5 26.5 L7 22 L17.5 17.5 Z" fill="url(#navStarGrad)" />
                  <path d="M22 12 L24.8 19.2 L32 22 L24.8 24.8 L22 32 L19.2 24.8 L12 22 L19.2 19.2 Z" fill="#ffffff" opacity="0.9" />
                  <circle cx="22" cy="22" r="2.8" fill="#f59e0b" stroke="#ffffff" strokeWidth="0.8" />
                </svg>
              </div>

              <div className="flex flex-col">
                <div className="flex items-baseline gap-1.5 leading-none">
                  <span className="font-['Outfit'] font-black text-xl tracking-wider text-white">
                    CIRITI
                  </span>
                  <span className="font-['Outfit'] font-extrabold text-xl tracking-wider text-cyan-400 flex items-center">
                    CARE
                    <span className="inline-block w-2 h-2 rounded-full bg-cyan-400 ml-1.5 shadow-[0_0_10px_#06b6d4] animate-pulse" />
                  </span>
                </div>
                <span className="font-mono text-[8.5px] tracking-[0.25em] text-slate-400 uppercase font-semibold mt-1">
                  SURGICAL INSTRUMENTS · RAIPUR
                </span>
              </div>
            </a>

            {/* Desktop Navigation Links */}
            <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-300">
              {navLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  className="relative py-1 text-slate-300 hover:text-cyan-400 transition-colors group/nav"
                >
                  <span>{link.label}</span>
                  <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-cyan-400 to-blue-500 transition-all duration-300 group-hover/nav:w-full rounded-full" />
                </a>
              ))}
            </nav>

            {/* Action CTAs */}
            <div className="flex items-center gap-2.5 sm:gap-3">
              {/* Quote Tray Drawer Trigger */}
              {onOpenTrayDrawer && (
                <button
                  onClick={onOpenTrayDrawer}
                  className="relative p-2.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/70 transition-all cursor-pointer shadow-sm group"
                  title="View OT Quote Tray"
                  aria-label="View OT Quote Tray"
                >
                  <ShoppingBag className="w-5 h-5 text-cyan-400 group-hover:scale-110 transition-transform" />
                  {trayItemsCount > 0 ? (
                    <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-r from-cyan-500 to-amber-400 text-[10px] font-black text-slate-950 shadow-md animate-bounce">
                      {trayItemsCount}
                    </span>
                  ) : (
                    <span className="hidden xl:inline-block ml-2 text-xs font-mono text-slate-400">
                      Tray (0)
                    </span>
                  )}
                </button>
              )}

              {/* Direct WhatsApp / Phone CTA */}
              <a
                href={BUSINESS_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden md:inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-white bg-emerald-950/40 hover:bg-emerald-900/60 border border-emerald-500/40 px-3 py-2 rounded-xl transition-all"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <span>WhatsApp RFQ</span>
              </a>

              {/* High Impact Primary Quote Button */}
              <button
                onClick={() => onOpenEnquiry()}
                className="doctor-ratchet-action inline-flex items-center gap-2 bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-lg shadow-cyan-950/40 transition-all hover:scale-[1.03] active:scale-95 cursor-pointer"
              >
                <span>Request Quote</span>
                <ArrowRight className="w-4 h-4 text-slate-950" />
              </button>

              {/* Mobile Hamburger Toggle */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 rounded-xl text-slate-300 hover:text-white bg-slate-900 border border-slate-700/60 transition-colors cursor-pointer"
                aria-label="Toggle mobile menu"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>

          {/* Mobile Dropdown Menu */}
          {mobileMenuOpen && (
            <div className="lg:hidden mt-3 pt-4 pb-5 border-t border-slate-800 bg-[#071326] space-y-2 rounded-b-2xl">
              {navLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-4 py-2.5 rounded-lg text-base font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors"
                >
                  {link.label}
                </a>
              ))}
              
              <div className="pt-3 border-t border-slate-800/80 flex flex-col gap-2.5 px-3">
                <a
                  href={`tel:${BUSINESS_INFO.phone}`}
                  className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900 text-slate-200 text-sm font-medium border border-slate-700/60"
                >
                  <Phone className="w-4 h-4 text-cyan-400" />
                  <span>Call Direct: {BUSINESS_INFO.phone}</span>
                </a>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenEnquiry();
                  }}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-bold text-sm text-center shadow-lg cursor-pointer"
                >
                  Request Official Hospital RFQ
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
