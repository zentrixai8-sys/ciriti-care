import React, { useState, useEffect } from 'react';
import { Phone, Menu, X, ArrowRight, ShoppingBag } from 'lucide-react';
import { BUSINESS_INFO } from '../data/instrumentsData';

interface NavbarProps {
  currentPage?: 'home' | 'products';
  onNavigate?: (page: 'home' | 'products') => void;
  onOpenEnquiry: (productName?: string) => void;
  onOpenTrayDrawer?: () => void;
  trayItemsCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage = 'home',
  onNavigate,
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
    { label: 'Home', href: '#home', page: 'home' },
    { label: 'Clients & Partners', href: '#clients-partners', page: 'home' },
    { label: 'Instruments', href: '#products', page: 'products' },
    { label: 'OR Tray Builder', href: '#tray-builder', page: 'home' },
    { label: 'Metallurgy Lab', href: '#metallurgy-lab', page: 'home' },
    { label: 'Why Us', href: '#why-us', page: 'home' },
    { label: 'Contact', href: '#contact', page: 'home' },
  ];

  const handleLinkClick = (e: React.MouseEvent, link: { label: string; href: string; page?: string }) => {
    if (link.page === 'home' && link.label === 'Home') {
      e.preventDefault();
      if (onNavigate) onNavigate('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (link.page === 'products') {
      e.preventDefault();
      if (onNavigate) onNavigate('products');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (currentPage === 'products') {
      e.preventDefault();
      if (onNavigate) onNavigate('home');
      setTimeout(() => {
        const el = document.querySelector(link.href);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ease-out ${
        currentPage === 'home' && !isScrolled && !mobileMenuOpen
          ? '-translate-y-full opacity-0 pointer-events-none'
          : 'translate-y-0 opacity-100 pointer-events-auto'
      }`}
    >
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
            {/* Brand Logo & Visiting Card Official Badging */}
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                if (onNavigate) onNavigate('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex items-center gap-2 sm:gap-2.5 group cursor-pointer"
            >
              {/* Official Visiting Card "Cc" Red Emblem with ECG Pulse */}
              <div className="relative flex items-center shrink-0">
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-br from-red-600 to-rose-700 border-2 border-white/90 shadow-md flex items-center justify-center text-white font-['Outfit'] font-black text-sm tracking-tighter group-hover:scale-105 transition-transform">
                  Cc
                </div>
                {/* Micro ECG pulse icon beside badge */}
                <svg className="w-5 h-4 text-red-500 -ml-1 stroke-current fill-none stroke-2 hidden sm:block" viewBox="0 0 24 16">
                  <path d="M0 8h5l2.5-6 3 12 3-8 2 4 2.5-2H24" />
                </svg>
              </div>

              <div className="flex flex-col">
                <div className="flex items-baseline gap-1 leading-none">
                  <span className="font-['Outfit'] font-black text-base sm:text-lg tracking-wider text-white">
                    CRITI
                  </span>
                  <span className="font-['Outfit'] font-extrabold text-base sm:text-lg tracking-wider text-red-500 flex items-center">
                    CARE
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-cyan-400 ml-1 shadow-[0_0_8px_#06b6d4] animate-pulse" />
                  </span>
                </div>
                <span className="font-mono text-[7px] sm:text-[7.5px] tracking-[0.16em] text-slate-400 uppercase font-semibold">
                  MEDICAL EQUIPMENTS · RAIPUR & BILASPUR
                </span>
              </div>
            </a>

            {/* Desktop Navigation Links (Compact & Crisp) */}
            <nav className="hidden lg:flex items-center gap-4 xl:gap-5 text-xs font-medium text-slate-300">
              {navLinks.map((link) => {
                const isActive =
                  (link.label === 'Home' && currentPage === 'home') ||
                  (link.label === 'Instruments' && currentPage === 'products');

                return (
                  <a
                    key={link.label}
                    href={link.href}
                    onClick={(e) => handleLinkClick(e, link)}
                    className={`relative py-1 transition-colors group/nav ${
                      isActive ? 'text-amber-400 font-bold' : 'text-slate-300 hover:text-cyan-400'
                    }`}
                  >
                    <span>{link.label}</span>
                    <span
                      className={`absolute bottom-0 left-0 h-0.5 rounded-full transition-all duration-200 ${
                        isActive
                          ? 'w-full bg-amber-400'
                          : 'w-0 bg-gradient-to-r from-cyan-400 to-blue-500 group-hover/nav:w-full'
                      }`}
                    />
                  </a>
                );
              })}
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

              {/* Direct Enquiry Button (Popular Paints Amber Accent) */}
              <button
                onClick={() => onOpenEnquiry()}
                className="doctor-ratchet-action inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs px-3.5 py-1.5 rounded-lg shadow-md shadow-amber-500/20 transition-all hover:scale-[1.02] active:scale-95 cursor-pointer"
              >
                <span>Request Quote</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-950 stroke-[2.5]" />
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
                  onClick={(e) => {
                    setMobileMenuOpen(false);
                    handleLinkClick(e, link);
                  }}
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
                  className="w-full py-2.5 px-3 rounded-lg bg-amber-500 text-slate-950 font-bold text-xs text-center shadow-md cursor-pointer"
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
