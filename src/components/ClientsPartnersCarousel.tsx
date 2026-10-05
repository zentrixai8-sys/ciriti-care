import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Award } from 'lucide-react';

export interface ClientPartnerItem {
  id: string;
  name: string;
  category: 'partner' | 'client' | 'authority';
  tagline?: string;
  renderLogo: () => React.ReactNode;
}

export const CLIENT_PARTNERS: ClientPartnerItem[] = [
  // ── 5 AUTHORISED PARTNERS (From Visiting Card) ──
  {
    id: 'fujifilm',
    name: 'FUJIFILM',
    category: 'partner',
    tagline: 'Authorised Service Partner',
    renderLogo: () => (
      <div className="flex flex-col items-center justify-center">
        <div className="flex items-center gap-1 leading-none">
          <span className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 font-sans">
            FUJIFILM
          </span>
          <span className="w-2 h-2 rounded-full bg-red-600 shadow-[0_0_8px_#dc2626]" />
        </div>
        <span className="text-[7.5px] font-mono font-bold text-red-600 uppercase tracking-widest mt-1 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded">
          Authorised Service Partner
        </span>
      </div>
    ),
  },
  {
    id: 'fisher-paykel',
    name: 'Fisher & Paykel Healthcare',
    category: 'partner',
    tagline: 'Respiratory & ICU Leader',
    renderLogo: () => (
      <div className="flex flex-col items-center justify-center text-center">
        <span className="font-bold text-sm sm:text-base text-[#002D62] tracking-tight leading-none">
          Fisher &amp; Paykel
        </span>
        <span className="text-[8.5px] font-mono font-black tracking-[0.22em] text-[#0090D0] uppercase mt-1">
          HEALTHCARE
        </span>
      </div>
    ),
  },
  {
    id: 'cardiolabs',
    name: 'Cardiolabs',
    category: 'partner',
    tagline: 'technology matters...',
    renderLogo: () => (
      <div className="flex flex-col items-center justify-center">
        <div className="flex items-center gap-1.5 leading-none">
          <span className="font-black text-lg sm:text-xl text-[#0b1b2f] tracking-tight">
            Cardiolabs
          </span>
          <svg className="w-5 h-3 text-emerald-600 stroke-current fill-none stroke-2" viewBox="0 0 24 16">
            <path d="M0 8h4l2.5-6 3.5 13 3-9 2 4 2-2H24" />
          </svg>
        </div>
        <span className="text-[8.5px] font-serif italic text-slate-500 mt-1">
          technology matters...
        </span>
      </div>
    ),
  },
  {
    id: 'zeal-medical',
    name: 'Zeal Medical',
    category: 'partner',
    tagline: 'Cradling Life, Enabling Growth',
    renderLogo: () => (
      <div className="flex flex-col items-center justify-center text-center">
        <div className="flex items-center gap-1.5 leading-none">
          <span className="font-black text-base sm:text-lg text-slate-900">
            Zeal
          </span>
          <span className="text-[8px] font-mono font-bold text-amber-700 border border-amber-600/40 px-1 py-0.2 rounded bg-amber-50">
            MEDICAL
          </span>
        </div>
        <span className="text-[7.5px] font-mono text-slate-500 mt-1">
          Cradling Life, Enabling Growth
        </span>
      </div>
    ),
  },
  {
    id: 'plenumtek',
    name: 'Plenumtek',
    category: 'partner',
    tagline: 'Precision Healthcare',
    renderLogo: () => (
      <div className="flex flex-col items-center justify-center">
        <div className="flex items-center gap-1.5 leading-none">
          <div className="w-5 h-5 rounded bg-emerald-700 text-white flex items-center justify-center text-[10px] font-bold shadow-xs">
            P
          </div>
          <span className="font-black text-base sm:text-lg text-emerald-900 tracking-tight">
            Plenumtek
          </span>
        </div>
        <span className="text-[7px] font-mono text-emerald-700 uppercase tracking-widest mt-1">
          Biomedical Systems
        </span>
      </div>
    ),
  },

  // ── ESTEEMED GOVT & INSTITUTIONAL CLIENTS (Exact from Popular Paints Screenshot) ──
  {
    id: 'cg-govt',
    name: 'Government of Chhattisgarh',
    category: 'client',
    tagline: 'Health & Family Welfare Dept',
    renderLogo: () => (
      <div className="flex items-center gap-2">
        {/* Chhattisgarh State Emblem Seal */}
        <div className="w-10 h-10 rounded-full border-2 border-emerald-600 bg-white p-0.5 flex items-center justify-center shadow-xs">
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <circle cx="50" cy="50" r="46" fill="none" stroke="#047857" strokeWidth="4" />
            <circle cx="50" cy="50" r="38" fill="none" stroke="#d97706" strokeWidth="2" strokeDasharray="3 2" />
            <path d="M50 20 L53 35 L68 35 L56 44 L60 58 L50 49 L40 58 L44 44 L32 35 L47 35 Z" fill="#d97706" />
            <rect x="44" y="52" width="12" height="24" rx="2" fill="#047857" />
            <circle cx="50" cy="62" r="3" fill="#ffffff" />
          </svg>
        </div>
        <div className="flex flex-col">
          <span className="text-[11px] font-bold text-emerald-900 leading-tight">
            छत्तीसगढ़ शासन
          </span>
          <span className="text-[8px] font-mono text-slate-500 uppercase tracking-tighter">
            Health Dept (CG)
          </span>
        </div>
      </div>
    ),
  },
  {
    id: 'aiims-raipur',
    name: 'AIIMS Raipur',
    category: 'client',
    tagline: 'Apex Healthcare Institute',
    renderLogo: () => (
      <div className="flex items-center gap-2">
        <div className="w-9 h-9 rounded-full bg-cyan-900 text-white flex items-center justify-center font-serif font-black text-xs border border-cyan-700 shadow-xs">
          AIIMS
        </div>
        <div className="flex flex-col">
          <span className="text-xs font-black text-slate-900 tracking-tight leading-tight">
            AIIMS RAIPUR
          </span>
          <span className="text-[7.5px] font-mono text-cyan-800 uppercase font-semibold">
            All India Medical Inst.
          </span>
        </div>
      </div>
    ),
  },
  {
    id: 'nmdc',
    name: 'NMDC Limited',
    category: 'client',
    tagline: 'NMDC Healthcare & Apollo Hospitals',
    renderLogo: () => (
      <div className="flex flex-col items-center justify-center">
        {/* NMDC Gear Wheel Emblem */}
        <div className="w-8 h-8 rounded-full border border-blue-600/40 p-0.5 flex items-center justify-center">
          <svg viewBox="0 0 40 40" className="w-full h-full text-blue-700 fill-current">
            <path d="M20 5 L22 10 L27 8 L27 13 L32 13 L30 18 L35 20 L30 22 L32 27 L27 27 L27 32 L22 30 L20 35 L18 30 L13 32 L13 27 L8 27 L10 22 L5 20 L10 18 L8 13 L13 13 L13 8 L18 10 Z" />
            <circle cx="20" cy="20" r="5" fill="#ffffff" />
          </svg>
        </div>
        <span className="font-extrabold text-xs tracking-[0.25em] text-blue-900 mt-1 uppercase">
          N M D C
        </span>
      </div>
    ),
  },
  {
    id: 'cgphb',
    name: 'CG Police Housing Board',
    category: 'client',
    tagline: 'Police Hospitals & Dispensaries',
    renderLogo: () => (
      <div className="flex flex-col items-center justify-center text-center">
        <div className="flex items-center gap-1 font-bold text-slate-700 text-xs">
          <svg viewBox="0 0 32 32" className="w-6 h-6 stroke-slate-700 fill-none stroke-2">
            <path d="M3 14 L16 3 L29 14 V29 H3 Z" />
            <path d="M12 29 V18 H20 V29" />
          </svg>
          <span className="font-mono font-black text-sm tracking-tight text-slate-800">CGPHB</span>
        </div>
        <span className="text-[7px] font-mono text-slate-500 mt-0.5">
          CG Police Housing Corp
        </span>
      </div>
    ),
  },
  {
    id: 'cg-housing-board',
    name: 'CG Housing Board',
    category: 'client',
    tagline: 'Institutional Healthcare Projects',
    renderLogo: () => (
      <div className="flex flex-col items-center justify-center text-center">
        {/* Diamond House Emblem */}
        <div className="w-7 h-7 border-2 border-slate-700 rotate-45 flex items-center justify-center my-0.5">
          <div className="w-2.5 h-2.5 rounded-full bg-amber-500 -rotate-45" />
        </div>
        <span className="text-[8px] font-mono font-bold text-slate-700 tracking-wider uppercase mt-1">
          CG Housing Board
        </span>
      </div>
    ),
  },
  {
    id: 'rda',
    name: 'Raipur Development Authority',
    category: 'client',
    tagline: 'Medical Zone Infrastructure',
    renderLogo: () => (
      <div className="flex flex-col items-center justify-center text-center">
        {/* Red Concentric Maze Square */}
        <div className="w-7 h-7 border border-rose-400 p-0.5 flex items-center justify-center">
          <div className="w-5 h-5 border border-rose-500 p-0.5 flex items-center justify-center">
            <div className="w-2 h-2 bg-rose-600" />
          </div>
        </div>
        <span className="text-[7.5px] font-mono font-bold text-rose-700 tracking-tight uppercase mt-1">
          RAIPUR DEVELOPMENT
        </span>
        <span className="text-[6.5px] font-mono text-slate-400 uppercase -mt-0.5">
          AUTHORITY
        </span>
      </div>
    ),
  },
  {
    id: 'cg-pwd',
    name: 'CG PWD',
    category: 'client',
    tagline: 'Govt Hospital Infrastructure Projects',
    renderLogo: () => (
      <div className="flex flex-col items-center justify-center">
        {/* Red Oval Script PWD Badge */}
        <div className="px-3 py-1 rounded-full border-2 border-rose-400 bg-rose-50/50 flex items-center justify-center">
          <span className="font-serif italic font-black text-rose-600 text-xs tracking-wider">
            CG PWD
          </span>
        </div>
        <span className="text-[7px] font-mono text-slate-500 uppercase tracking-tighter mt-1">
          Public Works Dept
        </span>
      </div>
    ),
  },
  {
    id: 'sail-bhilai',
    name: 'SAIL Bhilai Hospital',
    category: 'client',
    tagline: 'JLNH & Research Centre',
    renderLogo: () => (
      <div className="flex flex-col items-center justify-center text-center">
        {/* Blue Ingot SAIL Emblem */}
        <div className="w-7 h-6 flex items-center justify-center">
          <svg viewBox="0 0 30 24" className="w-full h-full fill-[#1e3a8a]">
            <polygon points="15,0 30,12 25,24 5,24 0,12" />
            <circle cx="15" cy="12" r="4" fill="#ffffff" />
          </svg>
        </div>
        <span className="text-[9px] font-bold text-blue-900 tracking-wider uppercase mt-1">
          सेल SAIL
        </span>
      </div>
    ),
  },
  {
    id: 'bis-standard',
    name: 'BIS & ISO 13485',
    category: 'authority',
    tagline: 'Bureau of Indian Standards Certified',
    renderLogo: () => (
      <div className="flex flex-col items-center justify-center text-center">
        {/* BIS Triangle Emblem */}
        <div className="w-7 h-6 flex items-center justify-center">
          <svg viewBox="0 0 32 26" className="w-full h-full fill-[#3b82f6]">
            <polygon points="16,2 30,24 2,24" fill="none" stroke="#2563eb" strokeWidth="3" />
            <circle cx="16" cy="15" r="3.5" fill="#dc2626" />
          </svg>
        </div>
        <span className="text-[9px] font-mono font-black text-blue-900 tracking-widest uppercase mt-0.5">
          BIS
        </span>
      </div>
    ),
  },
];

interface ClientsPartnersCarouselProps {
  onSelectBrand?: (brandId: string) => void;
}

export const ClientsPartnersCarousel: React.FC<ClientsPartnersCarouselProps> = ({ onSelectBrand }) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // High-precision float positions (prevents DOM scrollLeft integer truncation)
  const currentPosRef = useRef(0);
  const targetPosRef = useRef(0);
  const isAutoScrollingRef = useRef(true);
  const isHoveredRef = useRef(false);
  const singleSetWidthRef = useRef(0);

  // Drag / swipe gesture state
  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartPosRef = useRef(0);
  const hasDraggedRef = useRef(false);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Triple items for continuous seamless loop without end
  const displayItems = React.useMemo(() => [
    ...CLIENT_PARTNERS.map((item) => ({ ...item, uniqueKey: `set1-${item.id}` })),
    ...CLIENT_PARTNERS.map((item) => ({ ...item, uniqueKey: `set2-${item.id}` })),
    ...CLIENT_PARTNERS.map((item) => ({ ...item, uniqueKey: `set3-${item.id}` })),
  ], []);

  // Compute exact repetition width
  const updateMetrics = useCallback(() => {
    if (!trackRef.current) return;
    const children = trackRef.current.children;
    const count = CLIENT_PARTNERS.length;
    if (children.length > count) {
      const first = children[0] as HTMLElement;
      const nextSetFirst = children[count] as HTMLElement;
      if (first && nextSetFirst) {
        singleSetWidthRef.current = nextSetFirst.offsetLeft - first.offsetLeft;
      }
    }
  }, []);

  useEffect(() => {
    updateMetrics();
    window.addEventListener('resize', updateMetrics);
    return () => window.removeEventListener('resize', updateMetrics);
  }, [updateMetrics]);

  // Butter-Smooth 60/120fps GPU Animation Loop
  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();
    const speed = 0.65; // ~40px per second, ultra-smooth & legible

    const step = (time: number) => {
      const dt = Math.min(time - lastTime, 100);
      lastTime = time;

      // Recalculate metrics if zero initially
      if (singleSetWidthRef.current === 0) {
        updateMetrics();
      }

      const setWidth = singleSetWidthRef.current;

      if (!isDraggingRef.current) {
        if (!isHoveredRef.current) {
          const diff = targetPosRef.current - currentPosRef.current;
          if (Math.abs(diff) > 0.4) {
            // Eased glide toward target (when arrows or swipe triggered)
            currentPosRef.current += diff * 0.085;
          } else {
            currentPosRef.current = targetPosRef.current;
            if (isAutoScrollingRef.current) {
              // High-precision subpixel continuous scroll
              const delta = speed * (dt / 16.67);
              currentPosRef.current += delta;
              targetPosRef.current = currentPosRef.current;
            }
          }
        }
      }

      // Seamless infinite loop wrapping
      if (setWidth > 0) {
        if (currentPosRef.current >= setWidth) {
          currentPosRef.current -= setWidth;
          targetPosRef.current -= setWidth;
        } else if (currentPosRef.current < 0) {
          currentPosRef.current += setWidth;
          targetPosRef.current += setWidth;
        }
      }

      // Apply transform directly to GPU compositor
      if (trackRef.current) {
        trackRef.current.style.transform = `translate3d(-${currentPosRef.current}px, 0, 0)`;
      }

      animId = requestAnimationFrame(step);
    };

    animId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(animId);
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };
  }, [updateMetrics]);

  // Smooth arrow jump with gentle ease-out glide
  const handleScroll = (direction: 'left' | 'right') => {
    const shift = window.innerWidth < 640 ? 260 : 380;
    const delta = direction === 'right' ? shift : -shift;

    isAutoScrollingRef.current = false;
    targetPosRef.current = currentPosRef.current + delta;

    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => {
      isAutoScrollingRef.current = true;
    }, 2200);
  };

  // Drag and swipe gestures
  const handlePointerDown = (e: React.PointerEvent) => {
    isDraggingRef.current = true;
    hasDraggedRef.current = false;
    dragStartXRef.current = e.clientX;
    dragStartPosRef.current = currentPosRef.current;
    isAutoScrollingRef.current = false;
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;
    const deltaX = e.clientX - dragStartXRef.current;
    if (Math.abs(deltaX) > 5) {
      hasDraggedRef.current = true;
    }
    currentPosRef.current = dragStartPosRef.current - deltaX;
    targetPosRef.current = currentPosRef.current;
  };

  const handlePointerUp = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => {
      isAutoScrollingRef.current = true;
    }, 2000);
  };

  return (
    <div id="clients-partners" className="w-full py-10 sm:py-14 bg-white border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* ── POPULAR PAINTS SIGNATURE HEADER ── */}
        <div className="text-center mb-8 sm:mb-10">
          <h3 className="text-lg sm:text-2xl font-bold text-slate-800 tracking-tight font-display">
            We Have <span className="text-amber-500 font-black">500+</span> Worldwide Trusted Clients &amp; Healthcare Partners
          </h3>
        </div>

        {/* ── CAROUSEL WITH LEFT & RIGHT ARROWS ── */}
        <div
          className="relative flex items-center gap-2 sm:gap-4 select-none"
          onMouseEnter={() => { isHoveredRef.current = true; }}
          onMouseLeave={() => { isHoveredRef.current = false; }}
          onTouchStart={() => { isHoveredRef.current = true; }}
          onTouchEnd={() => { isHoveredRef.current = false; }}
        >
          {/* Left Navigation Arrow */}
          <button
            type="button"
            onClick={() => handleScroll('left')}
            aria-label="Previous partners"
            className="shrink-0 z-20 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-white shadow-md border border-slate-200/90 flex items-center justify-center text-slate-700 hover:text-slate-950 hover:bg-slate-50 hover:scale-105 active:scale-95 transition-all cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
          </button>

          {/* Cards Track Container with Edge Gradient Fades */}
          <div
            ref={containerRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="relative flex-1 overflow-hidden py-5 px-1 -my-2 cursor-grab active:cursor-grabbing touch-pan-y"
          >
            {/* Left Edge Soft Fade */}
            <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-8 sm:w-16 bg-gradient-to-r from-white via-white/80 to-transparent z-10" />

            {/* Hardware-Accelerated Sliding Track */}
            <div
              ref={trackRef}
              className="flex items-center gap-4 sm:gap-5 will-change-transform"
              style={{
                willChange: 'transform',
                backfaceVisibility: 'hidden',
              }}
            >
              {displayItems.map((item) => (
                <div
                  key={item.uniqueKey}
                  onClick={() => {
                    if (!hasDraggedRef.current && onSelectBrand) {
                      onSelectBrand(item.id);
                    }
                  }}
                  className="logo-motion-card relative shrink-0 w-[170px] sm:w-[195px] h-[98px] sm:h-[108px] bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-[0_20px_35px_-8px_rgba(245,158,11,0.22),0_10px_20px_-5px_rgba(15,23,42,0.06)] hover:border-amber-400 flex flex-col items-center justify-center p-3 select-none cursor-pointer group overflow-hidden"
                  title={`${item.name} - ${item.tagline || ''}`}
                >
                  {/* ── Glossy Light Beam Sweep on Hover ── */}
                  <div className="pointer-events-none absolute inset-0 -translate-x-[160%] group-hover:translate-x-[160%] transition-transform duration-1000 ease-in-out bg-gradient-to-r from-transparent via-white/70 to-transparent skew-x-12 z-10" />

                  {/* ── Dynamic Logo with Spring Motion & Levitation Float on Hover ── */}
                  <div className="logo-motion-inner w-full flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-110 group-hover:-translate-y-1">
                    {item.renderLogo()}
                  </div>

                  {/* ── Micro Animated Status Badge with Motion Slide-Up ── */}
                  <div className="absolute bottom-1.5 opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-200 ease-out flex items-center justify-center pointer-events-none z-10">
                    <span className="text-[7.5px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-50/95 text-amber-700 border border-amber-300/80 shadow-xs whitespace-nowrap">
                      {item.tagline || (item.category === 'partner' ? '★ Authorised Partner' : 'Official Hospital Client')}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Right Edge Soft Fade */}
            <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-8 sm:w-16 bg-gradient-to-l from-white via-white/80 to-transparent z-10" />
          </div>

          {/* Right Navigation Arrow */}
          <button
            type="button"
            onClick={() => handleScroll('right')}
            aria-label="Next partners"
            className="shrink-0 z-20 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-white shadow-md border border-slate-200/90 flex items-center justify-center text-slate-700 hover:text-slate-950 hover:bg-slate-50 hover:scale-105 active:scale-95 transition-all cursor-pointer"
          >
            <ChevronRight className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>

      </div>
    </div>
  );
};
