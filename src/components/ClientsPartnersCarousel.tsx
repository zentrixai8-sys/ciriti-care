import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Award,
  Sparkles,
  RotateCcw,
  Play,
  Pause,
  Layers,
  ShieldCheck,
  Building2,
} from 'lucide-react';

export interface ClientPartnerItem {
  id: string;
  name: string;
  category: 'partner' | 'client' | 'authority';
  tagline?: string;
  renderLogo: () => React.ReactNode;
}

export const CLIENT_PARTNERS: ClientPartnerItem[] = [
  // ── AUTHORISED OEM PARTNER BRANDS ──
  {
    id: 'fujifilm',
    name: 'FUJIFILM',
    category: 'partner',
    tagline: 'Authorised Service Partner',
    renderLogo: () => (
      <div className="flex flex-col items-center justify-center">
        <img loading="lazy" decoding="async" src="/logos/trimmed/fujifilm.webp" alt="FUJIFILM" className="h-10 sm:h-12 max-w-[140px] sm:max-w-[160px] object-contain" />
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
        <img loading="lazy" decoding="async" src="/logos/trimmed/fisher_paykel.webp" alt="Fisher & Paykel" className="h-10 sm:h-12 max-w-[140px] sm:max-w-[160px] object-contain" />
        <span className="text-[8px] font-mono font-bold text-[#0090D0] uppercase mt-0.5">
          Care by Design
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
        <img loading="lazy" decoding="async" src="/logos/trimmed/cardiolabs.webp" alt="Cardiolabs" className="h-10 sm:h-12 max-w-[140px] sm:max-w-[160px] object-contain" />
        <span className="text-[8px] font-serif italic text-slate-500 mt-0.5">
          technology matters...
        </span>
      </div>
    ),
  },
  {
    id: 'contec',
    name: 'CONTEC Medical Systems',
    category: 'partner',
    tagline: 'Care Health Care Life',
    renderLogo: () => (
      <div className="flex flex-col items-center justify-center">
        <img loading="lazy" decoding="async" src="/logos/trimmed/contec.webp" alt="CONTEC Medical" className="h-10 sm:h-12 max-w-[140px] sm:max-w-[160px] object-contain" />
        <span className="text-[7.5px] font-mono font-bold text-red-600 uppercase tracking-wider mt-0.5">
          Medical Systems
        </span>
      </div>
    ),
  },
  {
    id: 'lifeline',
    name: 'Life Line Biz',
    category: 'partner',
    tagline: 'Intelligent ICU Ventilation',
    renderLogo: () => (
      <div className="flex flex-col items-center justify-center">
        <img loading="lazy" decoding="async" src="/logos/trimmed/lifeline.webp" alt="Life Line Biz" className="h-10 sm:h-12 max-w-[140px] sm:max-w-[160px] object-contain rounded" />
        <span className="text-[7.5px] font-mono font-bold text-blue-700 uppercase tracking-wider mt-0.5">
          Turbine Ventilators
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
        <img loading="lazy" decoding="async" src="/logos/trimmed/zeal.webp" alt="Zeal Medical" className="h-12 sm:h-14 max-w-[140px] sm:max-w-[160px] object-contain rounded" />
        <span className="text-[7.5px] font-mono text-slate-500 mt-0.5">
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
        <img loading="lazy" decoding="async" src="/logos/trimmed/plenumtek.webp" alt="Plenumtek" className="h-10 sm:h-12 max-w-[140px] sm:max-w-[160px] object-contain" />
        <span className="text-[7.5px] font-mono text-emerald-700 uppercase tracking-widest mt-0.5">
          Biomedical Systems
        </span>
      </div>
    ),
  },
  {
    id: 'medinain',
    name: 'MEDINAIN',
    category: 'partner',
    tagline: 'Surgical Lighting Systems',
    renderLogo: () => (
      <div className="flex flex-col items-center justify-center">
        <img loading="lazy" decoding="async" src="/logos/trimmed/medinain.webp" alt="MEDINAIN" className="h-12 sm:h-14 max-w-[140px] sm:max-w-[160px] object-contain rounded" />
        <span className="text-[7.5px] font-mono font-bold text-teal-700 uppercase tracking-wider mt-0.5">
          OT Surgical Lights
        </span>
      </div>
    ),
  },
  {
    id: 'yonker',
    name: 'Yonker Medical',
    category: 'partner',
    tagline: 'Precision Patient Telemetry',
    renderLogo: () => (
      <div className="flex flex-col items-center justify-center">
        <img loading="lazy" decoding="async" src="/logos/trimmed/yonker.webp" alt="Yonker Medical" className="h-10 sm:h-12 max-w-[140px] sm:max-w-[160px] object-contain" />
        <span className="text-[7.5px] font-mono font-bold text-purple-700 uppercase tracking-wider mt-0.5">
          Patient Monitors
        </span>
      </div>
    ),
  },
  {
    id: 'shalya',
    name: 'Shalya',
    category: 'partner',
    tagline: 'Innovation in Surgery',
    renderLogo: () => (
      <div className="flex flex-col items-center justify-center">
        <img loading="lazy" decoding="async" src="/logos/trimmed/shalya.webp" alt="Shalya" className="h-10 sm:h-12 max-w-[140px] sm:max-w-[160px] object-contain" />
        <span className="text-[7.5px] font-mono font-bold text-orange-600 uppercase tracking-wider mt-0.5">
          Electrosurgical
        </span>
      </div>
    ),
  },
  {
    id: 'nebula',
    name: 'Nebula Surgical',
    category: 'partner',
    tagline: 'Advancing Surgical Care',
    renderLogo: () => (
      <div className="flex flex-col items-center justify-center">
        <img loading="lazy" decoding="async" src="/logos/trimmed/nebula.webp" alt="Nebula Surgical" className="h-12 sm:h-14 max-w-[140px] sm:max-w-[160px] object-contain" />
        <span className="text-[7.5px] font-mono font-bold text-sky-700 uppercase tracking-wider mt-0.5">
          Surgical Equipment
        </span>
      </div>
    ),
  },
  {
    id: 'youwell',
    name: 'Youwell (Yuwell)',
    category: 'partner',
    tagline: 'We Care Every Family',
    renderLogo: () => (
      <div className="flex flex-col items-center justify-center">
        <img loading="lazy" decoding="async" src="/logos/trimmed/youwell.webp" alt="Youwell" className="h-10 sm:h-12 max-w-[140px] sm:max-w-[160px] object-contain rounded" />
        <span className="text-[7.5px] font-mono font-bold text-green-700 uppercase tracking-wider mt-0.5">
          Respiratory &amp; ICU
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
  const sectionRef = useRef<HTMLDivElement>(null);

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

  // ── 3D FRAMER CARD DECK STATE ──
  const [viewMode, setViewMode] = useState<'deck' | 'carousel'>('carousel');
  const [deckCategory, setDeckCategory] = useState<'all' | 'partner' | 'client'>('all');
  const [deckOffset, setDeckOffset] = useState<number>(0);
  const [hoveredDeckIndex, setHoveredDeckIndex] = useState<number | null>(null);
  const [isDeckAutoPlay, setIsDeckAutoPlay] = useState<boolean>(true);

  // Filter items for 3D deck
  const deckFilteredItems = React.useMemo(() => {
    if (deckCategory === 'all') return CLIENT_PARTNERS;
    if (deckCategory === 'partner') return CLIENT_PARTNERS.filter((i) => i.category === 'partner');
    return CLIENT_PARTNERS.filter((i) => i.category === 'client' || i.category === 'authority');
  }, [deckCategory]);

  // Window of 5 cards to fan out in deck
  const deckCards = React.useMemo(() => {
    const len = deckFilteredItems.length;
    if (len === 0) return [];
    const normalized = ((deckOffset % len) + len) % len;
    const windowSize = Math.min(len, 5);
    const result = [];
    for (let i = 0; i < windowSize; i++) {
      const idx = (normalized + i) % len;
      result.push(deckFilteredItems[idx]);
    }
    return result;
  }, [deckFilteredItems, deckOffset]);

  // Deck autoplay timer
  useEffect(() => {
    if (!isDeckAutoPlay || viewMode !== 'deck') return;
    const timer = setInterval(() => {
      setDeckOffset((prev) => prev + 1);
    }, 3800);
    return () => clearInterval(timer);
  }, [isDeckAutoPlay, viewMode, deckFilteredItems.length]);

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

  // Butter-Smooth 60/120fps GPU Animation Loop — only runs while the section is on screen and the
  // tab is visible (left running, it forced a repaint every frame on the whole page, hurting mobile scroll)
  useEffect(() => {
    let animId = 0;
    let running = false;
    let onScreen = false;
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

      if (running) animId = requestAnimationFrame(step);
    };

    const start = () => {
      if (running || !onScreen || document.hidden) return;
      running = true;
      lastTime = performance.now();
      animId = requestAnimationFrame(step);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(animId);
    };

    const section = sectionRef.current;
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) start();
      else stop();
    });
    if (section) io.observe(section);
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      stop();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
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
    <div ref={sectionRef} id="clients-partners" className="w-full py-12 sm:py-16 bg-gradient-to-b from-white via-slate-50/50 to-white border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* ── HEADER & CONTROLS TOOLBAR ── */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8">
          {/* Section Heading */}
          <div className="text-center sm:text-left">
            <h3 className="text-xl sm:text-3xl font-extrabold text-slate-800 tracking-tight font-display">
              We Have <span className="text-amber-500 font-black">500+</span> Worldwide Trusted Clients &amp; Healthcare Partners
            </h3>
            <p className="text-xs text-slate-500 font-mono mt-1">
              Authorized distribution &amp; certified clinical engineering for premier global healthcare leaders
            </p>
          </div>

          {/* Mode Switcher & Category Filters */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Category Filter Pills (when in deck mode) */}
            {viewMode === 'deck' && (
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200">
                <button
                  onClick={() => { setDeckCategory('all'); setDeckOffset(0); }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                    deckCategory === 'all'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  All ({CLIENT_PARTNERS.length})
                </button>
                <button
                  onClick={() => { setDeckCategory('partner'); setDeckOffset(0); }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                    deckCategory === 'partner'
                      ? 'bg-white text-amber-600 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  OEM Brands
                </button>
                <button
                  onClick={() => { setDeckCategory('client'); setDeckOffset(0); }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                    deckCategory === 'client'
                      ? 'bg-white text-emerald-600 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  Govt &amp; Hospitals
                </button>
              </div>
            )}

            {/* View Mode Switcher */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200">
              <button
                onClick={() => setViewMode('deck')}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewMode === 'deck'
                    ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
                title="3D Card Deck View (Framer Style)"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>3D Deck</span>
              </button>
              <button
                onClick={() => setViewMode('carousel')}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewMode === 'carousel'
                    ? 'bg-amber-500 text-slate-950 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
                title="Continuous Ribbon Carousel View"
              >
                <span>Ribbon</span>
              </button>
            </div>
          </div>
        </div>

        {/* ── CASE 1: 3D FRAMER CARD DECK VIEW (Exact Math & Repulsion Physics) ── */}
        {viewMode === 'deck' ? (
          <div className="w-full flex flex-col items-center select-none py-4">
            {/* Top Deck Navigation Controls */}
            <div className="flex items-center gap-3 mb-6">
              <button
                type="button"
                onClick={() => setDeckOffset((prev) => prev - 1)}
                className="w-10 h-10 rounded-full bg-white shadow-md border border-slate-200/90 flex items-center justify-center text-slate-700 hover:text-slate-950 hover:bg-slate-50 hover:scale-105 active:scale-95 transition-all cursor-pointer"
                title="Previous Brand"
              >
                <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
              </button>

              <button
                type="button"
                onClick={() => setIsDeckAutoPlay(!isDeckAutoPlay)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold border transition-all cursor-pointer ${
                  isDeckAutoPlay
                    ? 'bg-amber-50 text-amber-700 border-amber-300 shadow-xs'
                    : 'bg-white text-slate-600 hover:text-slate-900 border-slate-200'
                }`}
              >
                {isDeckAutoPlay ? (
                  <>
                    <Pause className="w-3.5 h-3.5 text-amber-600" />
                    <span>Auto-Cycle: ON</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 text-slate-500" />
                    <span>Auto-Cycle</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setDeckOffset((prev) => prev + 1)}
                className="w-10 h-10 rounded-full bg-white shadow-md border border-slate-200/90 flex items-center justify-center text-slate-700 hover:text-slate-950 hover:bg-slate-50 hover:scale-105 active:scale-95 transition-all cursor-pointer"
                title="Next Brand"
              >
                <ChevronRight className="w-5 h-5 stroke-[2.5]" />
              </button>
            </div>

            {/* 3D Fanned Cards Container (Framer CardDeck Math) */}
            <div
              className="relative w-full max-w-5xl h-[420px] sm:h-[450px] flex items-center justify-center overflow-visible"
              style={{ perspective: '1200px' }}
            >
              {/* Soft Ambient Ground Glow */}
              <div className="absolute w-[460px] h-24 bg-amber-400/15 rounded-full blur-2xl pointer-events-none translate-y-36" />

              {deckCards.map((item, idx) => {
                const totalCards = deckCards.length;
                const centerIndex = Math.floor(totalCards / 2);
                const distanceToCenter = Math.abs(idx - centerIndex);
                const isHovered = hoveredDeckIndex === idx;

                const fanSettings = {
                  spacing: 125,
                  rotationIntensity: 11,
                  arcIntensity: 12,
                  scaleDecay: 0.05,
                };
                const hoverBoost = 1.15;
                const hoverLift = 56;
                const pushForce = 130;

                const zIndex = isHovered ? 60 : 30 - distanceToCenter;
                const baseScale = 1 - distanceToCenter * fanSettings.scaleDecay;

                let xOffset = (idx - centerIndex) * fanSettings.spacing;
                let yOffset = Math.pow(distanceToCenter, 2) * fanSettings.arcIntensity;
                let rotation = (idx - centerIndex) * fanSettings.rotationIntensity;
                let scale = baseScale;

                if (hoveredDeckIndex !== null) {
                  const distFromHover = idx - hoveredDeckIndex;
                  const absDistFromHover = Math.abs(distFromHover);

                  if (idx === hoveredDeckIndex) {
                    yOffset -= hoverLift;
                    scale = baseScale * hoverBoost;
                  } else {
                    const decay = pushForce / (absDistFromHover + 0.6);
                    const direction = distFromHover > 0 ? 1 : -1;
                    xOffset += direction * decay;
                    rotation += direction * (5 / (absDistFromHover + 0.2));
                    scale = baseScale * 0.95;
                  }
                }

                return (
                  <div
                    key={`${item.id}-${idx}`}
                    onMouseEnter={() => setHoveredDeckIndex(idx)}
                    onMouseLeave={() => setHoveredDeckIndex(null)}
                    onClick={() => {
                      if (onSelectBrand) onSelectBrand(item.id);
                    }}
                    style={{
                      width: '235px',
                      height: '330px',
                      borderRadius: '24px',
                      zIndex: zIndex,
                      transform: `translate(${xOffset}px, ${yOffset}px) rotate(${rotation}deg) scale(${scale})`,
                      transition:
                        'transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 0.35s ease, border-color 0.35s ease',
                      willChange: 'transform',
                      transformOrigin: 'center center',
                      boxShadow: isHovered
                        ? '0 30px 60px -10px rgba(245,158,11,0.3), 0 20px 30px -10px rgba(15,23,42,0.15)'
                        : '0 12px 30px -5px rgba(15,23,42,0.08)',
                    }}
                    className={`absolute cursor-pointer rounded-[24px] p-5 flex flex-col justify-between text-center bg-gradient-to-b from-white via-white to-slate-50/90 border-2 ${
                      isHovered ? 'border-amber-400' : 'border-slate-200/90'
                    } transition-all duration-300 group overflow-hidden`}
                    role="button"
                    aria-label={`${item.name} - ${item.tagline || ''}`}
                  >
                    {/* Top Gloss Reflection Line */}
                    <div className="absolute top-0 left-6 right-6 h-[2px] bg-gradient-to-r from-transparent via-amber-400/40 to-transparent pointer-events-none" />

                    {/* Card Top: Category Badge */}
                    <div className="flex items-center justify-between text-[9px] font-mono">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold uppercase tracking-wider border ${
                          item.category === 'partner'
                            ? 'bg-amber-50 text-amber-700 border-amber-300'
                            : item.category === 'authority'
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        {item.category === 'partner'
                          ? 'Authorised OEM'
                          : item.category === 'authority'
                          ? 'Standards Authority'
                          : 'Hospital Client'}
                      </span>
                      <span className="text-slate-400 font-bold">2026</span>
                    </div>

                    {/* Card Center: Official Logo */}
                    <div className="my-auto py-3 flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
                      {item.renderLogo()}
                    </div>

                    {/* Card Bottom: Brand Name, Tagline & Verification */}
                    <div className="pt-3 border-t border-slate-100 space-y-1">
                      <div className="text-xs font-bold text-slate-800 tracking-tight leading-tight group-hover:text-amber-600 transition-colors">
                        {item.name}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono truncate">
                        {item.tagline || 'Clinical Technology'}
                      </div>
                      <div className="pt-1 flex items-center justify-center gap-1 text-[8.5px] font-mono text-emerald-700 font-bold">
                        <ShieldCheck className="w-3 h-3 text-emerald-500" />
                        <span>Verified Clinical Partner</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Helper Interaction Hint */}
            <div className="mt-2 text-[11px] font-mono text-slate-500 flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-amber-500" />
              <span>Hover cards to experience 3D fanned push physics &bull; Click arrows to cycle brands</span>
            </div>
          </div>
        ) : (
          /* ── CASE 2: CONTINUOUS SCROLLING RIBBON CAROUSEL ── */
          <div
            className="relative flex items-center gap-2 sm:gap-4 select-none py-2"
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
                    className="logo-motion-card relative shrink-0 w-[170px] sm:w-[195px] h-[98px] sm:h-[108px] [--card-h:98px] sm:[--card-h:108px] bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-[0_20px_35px_-8px_rgba(245,158,11,0.22),0_10px_20px_-5px_rgba(15,23,42,0.06)] hover:border-amber-400 flex flex-col items-center justify-center p-3 select-none cursor-pointer group overflow-hidden"
                    title={`${item.name} - ${item.tagline || ''}`}
                  >
                    {/* Glossy Light Beam Sweep on Hover */}
                    <div className="pointer-events-none absolute inset-0 -translate-x-[160%] group-hover:translate-x-[160%] transition-transform duration-1000 ease-in-out bg-gradient-to-r from-transparent via-white/70 to-transparent skew-x-12 z-10" />

                    {/* Liquid drip on hover: a drop swells at the top edge, falls and splashes */}
                    <div aria-hidden="true" className="drip-fx">
                      <span className="drip-bar" />
                      <span className="drip-bulge" />
                      <span className="drip-drop" />
                      <span className="drip-splash" />
                    </div>

                    {/* Dynamic Logo with Spring Motion on Hover */}
                    <div className="logo-motion-inner relative z-[1] w-full flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-110 group-hover:-translate-y-1">
                      {/* Client badges are drawn small, so scale them up to match partner logos */}
                      <div className={item.category === 'partner' ? '' : 'sm:scale-[1.2]'}>
                        {item.renderLogo()}
                      </div>
                    </div>

                    {/* Micro Animated Status Badge on Hover */}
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
        )}

      </div>
    </div>
  );
};
