import React, { useState, useEffect } from 'react';
import { Phone, Menu, X, ArrowRight, ShoppingBag, UserRound } from 'lucide-react';
import { BUSINESS_INFO } from '../data/instrumentsData';
import { BrandLogo } from './BrandLogo';

interface NavbarProps {
  currentPage?: 'home' | 'products' | 'privacy' | 'login' | 'media-blog' | 'career';
  onNavigate?: (page: 'home' | 'products' | 'login' | 'media-blog' | 'career', section?: string) => void;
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
    { label: 'About', href: '#about', page: 'home' },
    { label: 'Products', href: '#products', page: 'products' },
    { label: 'Media & Blog', href: '/media-blog', page: 'media-blog' },
    { label: 'Career', href: '/career', page: 'career' },
    { label: 'Contact', href: '#contact', page: 'home' },
  ];

  // Scroll-spy: highlight the nav link whose section crosses the middle of the viewport
  const [activeSection, setActiveSection] = useState<string>('home');
  useEffect(() => {
    if (currentPage !== 'home') return;
    const ids = ['home', 'about', 'contact'];
    const visible = new Set<string>();
    const update = () => {
      const hit = ids.find((id) => visible.has(id));
      setActiveSection(hit ?? (window.scrollY < 120 ? 'home' : ''));
    };
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => (en.isIntersecting ? visible.add(en.target.id) : visible.delete(en.target.id)));
        update();
      },
      { rootMargin: '-50% 0px -50% 0px' }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [currentPage]);

  // All links go through the app router (URL + page switch + scroll)
  const handleLinkClick = (e: React.MouseEvent, link: { label: string; href: string; page?: string }) => {
    e.preventDefault();
    if (!onNavigate) return;
    if (link.page === 'products') onNavigate('products');
    else if (link.page === 'media-blog') onNavigate('media-blog');
    else if (link.page === 'career') onNavigate('career');
    else onNavigate('home', link.label === 'Home' ? undefined : link.href.slice(1));
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ease-out ${currentPage === 'home' && !isScrolled && !mobileMenuOpen
        ? '-translate-y-full opacity-0 pointer-events-none'
        : 'translate-y-0 opacity-100 pointer-events-auto'
        }`}
    >
      {/* Main Ultra-Sleek Luxury Navigation Bar (Low Profile Height) */}
      <div
        className={`transition-all duration-200 ${isScrolled
          ? 'bg-[#071326]/95 backdrop-blur-xl border-b border-cyan-500/20 shadow-xl py-1.5'
          : 'bg-[#071326]/90 backdrop-blur-md border-b border-slate-800/80 py-2'
          }`}
      >
        <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            {/* Brand Logo & Visiting Card Official Badging */}
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                if (onNavigate) onNavigate('home');
              }}
              className="flex items-center gap-3 sm:gap-4 group cursor-pointer py-1"
            >
              {/* Official logo lockup: emblem, ECG line, name and tagline */}
              <BrandLogo
                variant="dark"
                eager
                className="h-11 sm:h-14 lg:h-[60px] w-auto transition-transform duration-300 group-hover:scale-[1.03] drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)]"
              />
            </a>

            {/* Desktop Navigation Links (Compact & Crisp) */}
            <nav className="hidden xl:flex items-center gap-4 2xl:gap-5 text-xs font-medium text-slate-300">
              {navLinks.map((link) => {
                const isActive =
                  currentPage === 'products'
                    ? link.page === 'products'
                    : currentPage === 'media-blog'
                    ? link.page === 'media-blog'
                    : currentPage === 'career'
                    ? link.page === 'career'
                    : currentPage === 'home' && link.page === 'home' && link.href === `#${activeSection}`;

                return (
                  <a
                    key={link.label}
                    href={link.href}
                    onClick={(e) => handleLinkClick(e, link)}
                    className={`relative whitespace-nowrap py-1 transition-colors group/nav ${isActive ? 'text-amber-400 font-bold' : 'text-slate-300 hover:text-cyan-400'
                      }`}
                  >
                    <span>{link.label}</span>
                    <span
                      className={`absolute bottom-0 left-0 h-0.5 rounded-full transition-all duration-200 ${isActive
                        ? 'w-full bg-amber-400'
                        : 'w-0 bg-gradient-to-r from-cyan-400 to-blue-500 group-hover/nav:w-full'
                        }`}
                    />
                  </a>
                );
              })}
            </nav>

            {/* Action CTAs (Low-Profile Compact Height) */}
            <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
              {/* Client Login (phones: inside the hamburger menu) */}
              <a
                href="/login"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate?.('login');
                }}
                aria-current={currentPage === 'login' ? 'page' : undefined}
                className={`hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  currentPage === 'login'
                    ? 'border-amber-400/70 bg-amber-500/10 text-amber-300'
                    : 'border-slate-700/70 bg-slate-900/60 text-slate-200 hover:border-cyan-500/60 hover:text-white'
                }`}
              >
                <UserRound className="h-3.5 w-3.5 text-cyan-400" />
                <span>Login</span>
              </a>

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
                className="doctor-ratchet-action hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs px-3.5 py-1.5 rounded-lg shadow-md shadow-amber-500/20 transition-all hover:scale-[1.02] active:scale-95 cursor-pointer"
              >
                <span>Request Quote</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-950 stroke-[2.5]" />
              </button>

              {/* Mobile Hamburger Toggle */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="xl:hidden p-1.5 rounded-lg text-slate-300 hover:text-white bg-slate-900 border border-slate-700/60 transition-colors cursor-pointer"
                aria-label="Toggle mobile menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Dropdown Menu */}
          {mobileMenuOpen && (
            <div className="xl:hidden mt-2 pt-3 pb-4 border-t border-slate-800 bg-[#071326] space-y-1.5 rounded-b-xl">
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
                <a
                  href="/login"
                  onClick={(e) => {
                    e.preventDefault();
                    setMobileMenuOpen(false);
                    onNavigate?.('login');
                  }}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-slate-900 text-slate-100 text-xs font-semibold border border-slate-700/60"
                >
                  <UserRound className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Login</span>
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
