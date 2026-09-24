import React, { useState, useEffect } from 'react';
import { Phone, Menu, X, ArrowRight, ShoppingBag, ShieldCheck, MapPin } from 'lucide-react';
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
      setIsScrolled(window.scrollY > 25);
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
    <header className="fixed top-0 left-0 right-0 z-50 transition-all duration-200">
      {/* Top Clinical Assurance Micro-Strip */}
      <div 
        className={`bg-[#050d1a] border-b border-cyan-900/40 text-slate-400 text-[10px] font-mono transition-all duration-200 overflow-hidden ${
          isScrolled ? 'max-h-0 opacity-0 py-0' : 'max-h-8 opacity-100 py-0.5 sm:py-1'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3 sm:gap-5">
            <div className="flex items-center gap-1 text-cyan-400">
              <ShieldCheck className="w-3 h-3 text-cyan-400" />
              <span className="font-semibold">DIN EN ISO 13485:2016</span>
              <span className="hidden sm:inline text-slate-600">|</span>
              <span className="hidden sm:inline text-slate-400">German Steel Standard</span>
            </div>
            <div className="hidden md:flex items-center gap-1 text-slate-400">
              <MapPin className="w-2.5 h-2.5 text-cyan-400" />
              <span>Raipur Hub · Direct Hospital Dispatch Across India</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href={`tel:${BUSINESS_INFO.phone}`}
              className="flex items-center gap-1 text-slate-300 hover:text-cyan-300 transition-colors"
            >
              <Phone className="w-2.5 h-2.5 text-cyan-400" />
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

      {/* Main Ultra-Sleek Luxury Navigation Bar (Low Profile Height) */}
      <div 
        className={`transition-all duration-200 ${
          isScrolled
            ? 'bg-[#071326]/95 backdrop-blur-xl border-b border-cyan-500/20 shadow-xl py-1.5'
            : 'bg-[#071326]/90 backdrop-blur-md border-b border-slate-800/80 py-2'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            
            {/* Brand Title Wordmark with Sleek Compact Emblem */}
            <a
              href="#home"
              className="group flex items-center gap-2.5 text-white focus-visible:outline-2 focus-visible:outline-cyan-400 rounded-lg p-0.5 transition-all"
              aria-label="Ciriti Care Home"
            >
              <div className="relative w-7 h-7 sm:w-8 sm:h-8 shrink-0 group-hover:scale-105 transition-transform duration-200">
                <svg viewBox="0 0 44 44" fill="none" className="w-full h-full drop-shadow-[0_0_10px_rgba(6,182,212,0.35)]">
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
                <div className="flex items-baseline gap-1 leading-none">
                  <span className="font-['Outfit'] font-black text-base sm:text-lg tracking-wider text-white">
                    CIRITI
                  </span>
                  <span className="font-['Outfit'] font-extrabold text-base sm:text-lg tracking-wider text-cyan-400 flex items-center">
                    CARE
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-cyan-400 ml-1 shadow-[0_0_8px_#06b6d4] animate-pulse" />
                  </span>
                </div>
                <span className="font-mono text-[7.5px] tracking-[0.2em] text-slate-400 uppercase font-semibold">
                  SURGICAL INSTRUMENTS · RAIPUR
                </span>
              </div>
            </a>

            {/* Desktop Navigation Links (Compact & Crisp) */}
            <nav className="hidden lg:flex items-center gap-5 text-xs font-medium text-slate-300">
              {navLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  className="relative py-1 text-slate-300 hover:text-cyan-400 transition-colors group/nav"
                >
                  <span>{link.label}</span>
                  <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-cyan-400 to-blue-500 transition-all duration-200 group-hover/nav:w-full rounded-full" />
                </a>
              ))}
            </nav>

            {/* Action CTAs (Low-Profile Compact Height) */}
            <div className="flex items-center gap-2 sm:gap-2.5">
              {/* Quote Tray Drawer Trigger */}
              {onOpenTrayDrawer && (
                <button
                  onClick={onOpenTrayDrawer}
                  className="relative p-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/70 transition-all cursor-pointer shadow-xs group"
                  title="View OT Quote Tray"
                  aria-label="View OT Quote Tray"
                >
                  <ShoppingBag className="w-4 h-4 text-cyan-400 group-hover:scale-105 transition-transform" />
                  {trayItemsCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-gradient-to-r from-cyan-500 to-amber-400 text-[9px] font-black text-slate-950 shadow-sm animate-bounce">
                      {trayItemsCount}
                    </span>
                  )}
                </button>
              )}

              {/* Direct WhatsApp RFQ Pill */}
              <a
                href={BUSINESS_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden md:inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400 hover:text-white bg-emerald-950/40 hover:bg-emerald-900/60 border border-emerald-500/40 px-2.5 py-1 rounded-lg transition-all"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                <span>WhatsApp RFQ</span>
              </a>

              {/* Compact Primary Quote Button */}
              <button
                onClick={() => onOpenEnquiry()}
                className="doctor-ratchet-action inline-flex items-center gap-1.5 bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs px-3 py-1.5 rounded-lg shadow-md shadow-cyan-950/30 transition-all hover:scale-[1.02] active:scale-95 cursor-pointer"
              >
                <span>Request Quote</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-950" />
              </button>

              {/* Mobile Hamburger Toggle */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:text-white bg-slate-900 border border-slate-700/60 transition-colors cursor-pointer"
                aria-label="Toggle mobile menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Dropdown Menu */}
          {mobileMenuOpen && (
            <div className="lg:hidden mt-2 pt-3 pb-4 border-t border-slate-800 bg-[#071326] space-y-1.5 rounded-b-xl">
              {navLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors"
                >
                  {link.label}
                </a>
              ))}
              
              <div className="pt-2.5 border-t border-slate-800/80 flex flex-col gap-2 px-2">
                <a
                  href={`tel:${BUSINESS_INFO.phone}`}
                  className="flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-slate-900 text-slate-200 text-xs font-medium border border-slate-700/60"
                >
                  <Phone className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Call Direct: {BUSINESS_INFO.phone}</span>
                </a>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenEnquiry();
                  }}
                  className="w-full py-2.5 px-3 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-bold text-xs text-center shadow-md cursor-pointer"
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
